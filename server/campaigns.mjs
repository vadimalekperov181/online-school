import { randomUUID } from 'node:crypto';
import { offerSummary,schoolDate,schoolTime } from '../shared/catalog.mjs';
import { InputError } from './store.mjs';

const clockTime=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
const dateOnly=/^\d{4}-\d{2}-\d{2}$/;
const fileId=/^[\w-]{15,260}$/;
const adminOnly=actor=>{if (actor?.role!=='admin') throw new InputError('Рассылка доступна администратору.',403);};

function photoValue(value) {
  const photo=String(value ?? '').trim();
  if (!photo || fileId.test(photo)) return photo;
  const url=URL.parse(photo);
  if (photo.length<=500 && url?.protocol==='https:' && !url.username && !url.password) return url.href;
  throw new InputError('Пришлите фото в Telegram или укажите HTTPS-ссылку на изображение.');
}

export function campaignMessage(draft,catalog,botName) {
  const lines=draft.includeOffers ? offerSummary(catalog) : [];
  if (draft.includeOffers && !lines.length) throw new InputError('В каталоге сейчас нет действующих скидок.');
  const text=[draft.message,lines.join('\n'),'Отписаться от акций: /stopoffers'].filter(Boolean).join('\n\n');
  if (!draft.message || text.length>1024) throw new InputError('Проверьте текст рассылки. Вместе с ценами должно быть до 1024 символов.');
  const reply_markup={inline_keyboard:[[{text:'Записаться на пробный',url:'https://t.me/'+botName+'?start=form_offers'}]]};
  return {text,photo:draft.photo,reply_markup};
}

