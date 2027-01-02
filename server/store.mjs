import { createHash,randomBytes,randomUUID,scryptSync,timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { currentPromotions,defaultBrand,features,palettes,plans,programs,seasonNames,sources,statuses } from '../shared/catalog.mjs';
import { familyPhone,fullName } from '../shared/trial.mjs';
import { campaignStore } from './campaigns.mjs';
import { learningStore } from './learning.mjs';

export class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const text = (value, limit = 120) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const validId = value => typeof value === 'string' && /^[a-z0-9-]{1,32}$/.test(value);
const minute = 60000;
const isTelegramId = value => /^[1-9]\d{0,15}$/.test(String(value ?? ''));
const isDate = value => !value || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value);
const digestInvite = token => createHash('sha256').update(token).digest('hex');

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return salt + '.' + scryptSync(password, salt, 64).toString('hex');
}

export function openStore(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS config (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS users (login TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS programs (id TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS slots (
      id INTEGER PRIMARY KEY, at INTEGER NOT NULL, teacher TEXT NOT NULL REFERENCES users(login),
      program TEXT NOT NULL REFERENCES programs(id), UNIQUE(teacher, at)
    );
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY, request_key TEXT NOT NULL UNIQUE, created INTEGER NOT NULL, source TEXT NOT NULL,
      role TEXT NOT NULL, grade INTEGER NOT NULL, program TEXT NOT NULL, program_title TEXT NOT NULL,
      subject TEXT NOT NULL, contact TEXT NOT NULL, plan TEXT, chat TEXT, consent_version TEXT NOT NULL,
      slot INTEGER UNIQUE REFERENCES slots(id), teacher TEXT REFERENCES users(login), status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS conversations (chat TEXT PRIMARY KEY, payload TEXT NOT NULL, changed INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS notifications (lead TEXT PRIMARY KEY REFERENCES leads(id) ON DELETE CASCADE);
    CREATE TABLE IF NOT EXISTS lesson_notifications (
      lead TEXT PRIMARY KEY REFERENCES leads(id) ON DELETE CASCADE, slot INTEGER NOT NULL REFERENCES slots(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS staff_profiles (
      login TEXT PRIMARY KEY REFERENCES users(login),
      telegram_id TEXT UNIQUE, subjects TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS staff_invites (
      digest TEXT PRIMARY KEY, login TEXT NOT NULL UNIQUE REFERENCES users(login), expires INTEGER NOT NULL
    );
  `);
  const get = (sql, ...args) => db.prepare(sql).get(...args);
  const list = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const slotColumns=new Set(list('PRAGMA table_info(slots)').map(column=>column.name));
  for (const [name,definition] of Object.entries({
    kind:"TEXT NOT NULL DEFAULT 'trial'",minutes:'INTEGER NOT NULL DEFAULT 30',title:"TEXT NOT NULL DEFAULT ''",
    meeting:"TEXT NOT NULL DEFAULT ''",student_lead:'TEXT REFERENCES leads(id)',lesson_status:"TEXT NOT NULL DEFAULT 'scheduled'",
    subject:"TEXT NOT NULL DEFAULT ''"
  })) {
    if (!slotColumns.has(name)) db.exec('ALTER TABLE slots ADD COLUMN '+name+' '+definition);
  }
  const staffColumns=new Set(list('PRAGMA table_info(staff_profiles)').map(column=>column.name));
  if (!staffColumns.has('experience_years')) db.exec('ALTER TABLE staff_profiles ADD COLUMN experience_years INTEGER');
  if (!staffColumns.has('public_profile')) db.exec('ALTER TABLE staff_profiles ADD COLUMN public_profile INTEGER NOT NULL DEFAULT 0');
  const leadColumns=new Set(list('PRAGMA table_info(leads)').map(column=>column.name));
  if (!leadColumns.has('full_name')) db.exec("ALTER TABLE leads ADD COLUMN full_name TEXT NOT NULL DEFAULT ''");
  if (!leadColumns.has('requested_at')) db.exec('ALTER TABLE leads ADD COLUMN requested_at INTEGER');
  if (!leadColumns.has('qualification')) db.exec("ALTER TABLE leads ADD COLUMN qualification TEXT NOT NULL DEFAULT '{}'");
  if (!leadColumns.has('trial_finished')) db.exec('ALTER TABLE leads ADD COLUMN trial_finished INTEGER');
  const transaction = work => {
    db.exec('BEGIN IMMEDIATE');
    try {const result=work();db.exec('COMMIT');return result;}
    catch (error) {db.exec('ROLLBACK');throw error;}
  };
  const config = (key, fallback) => JSON.parse(get('SELECT value FROM config WHERE key=?', key)?.value ?? JSON.stringify(fallback));
  const setConfig = (key, value) => run('INSERT INTO config VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, JSON.stringify(value));
  const allPrograms = () => list('SELECT value FROM programs ORDER BY rowid').map(row => JSON.parse(row.value));
  if (!get('SELECT 1 FROM programs LIMIT 1')) {
    for (const program of programs) run('INSERT OR IGNORE INTO programs VALUES (?,?)', program.id, JSON.stringify(program));
  }
  const activePrograms = () => allPrograms().filter(program => program.active).map(({owner,...program}) => program);
  const allTeachers = () => list("SELECT users.login,name,telegram_id,subjects,bio,experience_years,public_profile FROM users LEFT JOIN staff_profiles USING(login) WHERE role='teacher' ORDER BY name");
  const slotSelect = 'SELECT slots.*,users.name AS teacher_name,leads.id AS lead_id,pupil_attendance.response AS attendance_response,pupil_attendance.result AS attendance_result FROM slots JOIN users ON users.login=slots.teacher LEFT JOIN leads ON leads.slot=slots.id LEFT JOIN pupil_attendance ON pupil_attendance.slot=slots.id AND pupil_attendance.lead=coalesce(leads.id,slots.student_lead)';
  const freeSlot = (id,program,subject,leadId) => get(slotSelect+" WHERE slots.id=? AND slots.program=? AND (slots.subject='' OR slots.subject=?) AND slots.kind='trial' AND (leads.id=? OR (slots.at>? AND leads.id IS NULL))",id,program,subject,leadId ?? '',Date.now());
  const booking = slot => slot ? {at:slot.at,minutes:slot.minutes,teacher:slot.teacher_name} : null;
  const receipt = lead => lead ? {
    id:lead.id,status:lead.status,subject:lead.subject,
    ...(lead.requested_at ? {requestedAt:lead.requested_at} : {}),
    booking:booking(lead.slot ? get(slotSelect+' WHERE slots.id=?',lead.slot) : null)
  } : null;
  const adminOnly = actor => { if (actor.role !== 'admin') throw new InputError('Действие доступно администратору.',403); };
  const queueLesson=(id,slot)=>run('INSERT INTO lesson_notifications VALUES (?,?) ON CONFLICT(lead) DO UPDATE SET slot=excluded.slot',id,slot);
  const setProfile = ({login,telegramId,subjects='',bio=''}) => {
    const mapped=telegramId ? get('SELECT login FROM staff_profiles WHERE telegram_id=?',telegramId) : null;
    if (mapped && mapped.login !== login) throw new InputError('Этот Telegram уже привязан к другой учётной записи.',409);
    run('INSERT INTO staff_profiles(login,telegram_id,subjects,bio) VALUES (?,?,?,?) ON CONFLICT(login) DO UPDATE SET telegram_id=excluded.telegram_id,subjects=excluded.subjects,bio=excluded.bio',login,telegramId || null,subjects,bio);
  };
  const catalog=({scheduled=false}={})=>{
    const promotions=config('promotions',[]);
    return {
      brand:config('brand',defaultBrand),programs:activePrograms(),plans:config('plans',plans),
      promotions:scheduled ? promotions.filter(promo=>promo.active) : currentPromotions(promotions),
      trialDiscount:config('learning-automation',{}).trialDiscount ?? 0,
      teachers:allTeachers().filter(person=>person.public_profile).map(person=>({name:person.name,subjects:person.subjects,bio:person.bio,experienceYears:person.experience_years}))
    };
  };

  return {
    close: () => db.close(),
    campaigns:campaignStore(db,transaction),
    learning:learningStore(db,transaction),
    catalog,
    receiptForKey: key => typeof key==='string' && /^[\w-]{8,90}$/.test(key) ? receipt(get('SELECT id,status,subject,slot,requested_at FROM leads WHERE request_key=?',key)) : null,
    receiptForChat: chat => receipt(get('SELECT id,status,subject,slot,requested_at FROM leads WHERE chat=? ORDER BY created DESC LIMIT 1',chat)),
    availableSlots: (program,subject='') => list(slotSelect + " WHERE slots.kind='trial' AND slots.program=? AND (?='' OR slots.subject='' OR slots.subject=?) AND slots.at>? AND leads.id IS NULL ORDER BY at LIMIT 12", program, subject,subject,Date.now()).map(({id,at,teacher_name,subject}) => ({id,at,teacher:teacher_name,subject})),
    staffForTelegram: id => isTelegramId(id) ? get('SELECT users.login,role FROM staff_profiles JOIN users USING(login) WHERE telegram_id=?',String(id)) : null,
    adminTelegram: () => get("SELECT telegram_id FROM staff_profiles JOIN users USING(login) WHERE role='admin' AND telegram_id IS NOT NULL ORDER BY users.rowid LIMIT 1")?.telegram_id,
    createStaffInvite(login) {
      return transaction(()=>{
        const account=get('SELECT users.login,telegram_id FROM users LEFT JOIN staff_profiles USING(login) WHERE users.login=?',login);
        if (!account || account.telegram_id) throw new InputError('Для этой учётной записи приглашение не требуется.');
        const secret=randomBytes(24).toString('base64url');
        run('INSERT INTO staff_invites VALUES (?,?,?) ON CONFLICT(login) DO UPDATE SET digest=excluded.digest,expires=excluded.expires',digestInvite(secret),login,Date.now()+7*86400000);
        return secret;
      });
    },
    redeemStaffInvite(secret,id) {
      if (!/^[\w-]{32}$/.test(secret) || !isTelegramId(id)) return null;
      return transaction(()=>{
        const invite=get('SELECT login FROM staff_invites WHERE digest=? AND expires>?',digestInvite(secret),Date.now());
        if (!invite) return null;
        const profile=get('SELECT * FROM staff_profiles WHERE login=?',invite.login);
        const linked=get('SELECT login FROM staff_profiles WHERE telegram_id=?',String(id));
        if (profile?.telegram_id || linked) return null;
        setProfile({login:invite.login,telegramId:String(id),subjects:profile?.subjects,bio:profile?.bio});
        run('DELETE FROM staff_invites WHERE login=?',invite.login);
        return get('SELECT login,role FROM users WHERE login=?',invite.login);
      });
    },
    bindTelegram(actor,id) {
      if (!isTelegramId(id)) throw new InputError('Откройте кабинет из Telegram.',401);
      transaction(()=>{
        const profile=get('SELECT * FROM staff_profiles WHERE login=?',actor.login);
        if (profile?.telegram_id && profile.telegram_id !== id) throw new InputError('Откройте кабинет из привязанного Telegram.',403);
        setProfile({login:actor.login,telegramId:id,subjects:profile?.subjects,bio:profile?.bio});
      });
    },
    user(login, password) {
      const user = get('SELECT * FROM users WHERE login=?', login);
      const known = user?.hash ?? hashPassword('unknown user', 'invalid');
      if (timingSafeEqual(Buffer.from(known),Buffer.from(hashPassword(password, known.split('.')[0]))) && user) {
        return { login:user.login, name:user.name, role:user.role };
      }
      return null;
    },
    setUser({login,name,role,password,telegramId}) {
      if (!validId(login) || !['admin','teacher'].includes(role) || !text(name) || typeof password !== 'string' || password.length < 12 || password.length > 200) {
        throw new InputError('Укажите логин латиницей, имя, роль admin или teacher и пароль от 12 символов.');
      }
      if (telegramId && !isTelegramId(telegramId)) throw new InputError('Проверьте Telegram ID.');
      const existing = get('SELECT role FROM users WHERE login=?', login);
      if (existing && existing.role !== role) throw new InputError('Используйте другой логин для новой роли.');
      transaction(()=>{
        run('INSERT INTO users VALUES (?,?,?,?) ON CONFLICT(login) DO UPDATE SET name=excluded.name,hash=excluded.hash',login,text(name),role,hashPassword(password));
        if (telegramId) {
          const profile=get('SELECT subjects,bio FROM staff_profiles WHERE login=?',login);
          setProfile({login,telegramId:String(telegramId),...profile});
        }
      });
    },
    saveTeacher(actor,body) {
      adminOnly(actor);
      const {login}=body;
      const name=text(body.name);
      const telegramId=text(body.telegramId,16);
      const password=typeof body.password==='string' ? body.password : '';
      const years=body.experienceYears===undefined || body.experienceYears==='' || body.experienceYears===null ? null : Number(body.experienceYears);
      if (!validId(login) || !name || (telegramId && !isTelegramId(telegramId))) throw new InputError('Укажите имя, логин и корректный Telegram ID, если он известен.');
      if (years!==null && (!Number.isInteger(years) || years<0 || years>70)) throw new InputError('Укажите опыт работы от 0 до 70 лет.');
      transaction(()=>{
        const user=get('SELECT role,hash FROM users WHERE login=?',login);
        if (user && user.role!=='teacher') throw new InputError('Этот логин уже используется.',409);
        if (user && body.create===true) throw new InputError('Преподаватель с таким логином уже есть.',409);
        if ((!user || password) && (password.length<12 || password.length>200)) throw new InputError('Пароль должен содержать от 12 до 200 символов.');
        run("INSERT INTO users VALUES (?,?,'teacher',?) ON CONFLICT(login) DO UPDATE SET name=excluded.name,hash=excluded.hash",login,name,password ? hashPassword(password) : user.hash);
        setProfile({login,telegramId,subjects:text(body.subjects,250),bio:text(body.bio,600)});
        if (Object.hasOwn(body,'experienceYears') || Object.hasOwn(body,'publicProfile')) {
          run('UPDATE staff_profiles SET experience_years=?,public_profile=? WHERE login=?',years,body.publicProfile===true?1:0,login);
        }
      });
    },
    office(actor) {
      const admin = actor.role === 'admin';
      return {
        leads: admin ? list('SELECT * FROM leads ORDER BY created DESC LIMIT 1000') : list('SELECT id,program,program_title,subject,grade,status,slot,created,teacher,full_name FROM leads WHERE teacher=? ORDER BY created DESC LIMIT 1000', actor.login),
        slots: admin ? list(slotSelect + ' ORDER BY at DESC LIMIT 500') : list(slotSelect+" WHERE slots.teacher=? AND (slots.kind='lesson' OR leads.id IS NOT NULL) ORDER BY at DESC LIMIT 500", actor.login),
        teachers: admin ? allTeachers() : [{ login:actor.login,name:actor.name }],
        programs: admin ? allPrograms() : allPrograms(),
        plans: admin ? config('plans',plans) : [], brand: config('brand',defaultBrand), promotions:admin ? config('promotions',[]) : []
      };
    },
    saveBrand(actor, body) {
      adminOnly(actor);
      const brand = Object.fromEntries(['name','mascot','headline','tagline'].map(key => [key,text(body[key],key === 'tagline' ? 250 : 100)]));
      if (Object.values(brand).some(value => !value)) throw new InputError('Заполните все текстовые поля.');
      if (!Object.hasOwn(seasonNames,body.season) || (body.accent && !/^#[0-9a-f]{6}$/i.test(body.accent))) throw new InputError('Проверьте тему оформления.');
      const palette=body.palette || 'auto';
      if (!Object.hasOwn(palettes,palette)) throw new InputError('Выберите палитру из списка.');
      const lessonMedia=text(body.lessonMedia,500);
      if (lessonMedia && URL.parse(lessonMedia)?.protocol!=='https:') throw new InputError('Укажите HTTPS-ссылку на фрагмент занятия.');
      setConfig('brand', {...brand,season:body.season,accent:body.accent || '',palette,lessonMedia});
    },
    savePromotion(actor,body) {
      adminOnly(actor);
      const id=body.id || randomUUID().slice(0,8);
      const title=text(body.title,80);
      const description=text(body.description,250);
      const start=text(body.start,20), end=text(body.end,20);
      const plan=text(body.plan,32);
      const discount=plan ? Number(body.discount) : 0;
      if (!validId(id) || !title || !description || !isDate(start) || !isDate(end) || (start && end && start>end)) throw new InputError('Проверьте название, описание и даты акции.');
      if (plan && (!config('plans',plans).some(item=>item.id===plan) || !Number.isInteger(discount) || discount<1 || discount>90)) throw new InputError('Выберите тариф и скидку от 1 до 90%.');
      setConfig('promotions',[...config('promotions',[]).filter(item=>item.id!==id),{id,title,description,start,end,plan,discount,firstMonth:body.firstMonth===true,active:body.active===true}]);
      return id;
    },
    saveProgram(actor, body) {
      adminOnly(actor);
      const id = body.id || randomUUID().slice(0,8);
      const current = allPrograms().find(program => program.id === id);
      const grades = Array.isArray(body.grades) ? [...new Set(body.grades.map(Number))] : [];
      const subjects = Array.isArray(body.subjects) ? [...new Set(body.subjects.map(value => text(value,60)).filter(Boolean))].slice(0,10) : [];
      const title = text(body.title);
      const level = text(body.level,50);
      const description = text(body.description,250);
      if (!validId(id) || !title || !level || !description || !subjects.length || !grades.length || grades.some(grade => ![8,9,10,11].includes(grade))) throw new InputError('Заполните название, класс, предметы и описание.');
      const program = {id,title,level,description,subjects,grades,active:body.active===true,icon:current?.icon ?? 'book-open'};
      run('INSERT INTO programs VALUES (?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value', id,JSON.stringify(program));
    },
    savePlan(actor, body) {
      adminOnly(actor);
      const name = text(body.name,40);
      const description = text(body.description);
      const price = Number(body.price);
      const current = config('plans',plans);
      if (!current.some(plan => plan.id === body.id) || !name || !description || !Number.isInteger(price) || price < 1 || price > 1000000 || !Array.isArray(body.features) || body.features.length !== features.length) throw new InputError('Проверьте название, цену и описание тарифа.');
      setConfig('plans', current.map(plan => plan.id === body.id ? { ...plan,name,description,price,features:body.features.map(value => value === true) } : plan));
    },
    saveSlot(actor, body) {
      adminOnly(actor);
      const at = Number(body.at);
      const teacher = body.teacher;
      const subject=text(body.subject,60);
      const program=activePrograms().find(item=>item.id===body.program);
      const kind=body.kind === 'lesson' ? 'lesson' : 'trial';
      const minutes=kind==='trial' ? 30 : Number(body.minutes);
      const title=kind==='lesson' ? text(body.title,100) : '';
      const meeting=text(body.meeting,500);
      const student=kind==='lesson' && body.student ? text(body.student,32) : null;
      if (!Number.isSafeInteger(at) || at <= Date.now() || at > Date.now() + 366 * 86400000 || !allTeachers().some(user => user.login === teacher) || !program) {
        throw new InputError('Выберите будущую дату, преподавателя и активную программу.');
      }
      if (subject && !program.subjects.includes(subject)) throw new InputError('Выберите предмет выбранной программы.');
      if (![30,45,60,90].includes(minutes) || (kind==='lesson' && !title)) throw new InputError('Укажите тему и продолжительность урока.');
      if (meeting && URL.parse(meeting)?.protocol !== 'https:') throw new InputError('Укажите HTTPS-ссылку на урок.');
      transaction(()=>{
        if (student && !get("SELECT 1 FROM leads WHERE id=? AND teacher=? AND program=? AND (?='' OR subject=?)",student,teacher,body.program,subject,subject)) throw new InputError('Выберите ученика, назначенного этому преподавателю по предмету.');
        if (get('SELECT 1 FROM slots WHERE teacher=? AND at<? AND at+minutes*60000>?',teacher,at+minutes*minute,at)) {
          throw new InputError('У преподавателя уже есть пересекающееся занятие.',409);
        }
        run('INSERT INTO slots(at,teacher,program,kind,minutes,title,meeting,student_lead,subject) VALUES (?,?,?,?,?,?,?,?,?)',at,teacher,body.program,kind,minutes,title,meeting,student,subject);
      });
    },
    removeSlot(actor, id, cancelBooking=false) {
      adminOnly(actor);
      transaction(()=>{
        const slot=get(slotSelect+' WHERE slots.id=?',id);
        if (!slot) throw new InputError('Занятие не найдено.',404);
        if (slot.at<=Date.now() || slot.lesson_status==='done') throw new InputError('Прошедшее занятие остаётся в расписании.',409);
        if (slot.lead_id) {
          if (!cancelBooking) throw new InputError('На это время записан ученик. Подтвердите отмену.',409);
          run("UPDATE leads SET slot=NULL,status=CASE WHEN status='booked' THEN 'contacted' ELSE status END WHERE id=?",slot.lead_id);
        }
        run('DELETE FROM slots WHERE id=?',id);
      });
    },
    updateLesson(actor,body) {
      adminOnly(actor);
      const id=Number(body.id);
      const meeting=Object.hasOwn(body,'meeting') ? text(body.meeting,500) : null;
      if (meeting && URL.parse(meeting)?.protocol!=='https:') throw new InputError('Укажите HTTPS-ссылку на урок.');
      transaction(()=>{
        const slot=get(slotSelect+' WHERE slots.id=?',id);
        if (!slot) throw new InputError('Занятие не найдено.',404);
        if (body.completed===true && slot.kind!=='lesson') throw new InputError('Статус пробного меняется в заявке.');
        const at=body.at ?? slot.at;
        if (at!==slot.at) {
          if (!Number.isSafeInteger(at) || at<=Date.now() || at>Date.now()+366*86400000 || slot.lesson_status==='done') throw new InputError('Для переноса выберите будущую дату.');
          if (get('SELECT 1 FROM slots WHERE id<>? AND teacher=? AND at<? AND at+minutes*60000>?',id,slot.teacher,at+slot.minutes*minute,at)) throw new InputError('Новое время пересекается с другим занятием.',409);
        }
        run('UPDATE slots SET at=?,meeting=?,lesson_status=? WHERE id=?',at,meeting ?? slot.meeting,body.completed===true?'done':slot.lesson_status,id);
        if (slot.lead_id && at!==slot.at) queueLesson(slot.lead_id,slot.id);
      });
    },
    setLead(actor, id, body) {
      adminOnly(actor);
      transaction(()=>{
        const lead=get('SELECT * FROM leads WHERE id=?',id);
        if (!lead) throw new InputError('Заявка не найдена.',404);
        if (!Object.hasOwn(statuses,body.status)) throw new InputError('Недоступный статус.');
        let teacher=Object.hasOwn(body,'teacher') ? body.teacher || null : lead.teacher;
        const slotId=Object.hasOwn(body,'slot') ? Number(body.slot) || null : lead.slot;
        const slot=slotId && body.status!=='closed' ? freeSlot(slotId,lead.program,lead.subject,id) : null;
        if (slotId && !slot && body.status!=='closed') throw new InputError('Время заняли или оно уже прошло. Выберите другое.',409);
        if (slot && teacher && slot.teacher!==teacher) throw new InputError('Выбранное время принадлежит другому преподавателю.');
        if (slot) teacher=slot.teacher;
        if (teacher && !allTeachers().some(user=>user.login===teacher)) throw new InputError('Преподаватель не найден.');
        if (teacher!==lead.teacher && get('SELECT 1 FROM slots WHERE student_lead=? AND at>?',id,Date.now())) {
          throw new InputError('У ученика есть будущие уроки. Сначала измените расписание.');
        }
        if (body.status==='booked' && !slot) throw new InputError('Чтобы назначить пробный, выберите время.');
        const status=slot && ['new','contacted'].includes(body.status) ? 'booked' : body.status;
        run("UPDATE leads SET status=?,teacher=?,slot=?,trial_finished=CASE WHEN ?='attended' THEN coalesce(trial_finished,?) ELSE trial_finished END WHERE id=?",
          status,teacher,slot?.id ?? null,status,Date.now(),id);
        if (slot && slot.id!==lead.slot && status==='booked') queueLesson(id,slot.id);
        if (!slot) run('DELETE FROM lesson_notifications WHERE lead=?',id);
      });
    },
    submit(body, channel = 'web', options = {}) {
      const key = text(body.requestKey,90);
      if (!/^[\w-]{8,90}$/.test(key) || body.consent !== true || !['parent','adult'].includes(body.role)) throw new InputError('Для заявки нужно согласие родителя или совершеннолетнего ученика.');
      const grade = Number(body.grade);
      const program = activePrograms().find(item => item.id === body.program && item.grades.includes(grade));
      const contact = options.requireIdentity ? familyPhone(body.contact) : text(body.contact,64).replace(/[ ()-]/g,'');
      const name=fullName(body.fullName);
      if (options.requireIdentity && !name) throw new InputError('Укажите фамилию и имя ученика. Отчество можно добавить, если есть.');
      if (options.requireIdentity && !contact) throw new InputError('Укажите телефон с кодом страны.');
      if (!program?.subjects.includes(body.subject)) throw new InputError('Выберите класс и предмет из списка.');
      if (!/^(\+?\d{10,15}|@[a-zA-Z0-9_]{5,32})$/.test(contact)) throw new InputError('Укажите телефон с кодом страны или Telegram @username.');
      const source = Object.hasOwn(sources,body.source) ? body.source : channel === 'web' ? 'website' : 'direct';
      const plan = config('plans',plans).some(item => item.id === body.plan) ? body.plan : null;
      const slot = body.slot === null || body.slot === undefined ? null : Number(body.slot);
      if (slot !== null && !Number.isSafeInteger(slot)) throw new InputError('Выберите время из списка.');
      const wanted=body.requestedAt ?? null;
      return transaction(()=>{
        const alreadySaved = get('SELECT id,slot,chat FROM leads WHERE request_key=?',key);
        if (alreadySaved) {
          if (options.chat && alreadySaved.chat!==options.chat) throw new InputError('Откройте новую форму записи.',403);
          return {id:alreadySaved.id,slot:alreadySaved.slot,duplicate:true,booking:booking(alreadySaved.slot ? get(slotSelect+' WHERE slots.id=?',alreadySaved.slot) : null)};
        }
        if ((wanted!==null && (!Number.isSafeInteger(wanted) || wanted<=Date.now() || wanted>Date.now()+60*86400000)) ||
            (options.requireIdentity && !options.allowPreference && slot===null && wanted===null)) throw new InputError('Выберите будущую дату и время по Москве.');
        const selected = slot === null ? null : freeSlot(slot,program.id,body.subject);
        if (slot !== null && !selected) throw new InputError('Это время уже занято. Выберите другое или оставьте заявку на подбор.',409);
        const id = randomUUID().replaceAll('-','').slice(0,12);
        const qualifications=options.qualification ?? {};
        run('INSERT INTO leads(id,request_key,created,source,role,grade,program,program_title,subject,contact,plan,chat,consent_version,slot,teacher,status,full_name,requested_at,qualification) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
          id,key,Date.now(),source,body.role,grade,program.id,program.title,body.subject,contact,plan,options.chat || null,'trial-v1',slot,selected?.teacher || null,slot ? 'booked' : 'new',name,wanted,JSON.stringify(qualifications));
        if (options.notify) run('INSERT INTO notifications VALUES (?)',id);
        if (selected) queueLesson(id,selected.id);
        return { id,slot,duplicate:false,booking:booking(selected) };
      });
    },
    loadConversation(chat) {
      const row = get('SELECT payload FROM conversations WHERE chat=? AND changed>?',chat,Date.now()-86400000);
      return row ? JSON.parse(row.payload) : null;
    },
    saveConversation(chat,data) {
      run('DELETE FROM conversations WHERE changed<=?',Date.now()-86400000);
      run('INSERT INTO conversations VALUES (?,?,?) ON CONFLICT(chat) DO UPDATE SET payload=excluded.payload,changed=excluded.changed',chat,JSON.stringify(data),Date.now());
    },
    notifications: () => list(`SELECT leads.id,program_title,leads.subject,grade,requested_at,qualification,slots.at,
      learning_plan_requests.plan AS requested_plan,learning_plan_requests.price AS quoted_price,learning_plan_requests.first_month
      FROM notifications JOIN leads ON leads.id=notifications.lead LEFT JOIN slots ON slots.id=leads.slot
      LEFT JOIN learning_plan_requests ON learning_plan_requests.lead=leads.id LIMIT 10`),
    clearNotification: id => run('DELETE FROM notifications WHERE lead=?',id),
    lessonNotifications: () => list(`SELECT leads.id,slots.id AS slot,leads.subject,grade,slots.at,staff_profiles.telegram_id
      FROM lesson_notifications AS pending JOIN leads ON leads.id=pending.lead AND leads.slot=pending.slot
      JOIN slots ON slots.id=pending.slot JOIN staff_profiles ON staff_profiles.login=slots.teacher
      WHERE staff_profiles.telegram_id IS NOT NULL AND slots.at>? LIMIT 10`,Date.now()),
    clearLessonNotification: (id,slot) => run('DELETE FROM lesson_notifications WHERE lead=? AND slot=?',id,slot)
  };
}
