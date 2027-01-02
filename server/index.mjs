import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname,resolve,sep } from 'node:path';
import { InputError,openStore } from './store.mjs';
import { pollTelegram } from './telegram.mjs';
import { telegramIdentity } from './telegram-auth.mjs';
import { pagesPublisher } from './pages-catalog.mjs';
import { campaignMessage } from './campaigns.mjs';

const env = process.env;
const host = env.HOST || '127.0.0.1';
const port = Number(env.PORT || 8787);
const localOrigin=`http://${host}:${port}`;
const publicOrigin = env.PUBLIC_URL ? new URL(env.PUBLIC_URL).origin : localOrigin;
const allowedOrigins = new Set([localOrigin,publicOrigin]);
const privacyUrl = /^https:\/\//.test(env.PRIVACY_URL ?? '') ? env.PRIVACY_URL : '';
const configuredApp = URL.parse(env.TELEGRAM_APP_URL ?? '');
const appUrl = configuredApp?.protocol === 'https:' ? configuredApp.href :
  publicOrigin.startsWith('https:') ? new URL('/app.html',publicOrigin).href : '';
const staffUrl=publicOrigin.startsWith('https:') ? new URL('/crm.html?from=telegram',publicOrigin).href : '';
const siteOrigin=URL.parse(env.SITE_ORIGIN ?? '')?.origin;
const publicRoutes=new Set(['/api/public','/api/slots','/api/trial','/api/booking/status','/api/student']);
const accepting = Boolean(privacyUrl);
const store = openStore(env.DB_PATH || './data/school.sqlite');
const sessions = new Map();
const limits = new Map();
const dist = resolve('dist');
let botName = '';
let lastTelegramPoll = 0;
const publishPages=env.PAGES_PUBLISH_ENABLED==='1' ? pagesPublisher(()=>store.catalog({scheduled:true}),()=>botName) : null;
const mime = { '.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml' };

function reply(res,status,data) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}

function throttle(req, key, max) {
  const identity = key+':'+req.socket.remoteAddress;
  const now = Date.now();
  const bucket = limits.get(identity);
  if (!bucket || now >= bucket.until) {
    limits.set(identity,{count:1,until:now+60000});
    return;
  }
  if (++bucket.count > max) throw new InputError('Слишком много попыток. Попробуйте через минуту.',429);
}

async function json(req,publicRequest=false) {
  const allowed=allowedOrigins.has(req.headers.origin) || (publicRequest && siteOrigin && req.headers.origin===siteOrigin);
  if (!allowed || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) throw new InputError('Недопустимый источник запроса.',403);
  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 16000) throw new InputError('Слишком большой запрос.',413);
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!body || Array.isArray(body) || typeof body !== 'object') throw new Error();
    return body;
  } catch {
    throw new InputError('Проверьте формат запроса.');
  }
}

const cookieKey = req => /(?:^|; *)school_session=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
const accessKey = req => /^Bearer ([\w-]{43})$/.exec(req.headers.authorization ?? '')?.[1];
const sessionKey = req => accessKey(req) ?? cookieKey(req);
const cookie = (key,age,origin) => 'school_session='+key+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(origin?.startsWith('https:') ? '; Secure' : '');