export function campaignStore(db,transaction) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS promo_subscribers(chat TEXT PRIMARY KEY, joined INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS promo_runs(
      id TEXT PRIMARY KEY, day TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, created INTEGER NOT NULL,
      expires TEXT NOT NULL, payload TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS promo_delivery(
      run TEXT NOT NULL REFERENCES promo_runs(id), chat TEXT NOT NULL, status TEXT NOT NULL,
      after INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(run,chat)
    );
  `);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const get=(sql,...args)=>db.prepare(sql).get(...args);
  const list=(sql,...args)=>db.prepare(sql).all(...args);
  const state=()=>JSON.parse(get("SELECT value FROM config WHERE key='promo-campaign'")?.value ??
    '{"message":"","photo":"","includeOffers":true,"sendAt":"18:00","end":"","enabled":false}');
  const save=value=>run("INSERT INTO config VALUES ('promo-campaign',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",JSON.stringify(value));
  const stopDaily=()=>run("UPDATE promo_delivery SET status='skipped' WHERE status='pending' AND run IN (SELECT id FROM promo_runs WHERE kind='daily')");

  function enqueue(draft,catalog,botName,kind,now) {
    const day=schoolDate.format(now);
    if (draft.end && day>draft.end) throw new InputError('Срок рассылки истёк.');
    const payload=campaignMessage(draft,catalog,botName);
    return transaction(()=>{
      if (get('SELECT 1 FROM promo_runs WHERE day=?',day)) throw new InputError('Сегодня рассылка уже была запущена.',409);
      if (!get('SELECT 1 FROM promo_subscribers LIMIT 1')) throw new InputError('Пока нет получателей, подписавшихся на акции.',409);
      const id=randomUUID();
      run('INSERT INTO promo_runs VALUES (?,?,?,?,?,?)',id,day,kind,now,draft.end || day,JSON.stringify(payload));
      const sent=run("INSERT INTO promo_delivery(run,chat,status) SELECT ?,chat,'pending' FROM promo_subscribers",id);
      return sent.changes;
    });
  }

  return {
    dashboard(actor) {
      adminOnly(actor);
      return {draft:state(),subscribers:get('SELECT count(*) AS total FROM promo_subscribers').total,
        history:list(`SELECT day,kind,count(*) AS total,
          sum(status='sent') AS sent,sum(status IN ('pending','sending')) AS pending,sum(status='failed') AS failed,sum(status='skipped') AS skipped
          FROM promo_runs JOIN promo_delivery ON run=id GROUP BY id ORDER BY day DESC LIMIT 8`)};
    },
    save(actor,body) {
      adminOnly(actor);
      const message=String(body.message ?? '').trim();
      const sendAt=String(body.sendAt ?? '18:00');
      const end=String(body.end ?? '');
      if (!message || message.length>480) throw new InputError('Введите текст длиной от 1 до 480 символов.');
      if (!clockTime.test(sendAt) || (end && (!dateOnly.test(end) || !Number.isFinite(Date.parse(end)) || new Date(end).toISOString().slice(0,10)!==end))) {
        throw new InputError('Проверьте время и дату окончания.');
      }
      const draft={message,photo:photoValue(body.photo),includeOffers:body.includeOffers===true,sendAt,end,enabled:false};
      transaction(()=>{save(draft);stopDaily();});
      return draft;
    },
    setDaily(actor,enabled,catalog,botName,now=Date.now()) {
      adminOnly(actor);
      const draft=state();
      if (enabled) {
        campaignMessage(draft,catalog,botName);
        if (!draft.end || draft.end<schoolDate.format(now)) throw new InputError('Для расписания укажите действующую дату окончания.');
      }
      transaction(()=>{
        save({...draft,enabled,enabledAt:now});
        if (!enabled) stopDaily();
      });
    },
    sendToday(actor,catalog,botName,now=Date.now()) {
      adminOnly(actor);
      return enqueue(state(),catalog,botName,'manual',now);
    },
    subscribe(chat,on,now=Date.now()) {
      if (!/^[1-9]\d{0,15}$/.test(chat)) throw new InputError('Подписка работает в личном чате с ботом.');
      if (on) run('INSERT OR IGNORE INTO promo_subscribers VALUES (?,?)',chat,now);
      else transaction(()=>{
        run('DELETE FROM promo_subscribers WHERE chat=?',chat);
        run("UPDATE promo_delivery SET status='skipped' WHERE chat=? AND status='pending'",chat);
      });
    },
    subscribed:chat=>Boolean(get('SELECT 1 FROM promo_subscribers WHERE chat=?',chat)),
    schedule(catalog,botName,now=Date.now()) {
      const draft=state();
      const day=schoolDate.format(now);
      if (!draft.enabled || !draft.end || day>draft.end || schoolTime.format(now)<draft.sendAt ||
          (schoolDate.format(draft.enabledAt)===day && schoolTime.format(draft.enabledAt)>draft.sendAt)) return;
      if (get('SELECT 1 FROM promo_runs WHERE day=?',day)) return;
      try { enqueue(draft,catalog,botName,'daily',now); }
      catch (error) { if (!(error instanceof InputError)) throw error; }
    },
    next(now=Date.now()) {
      const day=schoolDate.format(now);
      return transaction(()=>{
        run("UPDATE promo_delivery SET status='failed' WHERE status='sending' AND after<?",now-60000);
        run("UPDATE promo_delivery SET status='skipped' WHERE status='pending' AND run IN (SELECT id FROM promo_runs WHERE expires<?)",day);
        const job=get(`SELECT run,chat,payload FROM promo_delivery JOIN promo_runs ON id=run JOIN promo_subscribers USING(chat)
          WHERE status='pending' AND after<=? ORDER BY created,chat LIMIT 1`,now);
        if (job) run("UPDATE promo_delivery SET status='sending',after=? WHERE run=? AND chat=?",now,job.run,job.chat);
        return job ? {...job,...JSON.parse(job.payload)} : null;
      });
    },
    finish(job,status,after=0) {
      run("UPDATE promo_delivery SET status=?,after=? WHERE run=? AND chat=? AND status='sending'",status,after,job.run,job.chat);
    }
  };
}
