import { randomBytes,randomUUID } from 'node:crypto';
import { schoolDate } from '../shared/catalog.mjs';
import { InputError } from './store.mjs';

const day=86400000;
const allowedStages=new Set(['trial','active','paused','closed']);
const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
const admin=actor=>{if (actor?.role!=='admin') throw new InputError('Действие доступно администратору.',403);};
const asText=(value,limit)=>String(value ?? '').trim().slice(0,limit);
const intervals={
  trial:['Уже попробовали занятие? Напишите, если нужно помочь с выбором формата.','',''],
  return:['Хотите вернуться к занятиям? Подскажем, с какой темы продолжить.','','']
};

export function learningStore(db,tx) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS pupil_data(
      lead TEXT PRIMARY KEY REFERENCES leads(id) ON DELETE CASCADE, stage TEXT NOT NULL DEFAULT 'trial',
      changed INTEGER NOT NULL DEFAULT 0, topic TEXT NOT NULL DEFAULT '', completed INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0, homework TEXT NOT NULL DEFAULT '', renew TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS pupil_payments(
      id TEXT PRIMARY KEY, lead TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      at INTEGER NOT NULL, amount INTEGER NOT NULL, credits INTEGER NOT NULL, until_day TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pupil_attendance(
      slot INTEGER NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
      lead TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      response TEXT DEFAULT '', result TEXT DEFAULT '', PRIMARY KEY(slot,lead)
    );
    CREATE TABLE IF NOT EXISTS learning_messages(
      key TEXT PRIMARY KEY, created INTEGER NOT NULL, status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS learning_returns(
      lead TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE, at INTEGER NOT NULL, PRIMARY KEY(lead,at)
    );
    CREATE TABLE IF NOT EXISTS quiz_handoffs(key TEXT PRIMARY KEY, data TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS learning_mute(chat TEXT PRIMARY KEY);
  `);
  const get=(sql,...args)=>db.prepare(sql).get(...args);
  const list=(sql,...args)=>db.prepare(sql).all(...args);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const exists=id=>{if (!get('SELECT 1 FROM leads WHERE id=?',id)) throw new InputError('Ученик не найден.',404);};
  const profile=id=>get('SELECT * FROM pupil_data WHERE lead=?',id);
  const settings=()=>JSON.parse(get("SELECT value FROM config WHERE key='learning-automation'")?.value ??
    JSON.stringify({reminders:true,summary:false,trial:false,return:false,report:false,trialTexts:intervals.trial,returnTexts:intervals.return,trialDays:[1,3,7],returnDays:[3,7,14]}));
  const lessonsSql=`SELECT slots.id,at,minutes,title,kind,slots.subject,meeting,users.name AS teacher,
    pupil_attendance.response,pupil_attendance.result
    FROM slots JOIN users ON users.login=slots.teacher
    LEFT JOIN pupil_attendance ON pupil_attendance.slot=slots.id AND pupil_attendance.lead=?
    WHERE (slots.id=(SELECT slot FROM leads WHERE id=?) OR slots.student_lead=?)`;
  const lessons=id=>list(lessonsSql+' ORDER BY at DESC LIMIT 100',id,id,id);
  const payments=id=>list('SELECT at,amount,credits,until_day FROM pupil_payments WHERE lead=? ORDER BY at DESC LIMIT 30',id);
  const owned=(chat,id)=>get('SELECT id,chat,full_name,subject,grade,role,status,slot,requested_at,trial_finished FROM leads WHERE chat=? AND id=?',chat,id);
  const canSend=chat=>!get('SELECT 1 FROM learning_mute WHERE chat=?',chat);
  const pausedOrExpired=(row,today)=>row.stage==='paused' || (row.stage==='active' && row.until_day && row.until_day<today);

  function snapshot(lead) {
    const info=profile(lead.id);
    const list=lessons(lead.id);
    const ledger=payments(lead.id);
    const latest=ledger[0];
    const used=latest ? list.filter(item=>item.kind==='lesson' && item.at>=latest.at && item.result==='attended').length : 0;
    const recent=list.filter(item=>item.result);
    const interrupted=recent.findIndex(item=>item.result!=='attended');
    return {lead,info,lessons:list,payments:ledger,stage:info?.stage ?? (lead.status==='paid'?'active':lead.status==='closed'?'closed':'trial'),
      remaining:latest?Math.max(0,latest.credits-used):null,streak:interrupted<0?recent.length:interrupted,reminders:canSend(lead.chat)};
  }

  return {
    students(chat) {
      return list('SELECT id,full_name,subject,grade,role,status FROM leads WHERE chat=? ORDER BY created DESC LIMIT 20',chat);
    },
    roster(actor) {
      admin(actor);
      return list(`SELECT leads.id,pupil_data.stage,pupil_data.topic,
        (SELECT credits-(SELECT count(*) FROM pupil_attendance JOIN slots ON slots.id=pupil_attendance.slot
          WHERE pupil_attendance.lead=leads.id AND result='attended' AND kind='lesson' AND slots.at>=pupil_payments.at)
          FROM pupil_payments WHERE lead=leads.id ORDER BY at DESC LIMIT 1) AS remaining
        FROM leads LEFT JOIN pupil_data ON pupil_data.lead=leads.id`);
    },
    student(chat,id) {
      const lead=owned(chat,id);
      return lead?snapshot(lead):null;
    },
    adminStudent(actor,id) {
      admin(actor);
      const {contact,qualification,request_key,...lead}=get('SELECT * FROM leads WHERE id=?',id) ?? {};
      if (!lead.id) throw new InputError('Ученик не найден.',404);
      return snapshot(lead);
    },
    preferences(actor) {admin(actor);return settings();},
    savePreferences(actor,body) {
      admin(actor);
      const data=Object.fromEntries(['reminders','summary','trial','return','report'].map(key=>[key,body[key]===true]));
      for (const key of ['trialTexts','returnTexts']) data[key]=Array.from({length:3},(_,i)=>asText(body[key]?.[i],500));
      for (const [key,defaults] of [['trialDays',[1,3,7]],['returnDays',[3,7,14]]]) {
        const days=Array.isArray(body[key])?body[key].map(Number):defaults;
        if (days.length!==3 || days.some((value,index)=>!Number.isInteger(value) || value<1 || value>90 || (index>0 && value<=days[index-1]))) {
          throw new InputError('Укажите три возрастающих интервала от 1 до 90 дней.');
        }
        data[key]=days;
      }
      run("INSERT INTO config VALUES ('learning-automation',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",JSON.stringify(data));
    },
    mute(chat,mute) {
      if (mute) run('INSERT OR IGNORE INTO learning_mute VALUES (?)',chat);
      else run('DELETE FROM learning_mute WHERE chat=?',chat);
    },
    update(actor,id,body,now=Date.now()) {
      admin(actor);exists(id);
      const {stage}=body;
      const topic=asText(body.topic,100),homework=asText(body.homework,650),renew=asText(body.renew,500);
      const completed=Number(body.completed || 0),total=Number(body.total || 0);
      if (!allowedStages.has(stage) || !Number.isInteger(total) || !Number.isInteger(completed) || completed<0 || total<completed || total>1000 ||
          (renew && URL.parse(renew)?.protocol!=='https:')) throw new InputError('Проверьте этап, прогресс и HTTPS-ссылку на продление.');
      tx(()=>{
        const previous=profile(id);
        const changed=previous?.stage===stage?previous.changed:now;
        if (previous?.stage==='paused' && stage==='active') run('INSERT OR IGNORE INTO learning_returns VALUES (?,?)',id,now);
        run(`INSERT INTO pupil_data VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(lead) DO UPDATE SET
          stage=excluded.stage,changed=excluded.changed,topic=excluded.topic,completed=excluded.completed,
          total=excluded.total,homework=excluded.homework,renew=excluded.renew`,id,stage,changed,topic,completed,total,homework,renew);
      });
    },
    payment(actor,id,body,now=Date.now()) {
      admin(actor);exists(id);
      const amount=Number(body.amount),credits=Number(body.credits),until=String(body.until ?? '');
      const key=String(body.key ?? randomUUID());
      if (!Number.isInteger(amount) || amount<1 || amount>10000000 || !Number.isInteger(credits) || credits<1 || credits>300 ||
          !validDate(until) || until<schoolDate.format(now) || !/^[\w-]{12,90}$/.test(key)) throw new InputError('Укажите сумму, число занятий и срок абонемента.');
      tx(()=>{
        if (!run('INSERT OR IGNORE INTO pupil_payments VALUES (?,?,?,?,?,?)',key,id,now,amount,credits,until).changes) return;
        if (profile(id)?.stage==='paused') run('INSERT OR IGNORE INTO learning_returns VALUES (?,?)',id,now);
        run("INSERT INTO pupil_data(lead,stage,changed) VALUES (?,'active',?) ON CONFLICT(lead) DO UPDATE SET stage='active',changed=excluded.changed",id,now);
        run("UPDATE leads SET status='paid' WHERE id=?",id);
      });
    },
    respond(chat,id,slot,answer,now=Date.now()) {
      if (!['yes','no'].includes(answer) || !owned(chat,id) || !lessons(id).some(item=>item.id===slot && item.at>now)) {
        throw new InputError('Это занятие уже прошло или стало недоступно.',404);
      }
      run(`INSERT INTO pupil_attendance(slot,lead,response) VALUES (?,?,?)
        ON CONFLICT(slot,lead) DO UPDATE SET response=excluded.response`,slot,id,answer);
    },
    attendance(actor,id,slot,result,now=Date.now()) {
      admin(actor);exists(id);
      const lesson=lessons(id).find(item=>item.id===slot);
      if (!lesson || !['attended','missed'].includes(result) || lesson.at>now) throw new InputError('Проверьте занятие и результат посещения.');
      tx(()=>{
        run(`INSERT INTO pupil_attendance(slot,lead,result) VALUES (?,?,?)
          ON CONFLICT(slot,lead) DO UPDATE SET result=excluded.result`,slot,id,result);
        if (lesson.kind==='trial' && result==='attended') run("UPDATE leads SET status=CASE WHEN status='paid' THEN status ELSE 'attended' END,trial_finished=coalesce(trial_finished,?) WHERE id=?",now,id);
      });
    },
    invite(data,now=Date.now()) {
      const key=randomBytes(9).toString('base64url');
      run('DELETE FROM quiz_handoffs WHERE expires<=?',now);
      run('INSERT INTO quiz_handoffs VALUES (?,?,?)',key,JSON.stringify(data),now+3*day);
      return key;
    },
    handoff(key,now=Date.now()) {
      const item=get('SELECT data FROM quiz_handoffs WHERE key=? AND expires>?',key,now);
      return item?JSON.parse(item.data):null;
    },
    claim(key,now=Date.now()) {
      return Boolean(run("INSERT OR IGNORE INTO learning_messages VALUES (?,?,'pending')",key,now).changes);
    },
    finish(key,status) {run('UPDATE learning_messages SET status=? WHERE key=?',status,key);},
    clear(key) {run("DELETE FROM learning_messages WHERE key=? AND status='pending'",key);},
    report(since) {
      return {
        leads:get('SELECT count(*) AS n FROM leads WHERE created>=?',since).n,
        attended:get('SELECT count(*) AS n FROM leads WHERE trial_finished>=?',since).n,
        paid:get('SELECT count(DISTINCT lead) AS n,sum(amount) AS amount FROM pupil_payments WHERE at>=?',since),
        active:get("SELECT count(*) AS n FROM pupil_data WHERE stage='active'").n,
        returns:get('SELECT count(DISTINCT lead) AS n FROM learning_returns WHERE at>=?',since).n,
        reminders:get("SELECT count(*) AS n FROM learning_messages WHERE created>=? AND status='sent' AND key LIKE 'lesson:%'",since).n
      };
    },
    due(now=Date.now()) {
      const prefs=settings();
      const rows=list(`SELECT leads.*,pupil_data.stage,pupil_data.changed,pupil_data.topic,pupil_data.completed,pupil_data.total,pupil_data.renew,
        (SELECT until_day FROM pupil_payments WHERE lead=leads.id ORDER BY at DESC LIMIT 1) AS until_day,
        (SELECT at FROM pupil_payments WHERE lead=leads.id ORDER BY at DESC LIMIT 1) AS last_paid
        FROM leads LEFT JOIN pupil_data ON pupil_data.lead=leads.id
        WHERE chat IS NOT NULL AND leads.status!='closed' AND (pupil_data.stage IS NULL OR pupil_data.stage!='closed')`);
      const jobs=[];
      const today=schoolDate.format(now);
      const notice=(row,key,text,slot=null,button=null)=>jobs.push({key,chat:row.chat,text,slot,lead:row.id,button});
      for (const row of rows) {
        if (!canSend(row.chat)) continue;
        const upcoming=lessons(row.id);
        if (prefs.reminders) for (const lesson of upcoming) {
          const hours=(lesson.at-now)/3600000;
          if (hours<=0 || hours>24) continue;
          const soon=hours<=(lesson.kind==='trial'?1:2);
          const title=lesson.title || lesson.subject || row.subject;
          const key='lesson:'+lesson.id+':'+row.id+':'+lesson.at+':'+(soon?'soon':'day');
          notice(row,key,lesson.kind==='trial'?'Напоминание о пробном уроке · '+title:'Напоминание о занятии · '+title,lesson);
        }
        if (row.last_paid && now-row.last_paid<2*day) notice(row,'payment:'+row.id+':'+row.last_paid,row.role==='parent'?
          'Школа отметила оплату. Ближайшие занятия и остаток абонемента доступны в «Моё обучение».':'Ты в группе! Загляни в «Моё обучение» — там расписание и задания.');
        if (prefs.reminders && row.until_day && row.until_day===schoolDate.format(now+3*day)) {
          notice(row,'renew:'+row.id+':'+row.until_day,'До окончания абонемента осталось 3 дня.',null,row.renew);
        }
        if (prefs.summary && row.stage==='active' && row.topic && now-row.changed>=14*day) {
          const period=Math.floor((now-row.changed)/(14*day));
          notice(row,'summary:'+row.id+':'+period,'Сводка по предмету «'+row.subject+'»\nТекущая тема: '+row.topic+(row.total?'\nПройдено тем: '+row.completed+' из '+row.total+'.':''));
        }
        if (!get('SELECT 1 FROM promo_subscribers WHERE chat=?',row.chat)) continue;
        const firstTwo=upcoming.filter(lesson=>lesson.kind==='lesson' && lesson.result).slice(0,2);
        const missed=firstTwo.length===2 && firstTwo.every(lesson=>lesson.result==='missed');
        const mode=(pausedOrExpired(row,today) || missed) ? 'return' : row.trial_finished && row.status==='attended' && !row.last_paid ? 'trial' : '';
        if (!mode || !prefs[mode]) continue;
        const origin=mode==='trial'?row.trial_finished:row.stage==='paused'?row.changed:row.until_day && row.until_day<today?Date.parse(row.until_day+'T21:00:00Z'):firstTwo[0]?.at;
        if (!origin) continue;
        const elapsed=Math.floor((now-origin)/day);
        const days=prefs[mode+'Days'] ?? (mode==='trial'?[1,3,7]:[3,7,14]);
        const position=days.indexOf(elapsed);
        if (position>=0 && prefs[mode+'Texts'][position]) {
          notice(row,mode+':'+row.id+':'+origin+':'+position,prefs[mode+'Texts'][position]);
        }
      }
      return jobs;
    }
  };
}