async function api(req,res,url) {
  const {pathname,searchParams} = url;
  const isPost = req.method === 'POST';
  if (publicRoutes.has(pathname)) {
    res.setHeader('Vary','Origin');
    if (siteOrigin && req.headers.origin===siteOrigin) {
      res.setHeader('Access-Control-Allow-Origin',siteOrigin);
      if (req.method==='OPTIONS') {
        res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'300'});
        res.end();
        return;
      }
    }
  }
  if (req.method === 'GET') {
    if (pathname === '/api/public') return reply(res,200,{...store.catalog(),accepting,privacyUrl,botName});
    if (pathname === '/api/slots') return reply(res,200,store.availableSlots(searchParams.get('program') ?? '',searchParams.get('subject') ?? ''));
  }
  if (isPost && pathname === '/api/trial') {
    if (!accepting) throw new InputError('Школа пока не открыла приём заявок.',503);
    throttle(req,'trial',15);
    const entry=await json(req,true);
    return reply(res,200,store.submit(entry,'web',{notify:true,requireIdentity:entry.form===true}));
  }
  if (isPost && pathname === '/api/booking/status') {
    throttle(req,'receipt',30);
    const {key}=await json(req,true);
    const receipt=store.receiptForKey(key);
    if (!receipt) throw new InputError('Запись не найдена.',404);
    return reply(res,200,receipt);
  }
  if (isPost && pathname==='/api/student') {
    throttle(req,'student',20);
    const body=await json(req,true);
    const chat=telegramIdentity(body.initData,env.TELEGRAM_BOT_TOKEN);
    if (!chat) throw new InputError('Откройте приложение заново через Telegram.',401);
    const students=store.learning.students(chat);
    const student=students.some(item=>item.id===body.id) ? store.learning.student(chat,body.id) :
      students.length===1 && !body.id ? store.learning.student(chat,students[0].id) : null;
    return reply(res,200,{students,student});
  }
  if (isPost && ['/api/login','/api/telegram-login'].includes(pathname)) {
    throttle(req,'login',12);
    const {login,password,initData} = await json(req);
    const miniApp=pathname==='/api/telegram-login';
    const telegramId=miniApp ? telegramIdentity(initData,env.TELEGRAM_BOT_TOKEN) : null;
    if (miniApp && !telegramId) throw new InputError('Откройте кабинет заново через бота.',401);
    const linked=telegramId ? store.staffForTelegram(telegramId) : null;
    const username=miniApp && !login ? linked?.login || 'owner' : login;
    const actor = typeof username === 'string' && typeof password === 'string' && username.length <= 32 && password.length <= 200 ? store.user(username,password) : null;
    if (!actor) throw new InputError('Проверьте логин и пароль.',401);
    if (miniApp) {
      if (linked && linked.login!==actor.login) throw new InputError('Этот Telegram привязан к другой учётной записи.',403);
      store.bindTelegram(actor,telegramId);
    }
    sessions.delete(sessionKey(req));
    const key = randomBytes(32).toString('base64url');
    const ttl = 8*60*60;
    sessions.set(key,{actor,miniApp,expires:Date.now()+ttl*1000});
    if (miniApp) return reply(res,200,{actor,accessToken:key});
    res.setHeader('Set-Cookie',cookie(key,ttl,req.headers.origin));
    return reply(res,200,actor);
  }
  const session = sessions.get(sessionKey(req));
  if (!session || session.miniApp!==Boolean(accessKey(req)) || session.expires <= Date.now()) throw new InputError('Войдите в кабинет.',401);
  const {actor} = session;
  if (req.method === 'GET' && pathname === '/api/office') return reply(res,200,{actor,...store.office(actor),canPublish:actor.role==='admin' && Boolean(publishPages),
    ...(actor.role==='admin'?{campaign:store.campaigns.dashboard(actor),automation:store.learning.preferences(actor),
      roster:store.learning.roster(actor),report:store.learning.report(Date.now()-7*86400000)}:{})});
  if (!isPost) throw new InputError('Страница не найдена.',404);
  const body = await json(req);
  switch (pathname) {
    case '/api/publish':
      if (actor.role!=='admin' || !publishPages) throw new InputError('Публикация недоступна.',403);
      return reply(res,200,{changed:await publishPages()});
    case '/api/logout':
      sessions.delete(sessionKey(req));
      res.setHeader('Set-Cookie',cookie('',0,req.headers.origin));
      break;
    case '/api/brand': store.saveBrand(actor,body); break;
    case '/api/program': store.saveProgram(actor,body); break;
    case '/api/plan': store.savePlan(actor,body); break;
    case '/api/promotion': store.savePromotion(actor,body); break;
    case '/api/pupil/read': return reply(res,200,store.learning.adminStudent(actor,body.id));
    case '/api/pupil': store.learning.update(actor,body.id,body); break;
    case '/api/pupil/payment': store.learning.payment(actor,body.id,body); break;
    case '/api/pupil/attendance': store.learning.attendance(actor,body.id,Number(body.slot),body.result); break;
    case '/api/automation': store.learning.savePreferences(actor,body); break;
    case '/api/campaign': store.campaigns.save(actor,body); break;
    case '/api/campaign/preview': {
      const {draft}=store.campaigns.dashboard(actor);
      return reply(res,200,campaignMessage(draft,store.catalog(),botName));
    }
    case '/api/campaign/send':
      if (!botName) throw new InputError('Подключите Telegram для отправки.',503);
      return reply(res,200,{count:store.campaigns.sendToday(actor,store.catalog(),botName)});
    case '/api/campaign/daily':
      if (!botName && body.enabled===true) throw new InputError('Подключите Telegram для отправки.',503);
      store.campaigns.setDaily(actor,body.enabled===true,store.catalog(),botName);
      break;
    case '/api/teacher':
      store.saveTeacher(actor,body);
      for (const [key,value] of sessions) if (value.actor.login===body.login) sessions.delete(key);
      break;
    case '/api/slot': store.saveSlot(actor,body); break;
    case '/api/slot/remove': store.removeSlot(actor,Number(body.id),body.cancel===true); break;
    case '/api/lesson': store.updateLesson(actor,body); break;
    case '/api/lead': store.setLead(actor,String(body.id),body); break;
    default: throw new InputError('Страница не найдена.',404);
  }
  return reply(res,200,{ok:true});
}

