import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { defaultBrand, features, plans, programs, seasonNames, sources, statuses } from '../shared/catalog.mjs';

export class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const text = (value, limit = 120) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const validId = value => typeof value === 'string' && /^[a-z0-9-]{1,32}$/.test(value);
const duration = 30 * 60 * 1000;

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
  `);
  const get = (sql, ...args) => db.prepare(sql).get(...args);
  const list = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const config = (key, fallback) => JSON.parse(get('SELECT value FROM config WHERE key=?', key)?.value ?? JSON.stringify(fallback));
  const setConfig = (key, value) => run('INSERT INTO config VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, JSON.stringify(value));
  const allPrograms = () => list('SELECT value FROM programs ORDER BY rowid').map(row => JSON.parse(row.value));
  if (!get('SELECT 1 FROM programs LIMIT 1')) {
    for (const program of programs) run('INSERT OR IGNORE INTO programs VALUES (?,?)', program.id, JSON.stringify(program));
  }
  const activePrograms = () => allPrograms().filter(program => program.active).map(({owner,...program}) => program);
  const allTeachers = () => list("SELECT login,name FROM users WHERE role='teacher' ORDER BY name");
  const slotSelect = 'SELECT slots.*,users.name AS teacher_name,leads.id AS lead_id FROM slots JOIN users ON users.login=slots.teacher LEFT JOIN leads ON leads.slot=slots.id';
  const adminOnly = actor => { if (actor.role !== 'admin') throw new InputError('Действие доступно администратору.',403); };

  return {
    close: () => db.close(),
    catalog: () => ({ brand: config('brand', defaultBrand), programs: activePrograms(), plans: config('plans',plans) }),
    availableSlots: program => list(slotSelect + ' WHERE slots.program=? AND slots.at>? AND leads.id IS NULL ORDER BY slots.at LIMIT 12', program, Date.now()).map(({id,at}) => ({id,at})),
    user(login, password) {
      const user = get('SELECT * FROM users WHERE login=?', login);
      const known = user?.hash ?? hashPassword('unknown user', 'invalid');
      if (timingSafeEqual(Buffer.from(known),Buffer.from(hashPassword(password, known.split('.')[0]))) && user) {
        return { login:user.login, name:user.name, role:user.role };
      }
      return null;
    },
    setUser({login,name,role,password}) {
      if (!validId(login) || !['admin','teacher'].includes(role) || !text(name) || typeof password !== 'string' || password.length < 12 || password.length > 200) {
        throw new InputError('Укажите логин латиницей, имя, роль admin или teacher и пароль от 12 символов.');
      }
      const existing = get('SELECT role FROM users WHERE login=?', login);
      if (existing && existing.role !== role) throw new InputError('Используйте другой логин для новой роли.');
      run('INSERT INTO users VALUES (?,?,?,?) ON CONFLICT(login) DO UPDATE SET name=excluded.name,hash=excluded.hash', login,text(name),role,hashPassword(password));
    },
    office(actor) {
      const admin = actor.role === 'admin';
      return {
        leads: admin ? list('SELECT * FROM leads ORDER BY created DESC LIMIT 1000') : list('SELECT id,program_title,subject,grade,status,slot,created FROM leads WHERE teacher=? ORDER BY created DESC LIMIT 1000', actor.login),
        slots: admin ? list(slotSelect + ' ORDER BY at DESC LIMIT 500') : list(slotSelect + ' WHERE slots.teacher=? ORDER BY at DESC LIMIT 500', actor.login),
        teachers: admin ? allTeachers() : [{ login:actor.login,name:actor.name }],
        programs: admin ? allPrograms() : allPrograms().filter(program => program.active || program.owner === actor.login),
        plans: admin ? config('plans',plans) : [], brand: config('brand',defaultBrand)
      };
    },
    saveBrand(actor, body) {
      adminOnly(actor);
      const brand = Object.fromEntries(['name','mascot','headline','tagline'].map(key => [key,text(body[key],key === 'tagline' ? 250 : 100)]));
      if (Object.values(brand).some(value => !value)) throw new InputError('Заполните все текстовые поля.');
      if (!Object.hasOwn(seasonNames,body.season) || (body.accent && !/^#[0-9a-f]{6}$/i.test(body.accent))) throw new InputError('Проверьте тему оформления.');
      setConfig('brand', {...brand, season:body.season,accent:body.accent || ''});
    },
    saveProgram(actor, body) {
      const id = body.id || randomUUID().slice(0,8);
      const current = allPrograms().find(program => program.id === id);
      const teacher = actor.role === 'teacher';
      if (teacher && body.id && (!current || current.owner !== actor.login || current.active)) {
        throw new InputError('Можно редактировать только свои неопубликованные услуги.',403);
      }
      const grades = Array.isArray(body.grades) ? [...new Set(body.grades.map(Number))] : [];
      const subjects = Array.isArray(body.subjects) ? [...new Set(body.subjects.map(value => text(value,60)).filter(Boolean))].slice(0,10) : [];
      const title = text(body.title);
      const level = text(body.level,50);
      const description = text(body.description,250);
      if (!validId(id) || !title || !level || !description || !subjects.length || !grades.length || grades.some(grade => ![8,9,10,11].includes(grade))) throw new InputError('Заполните название, класс, предметы и описание.');
      const program = {id,title,level,description,subjects,grades,active:!teacher && body.active === true,icon:current?.icon ?? 'book-open'};
      if (current?.owner || teacher) program.owner=current?.owner || actor.login;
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
      const at = Number(body.at);
      const teacher = actor.role === 'teacher' ? actor.login : body.teacher;
      if (!Number.isSafeInteger(at) || at <= Date.now() || at > Date.now() + 366 * 86400000 || !allTeachers().some(user => user.login === teacher) || !activePrograms().some(program => program.id === body.program)) {
        throw new InputError('Выберите будущую дату, преподавателя и активную программу.');
      }
      const added = run('INSERT INTO slots(at,teacher,program) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM slots WHERE teacher=? AND at>? AND at<?)', at,teacher,body.program,teacher,at-duration,at+duration);
      if (!added.changes) throw new InputError('У преподавателя уже есть пересекающееся занятие.',409);
    },
    removeSlot(actor, id) {
      const slot = get(slotSelect + ' WHERE slots.id=?', id);
      if (!slot || (actor.role === 'teacher' && slot.teacher !== actor.login)) throw new InputError('Окно не найдено.',404);
      if (slot.lead_id) throw new InputError('На это время уже записан ученик.',409);
      run('DELETE FROM slots WHERE id=?', id);
    },
    setLead(actor, id, body) {
      const lead = get('SELECT * FROM leads WHERE id=?', id);
      if (!lead || (actor.role === 'teacher' && lead.teacher !== actor.login)) throw new InputError('Заявка не найдена.',404);
      if (!Object.hasOwn(statuses,body.status) || (actor.role === 'teacher' && !['booked','attended'].includes(body.status))) throw new InputError('Недоступный статус.');
      const teacher = actor.role === 'admin' && Object.hasOwn(body,'teacher') ? body.teacher || null : lead.teacher;
      if (teacher && !allTeachers().some(user => user.login === teacher)) throw new InputError('Преподаватель не найден.');
      if (lead.slot && teacher !== lead.teacher && body.status !== 'closed') throw new InputError('У заявки занято окно этого преподавателя. Сначала отмените запись.');
      run('UPDATE leads SET status=?, teacher=?, slot=? WHERE id=?', body.status,teacher,body.status === 'closed' ? null : lead.slot,id);
    },
    submit(body, channel = 'web', options = {}) {
      const key = text(body.requestKey,90);
      if (!/^[\w-]{8,90}$/.test(key) || body.consent !== true || !['parent','adult'].includes(body.role)) throw new InputError('Для заявки нужно согласие родителя или совершеннолетнего ученика.');
      const previous = get('SELECT id,slot FROM leads WHERE request_key=?', key);
      if (previous) return { ...previous,duplicate:true };
      const grade = Number(body.grade);
      const program = activePrograms().find(item => item.id === body.program && item.grades.includes(grade));
      const contact = text(body.contact,64).replace(/[ ()-]/g,'');
      if (!program?.subjects.includes(body.subject)) throw new InputError('Выберите класс и предмет из списка.');
      if (!/^(\+?\d{10,15}|@[a-zA-Z0-9_]{5,32})$/.test(contact)) throw new InputError('Укажите телефон с кодом страны или Telegram @username.');
      const source = Object.hasOwn(sources,body.source) ? body.source : channel === 'web' ? 'website' : 'direct';
      const plan = config('plans',plans).some(item => item.id === body.plan) ? body.plan : null;
      const slot = body.slot === null || body.slot === undefined ? null : Number(body.slot);
      if (slot !== null && !Number.isSafeInteger(slot)) throw new InputError('Выберите время из списка.');
      db.exec('BEGIN IMMEDIATE');
      try {
        const alreadySaved = get('SELECT id,slot FROM leads WHERE request_key=?',key);
        if (alreadySaved) {
          db.exec('COMMIT');
          return {...alreadySaved,duplicate:true};
        }
        const selected = slot === null ? null : get(slotSelect + ' WHERE slots.id=? AND slots.program=? AND slots.at>? AND leads.id IS NULL',slot,program.id,Date.now());
        if (slot !== null && !selected) throw new InputError('Это время уже занято. Выберите другое или оставьте заявку на подбор.',409);
        const id = randomUUID().replaceAll('-','').slice(0,12);
        run('INSERT INTO leads VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',id,key,Date.now(),source,body.role,grade,program.id,program.title,body.subject,contact,plan,options.chat || null,'trial-v1',slot,selected?.teacher || null,slot ? 'booked' : 'new');
        if (options.notify) run('INSERT INTO notifications VALUES (?)',id);
        db.exec('COMMIT');
        return { id,slot,duplicate:false };
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    loadConversation(chat) {
      const row = get('SELECT payload FROM conversations WHERE chat=? AND changed>?',chat,Date.now()-86400000);
      return row ? JSON.parse(row.payload) : null;
    },
    saveConversation(chat,data) {
      run('DELETE FROM conversations WHERE changed<=?',Date.now()-86400000);
      run('INSERT INTO conversations VALUES (?,?,?) ON CONFLICT(chat) DO UPDATE SET payload=excluded.payload,changed=excluded.changed',chat,JSON.stringify(data),Date.now());
    },
    notifications: () => list('SELECT id,program_title,subject,grade FROM notifications JOIN leads ON leads.id=notifications.lead LIMIT 10'),
    clearNotification: id => run('DELETE FROM notifications WHERE lead=?',id)
  };
}
