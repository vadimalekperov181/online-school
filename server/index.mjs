import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname,resolve,sep } from 'node:path';
import { InputError,openStore } from './store.mjs';
import { pollTelegram } from './telegram.mjs';

const env = process.env;
const host = env.HOST || '127.0.0.1';
const port = Number(env.PORT || 8787);
const publicOrigin = env.PUBLIC_URL ? new URL(env.PUBLIC_URL).origin : `http://${host}:${port}`;
const privacyUrl = /^https:\/\//.test(env.PRIVACY_URL ?? '') ? env.PRIVACY_URL : '';
const configuredApp = URL.parse(env.TELEGRAM_APP_URL ?? '');
const appUrl = configuredApp?.protocol === 'https:' ? configuredApp.href :
  publicOrigin.startsWith('https:') ? new URL('/app.html',publicOrigin).href : '';
const accepting = Boolean(privacyUrl);
const store = openStore(env.DB_PATH || './data/school.sqlite');
const sessions = new Map();
const limits = new Map();
const dist = resolve('dist');
let botName = '';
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

async function json(req) {
  if (req.headers.origin !== publicOrigin || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) throw new InputError('Недопустимый источник запроса.',403);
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

const sessionKey = req => /(?:^|; *)school_session=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
const cookie = (key, age) => 'school_session='+key+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(publicOrigin.startsWith('https:') ? '; Secure' : '');

async function api(req,res,url) {
  const {pathname,searchParams} = url;
  const isPost = req.method === 'POST';
  if (req.method === 'GET') {
    if (pathname === '/api/public') return reply(res,200,{...store.catalog(),accepting,privacyUrl,botName});
    if (pathname === '/api/slots') return reply(res,200,store.availableSlots(searchParams.get('program') ?? ''));
  }
  if (isPost && pathname === '/api/trial') {
    if (!accepting) throw new InputError('Школа пока не открыла приём заявок.',503);
    throttle(req,'trial',15);
    return reply(res,200,store.submit(await json(req),'web',{notify:!!env.TELEGRAM_ADMIN_CHAT_ID}));
  }
  if (isPost && pathname === '/api/login') {
    throttle(req,'login',12);
    const {login,password} = await json(req);
    const actor = typeof login === 'string' && typeof password === 'string' && login.length <= 32 && password.length <= 200 ? store.user(login,password) : null;
    if (!actor) throw new InputError('Проверьте логин и пароль.',401);
    sessions.delete(sessionKey(req));
    const key = randomBytes(32).toString('base64url');
    const ttl = 8*60*60;
    sessions.set(key,{actor,expires:Date.now()+ttl*1000});
    res.setHeader('Set-Cookie',cookie(key,ttl));
    return reply(res,200,actor);
  }
  const session = sessions.get(sessionKey(req));
  if (!session || session.expires <= Date.now()) throw new InputError('Войдите в кабинет.',401);
  const {actor} = session;
  if (req.method === 'GET' && pathname === '/api/office') return reply(res,200,{actor,...store.office(actor)});
  if (!isPost) throw new InputError('Страница не найдена.',404);
  const body = await json(req);
  switch (pathname) {
    case '/api/logout':
      sessions.delete(sessionKey(req));
      res.setHeader('Set-Cookie',cookie('',0));
      break;
    case '/api/brand': store.saveBrand(actor,body); break;
    case '/api/program': store.saveProgram(actor,body); break;
    case '/api/plan': store.savePlan(actor,body); break;
    case '/api/slot': store.saveSlot(actor,body); break;
    case '/api/slot/remove': store.removeSlot(actor,Number(body.id)); break;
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
    if (url.pathname === '/app.html') {
      res.setHeader('Content-Security-Policy',"frame-ancestors 'self' https://web.telegram.org");
    } else {
      res.setHeader('X-Frame-Options','DENY');
    }
    if (url.pathname === '/runtime.json') return reply(res,200,{mode:'live'});
    if (url.pathname === '/health' && req.method === 'GET') return reply(res,200,{ok:true, telegram:!!botName});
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
if (env.TELEGRAM_BOT_TOKEN) {
  pollTelegram(store,env,{privacyUrl,appUrl,enabled:accepting,onReady:name => { botName=name; }})
    .catch(error => console.error(error.message.startsWith('Telegram ') || error.message.includes('webhook') ? error.message : 'Не удалось запустить Telegram. Проверьте сеть и токен.'));
}