const server = createServer(async (req,res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  try {
    const url = new URL(req.url,'http://localhost');
    if (url.pathname === '/app.html' || url.pathname === '/crm.html') {
      res.setHeader('Content-Security-Policy',"frame-ancestors 'self' https://web.telegram.org");
    } else {
      res.setHeader('X-Frame-Options','DENY');
    }
    if (url.pathname === '/runtime.json') return reply(res,200,{mode:'live'});
    if (url.pathname === '/health' && req.method === 'GET') return reply(res,200,{ok:true,telegram:Date.now()-lastTelegramPoll<50000});
    if (url.pathname.startsWith('/api/')) return await api(req,res,url);
    if (!['GET','HEAD'].includes(req.method)) throw new InputError('Метод недоступен.',405);
    const path = resolve(dist,'.'+(url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
    if (!path.startsWith(dist+sep)) throw new InputError('Файл не найден.',404);
    const file = await stat(path).catch(() => null);
    if (!file?.isFile()) throw new InputError('Файл не найден. Проверьте сборку сайта.',404);
    res.writeHead(200,{'Content-Type':mime[extname(path)] ?? 'application/octet-stream','Content-Length':file.size});
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(path);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  } catch (error) {
    if (error instanceof InputError) reply(res,error.status,{error:error.message});
    else {
      console.error('Ошибка HTTP:',error.name);
      if (!res.headersSent) reply(res,500,{error:'Не удалось обработать запрос. Попробуйте ещё раз.'});
      else res.destroy();
    }
  }
});
server.listen(port,host,() => console.log(`Онлайн-школа: http://${host}:${port}`));
setInterval(() => {
  const now = Date.now();
  for (const [key,value] of limits) if (value.until <= now) limits.delete(key);
  for (const [key,value] of sessions) if (value.expires <= now) sessions.delete(key);
},60000).unref();
async function startTelegram() {
  try {
    await pollTelegram(store,env,{privacyUrl,appUrl,staffUrl,publishPages,enabled:accepting,onReady:name=>{botName=name;},onPoll:()=>{lastTelegramPoll=Date.now();}});
  } catch (error) {
    const needsSetup=error.message.includes('webhook') || /Telegram getMe HTTP 401/.test(error.message);
    console.error('Telegram:',needsSetup || error.message.startsWith('Telegram ') ? error.message : error.cause?.code ?? error.name);
    if (!needsSetup) setTimeout(startTelegram,10000).unref();
  }
}
if (env.TELEGRAM_BOT_TOKEN) startTelegram();
