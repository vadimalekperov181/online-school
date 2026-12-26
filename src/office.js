import { features,money,seasonNames,slotDate,sources,statuses } from '../shared/catalog.mjs';
import { applyTheme,checked,esc,icon,option,paintIcons,request,wordmark } from './ui.js';

const demoTeachers = [{login:'elena',name:'Елена Орлова'},{login:'mikhail',name:'Михаил Ким'}];
const demoLabels = {admin:'Администратор',teacher:'Преподаватель'};
const views = { leads:['Заявки','clipboard'],slots:['Расписание','calendar-days'],catalog:['Программы и тарифы','book-open'],brand:['Оформление','settings-2'] };
const fmt = value => slotDate.format(new Date(value));
let demoActor = 'admin';
let demoData;

function createDemo(catalog) {
  const now=Date.now();
  return {
    ...structuredClone(catalog),teachers:demoTeachers,
    leads:[
      {id:'DEMO-01',created:now,source:'december',grade:9,program_title:'Подготовка к ОГЭ',subject:'Математика',status:'booked',teacher:'elena',contact:'Тестовый контакт',slot:1},
      {id:'DEMO-02',created:now,source:'website',grade:11,program_title:'Подготовка к ЕГЭ',subject:'Русский язык',status:'new',contact:'Тестовый контакт'},
      {id:'DEMO-03',created:now,source:'circle',grade:8,program_title:'Уверенная база',subject:'Математика',status:'paid',teacher:'mikhail',contact:'Тестовый контакт'}
    ],
    slots:[
      {id:1,at:now+86400000,teacher:'elena',teacher_name:demoTeachers[0].name,program:'oge',lead_id:'DEMO-01'},
      {id:2,at:now+2*86400000,teacher:'elena',teacher_name:demoTeachers[0].name,program:'ege'}
    ]
  };
}

function officeHeader(data, live) {
  return `<header class="site-header wrap office-header">${wordmark(data.brand)}<a class="button header-button" href="#home">${icon('chevron-left')} На витрину</a>${live && data.actor ? '<button class="button outline" data-logout>Выйти</button>' : ''}</header>`;
}

function leadsView(data,isAdmin,filter) {
  const records = data.leads.filter(lead => !filter || lead.status === filter);
  return `<div class="office-title"><div><h1>Заявки на пробный</h1><p>От первого контакта до оплаты</p></div><label>Статус<select data-filter>${option('','Все заявки',filter)}${Object.entries(statuses).map(([key,label]) => option(key,label,filter)).join('')}</select></label></div>
  ${isAdmin ? `<div class="stats">${[['Все заявки',data.leads.length,'users'],['Пробный назначен',data.leads.filter(lead => lead.status === 'booked').length,'calendar-days'],['Оплачено',data.leads.filter(lead => lead.status === 'paid').length,'check']].map(([label,count,glyph]) => `<article><span>${icon(glyph)} ${label}</span><strong>${count}</strong></article>`).join('')}</div>` : ''}
  <div class="records">${records.length ? records.map(lead => `<form class="record" data-save="lead" data-id="${esc(lead.id)}">
      <div class="record-main"><h3>${esc(lead.subject)} · ${lead.grade} класс</h3><p>${esc(lead.program_title)} ${lead.source ? '· '+esc(sources[lead.source]) : ''}</p>
        ${isAdmin ? `<p><strong>${esc(lead.contact)}</strong> · №${esc(lead.id)}</p>` : ''}
        ${lead.slot ? `<p>${icon('calendar-days')} ${data.slots.find(slot => slot.id === lead.slot) ? fmt(data.slots.find(slot => slot.id === lead.slot).at)+' мск' : 'Время назначено'}</p>` : ''}
      </div>
      ${isAdmin ? `<label>Преподаватель<select name="teacher">${option('','Не назначен',lead.teacher)}${data.teachers.map(person => option(person.login,person.name,lead.teacher)).join('')}</select></label>` : ''}
      <label>Статус<select name="status">${Object.entries(statuses).filter(([key]) => isAdmin || ['booked','attended',lead.status].includes(key)).map(([key,label])=>option(key,label,lead.status)).join('')}</select></label>
      <button class="button outline">Сохранить</button>
    </form>`).join('') : '<p class="empty">Заявок с таким статусом пока нет.</p>'}</div>`;
}

function slotsView(data,isAdmin) {
  const sorted = [...data.slots].sort((a,b) => a.at-b.at);
  return `<div class="office-title"><div><h1>Расписание</h1><p>Пробные уроки по 30 минут. Московское время.</p></div></div>
  <form class="panel edit-form" data-save="slot">
    <h2>Добавить окно</h2>
    ${isAdmin ? `<label>Преподаватель<select name="teacher" required>${option('','Выберите',null)}${data.teachers.map(item => option(item.login,item.name)).join('')}</select></label>` : ''}
    <label>Программа<select name="program" required>${data.programs.filter(program => program.active).map(program => option(program.id,program.title)).join('')}</select></label>
    <label>Дата и время (мск)<input type="datetime-local" name="at" required></label>
    <button class="button primary">${icon('plus')} Добавить</button>
  </form>
  <div class="records">${sorted.length ? sorted.map(slot => `<article class="record">
    <div class="record-main"><h3>${fmt(slot.at)} мск</h3><p>${esc(data.programs.find(item => item.id === slot.program)?.title || slot.program)} · ${esc(slot.teacher_name)}</p></div>
    <span class="slot-status">${slot.lead_id ? 'Занято · №'+esc(slot.lead_id) : slot.at > Date.now() ? 'Свободно' : 'Прошло'}</span>
    ${slot.lead_id ? '' : `<button class="button outline" data-remove="${slot.id}">Убрать окно</button>`}
  </article>`).join('') : '<p class="empty">Расписание пока пустое.</p>'}</div>`;
}

function programForm(program,canPublish = true) {
  return `<form class="edit-form" data-save="program" data-id="${esc(program.id)}">
    <label>Название<input name="title" value="${esc(program.title)}" maxlength="120" required></label>
    <label>Подпись класса<input name="level" value="${esc(program.level)}" maxlength="50" required placeholder="8–9 класс"></label>
    <label class="wide">Классы через запятую<input name="grades" value="${esc(program.grades?.join(', '))}" required placeholder="8, 9"></label>
    <label class="wide">Предметы через запятую<input name="subjects" value="${esc(program.subjects?.join(', '))}" required></label>
    <label class="wide">Описание<textarea name="description" rows="2" maxlength="250" required>${esc(program.description)}</textarea></label>
    ${canPublish ? `<label class="line"><input type="checkbox" name="active" ${checked(program.active)}> Показывать на витрине и в боте</label>` : ''}
    <button class="button primary">${canPublish ? 'Сохранить программу' : 'Сохранить черновик'}</button>
  </form>`;
}

function catalogView(data,isAdmin) {
  if (!isAdmin) {
    const own=data.programs.filter(program=>program.owner===data.actor.login);
    return `<div class="office-title"><div><h1>Мои услуги</h1><p>Добавьте черновик. Администратор проверит его и опубликует.</p></div></div>
    <div class="edit-list"><details class="panel"><summary>${icon('plus')} Добавить услугу</summary>${programForm({},false)}</details>
    ${own.map(program=>program.active ? `<p class="panel">${esc(program.title)} · Опубликована</p>`
      : `<details class="panel"><summary>${esc(program.title)} · Черновик</summary>${programForm(program,false)}</details>`).join('')}</div>`;
  }
  return `<div class="office-title"><div><h1>Программы и тарифы</h1><p>Изменения видны на витрине и в Telegram-боте.</p></div></div>
  <div class="edit-list">
    <details class="panel"><summary>${icon('plus')} Добавить программу</summary>${programForm({active:true})}</details>
    ${data.programs.map(program=>`<details class="panel"><summary>${esc(program.title)} · ${program.active ? esc(program.level) : 'Черновик'}</summary>${programForm(program)}</details>`).join('')}
  </div>
  <h2 class="office-subtitle">Тарифы</h2><div class="edit-list">${data.plans.map(plan => `<details class="panel"><summary>${esc(plan.name)} · ${money.format(plan.price)} ₽</summary>
    <form class="edit-form" data-save="plan" data-id="${esc(plan.id)}">
      <label>Название<input name="name" value="${esc(plan.name)}" maxlength="40" required></label>
      <label>Цена в месяц, ₽<input type="number" min="1" max="1000000" name="price" value="${plan.price}" required></label>
      <label class="wide">Описание<input name="description" value="${esc(plan.description)}" maxlength="120" required></label>
      <fieldset class="wide"><legend>Что входит</legend>${features.map((feature,index)=>`<label class="line"><input type="checkbox" name="feature-${index}" ${checked(plan.features[index])}> ${esc(feature)}</label>`).join('')}</fieldset>
      <button class="button primary">Сохранить тариф</button>
    </form></details>`).join('')}</div>`;
}

function brandView(data) {
  return `<div class="office-title"><div><h1>Оформление</h1><p>Настройте витрину и приветствие бота для своей школы.</p></div></div>
  <form class="panel edit-form" data-save="brand">
    <label>Название школы<input name="name" maxlength="100" value="${esc(data.brand.name)}" required></label>
    <label>Имя маскота<input name="mascot" maxlength="100" value="${esc(data.brand.mascot)}" required></label>
    <label class="wide">Заголовок<input name="headline" maxlength="100" value="${esc(data.brand.headline)}" required></label>
    <label class="wide">Текст первого экрана<textarea name="tagline" rows="3" maxlength="250" required>${esc(data.brand.tagline)}</textarea></label>
    <label>Оформление по сезону<select name="season">${Object.entries(seasonNames).map(([key,label])=>option(key,label,data.brand.season)).join('')}</select></label>
    <label>Цвет акцента (необязательно)<input name="accent" pattern="#[a-fA-F0-9]{6}" value="${esc(data.brand.accent)}" placeholder="#f6cf70"></label>
    <button class="button primary">Сохранить оформление</button>
  </form>`;
}

function demoWrite(actor,route,body) {
  if (route === 'lead') {
    const item = demoData.leads.find(lead => lead.id === body.id);
    if (item.slot && Object.hasOwn(body,'teacher') && item.teacher !== body.teacher && body.status !== 'closed') throw new Error('Сначала отмените запись, чтобы сменить преподавателя.');
    Object.assign(item,body);
    if (body.status === 'closed') {
      const slot = demoData.slots.find(slot => slot.id === item.slot);
      if (slot) delete slot.lead_id;
      item.slot=null;
    }
  }
  if (route === 'slot') {
    if (body.at <= Date.now()) throw new Error('Выберите будущую дату.');
    const teacher = demoTeachers.find(item => item.login === (body.teacher || actor.login));
    if (demoData.slots.some(slot => slot.teacher === teacher.login && Math.abs(slot.at-body.at) < 1800000)) throw new Error('У преподавателя уже есть пересекающееся занятие.');
    demoData.slots.push({...body,id:Math.max(0,...demoData.slots.map(slot => slot.id))+1,teacher:teacher.login,teacher_name:teacher.name});
  }
  if (route === 'slot/remove') demoData.slots=demoData.slots.filter(slot => slot.id !== body.id);
  if (route === 'brand') demoData.brand=body;
  if (route === 'plan') Object.assign(demoData.plans.find(plan => plan.id === body.id),body);
  if (route === 'program') {
    if (!body.grades.length || body.grades.some(grade=>![8,9,10,11].includes(grade)) || !body.subjects.length) throw new Error('Укажите классы от 8 до 11 и добавьте предметы.');
    const program=demoData.programs.find(item => item.id === body.id);
    if (program) Object.assign(program,body);
    else demoData.programs.push({...body,id:crypto.randomUUID().slice(0,8),icon:'book-open',...(actor.role === 'teacher' ? {owner:actor.login,active:false} : {})});
  }
}

export async function showOffice(root,{live,catalog,onCatalog}) {
  let data;
  let tab = 'leads';
  let filter = '';
  let message = '';
  let error = false;
  const here = () => location.hash === '#office';
  async function load() {
    if (live) { data=await request('office');return; }
    demoData ??= createDemo(catalog);
    const actor = demoActor === 'admin' ? {login:'demo',name:'Администратор',role:'admin'} : {...demoTeachers[0],role:'teacher'};
    data={...demoData,actor};
    if (actor.role === 'teacher') {
      data.leads = data.leads.filter(lead => lead.teacher === actor.login);
      data.slots = data.slots.filter(slot => slot.teacher === actor.login);
    }
  }
  function login(problem = '') {
    root.innerHTML=`${officeHeader(catalog,live)}<main class="wrap login"><form class="panel edit-form" data-login>
      <h1 class="wide">Вход в кабинет</h1><label class="wide">Логин<input name="login" required autocomplete="username"></label>
      <label class="wide">Пароль<input type="password" name="password" required autocomplete="current-password"></label>
      <p class="wide error" role="alert">${esc(problem)}</p><button class="button primary">Войти</button></form></main>`;
    paintIcons();
    const form=root.querySelector('[data-login]');
    form.onsubmit=async event=>{
      event.preventDefault();
      event.submitter.disabled=true;
      try { await request('login',Object.fromEntries(new FormData(form)));await load();render(); }
      catch (problem) {
        form.querySelector('[role="alert"]').textContent=problem.message;
        event.submitter.disabled=false;
      }
    };
  }
  function render() {
    if (!here()) return;
    const isAdmin=data.actor.role === 'admin';
    const activeViews=isAdmin ? Object.keys(views) : ['slots','leads','catalog'];
    if (!activeViews.includes(tab)) tab=activeViews[0];
    applyTheme(data.brand);
    root.innerHTML=`${officeHeader(data,live)}<main class="wrap office">
      <aside class="office-sidebar">
        <div class="staff"><span>${icon('graduation-cap')}</span><div><strong>${esc(data.actor.name)}</strong><small>${demoLabels[data.actor.role]}</small></div></div>
        ${!live ? `<label>Демо-роль<select data-role>${Object.entries(demoLabels).map(([key,label])=>option(key,label,data.actor.role)).join('')}</select></label>` : ''}
        <nav aria-label="Разделы кабинета">${activeViews.map(key=>`<button class="button ${key === tab ? 'active' : ''}" ${key === tab ? 'aria-current="page"' : ''} data-tab="${key}">${icon(views[key][1])} ${!isAdmin && key === 'catalog' ? 'Мои услуги' : views[key][0]}</button>`).join('')}</nav>
      </aside>
      <div class="office-content">
        ${message ? `<p class="${error ? 'error' : 'notice'}" role="${error ? 'alert' : 'status'}">${esc(message)}</p>` : ''}
        ${{leads:leadsView,slots:slotsView,catalog:catalogView,brand:brandView}[tab](data,isAdmin,filter)}
      </div></main>`;
    paintIcons();
    root.querySelector('[data-role]')?.addEventListener('change',async event=>{demoActor=event.target.value;tab=demoActor==='teacher'?'slots':'leads';filter='';message='';await load();render();});
    root.querySelector('[data-filter]')?.addEventListener('change',event=>{
      filter=event.target.value;render();root.querySelector('[data-filter]')?.focus();
    });
    for (const button of root.querySelectorAll('[data-tab]')) button.onclick=async()=>{
      const selected=button.dataset.tab;
      tab=selected;message='';
      if (live) {
        try { await load(); }
        catch (problem) {
          if (!here()) return;
          if (problem.status===401) { login(problem.message);return; }
          error=true;message=problem.message;
        }
      }
      render();
      if (here() && tab===selected) root.querySelector('[data-tab="'+tab+'"]')?.focus();
    };
    for (const button of root.querySelectorAll('[data-remove]')) button.onclick=()=>save('slot/remove',{id:Number(button.dataset.remove)},button);
    const logout=root.querySelector('[data-logout]');
    if (logout) logout.onclick=async()=>{await request('logout',{});if(here())login();};
    for (const form of root.querySelectorAll('[data-save]')) form.onsubmit=event=>{
      event.preventDefault();
      const values=new FormData(form);
      const body=Object.fromEntries(values);
      const type=form.dataset.save;
      if (form.dataset.id) body.id=form.dataset.id;
      if (type === 'slot') body.at=Date.parse(body.at+'+03:00');
      if (type === 'program') {
        body.grades=body.grades.split(',').map(value=>Number(value.trim()));
        body.subjects=body.subjects.split(',').map(value=>value.trim()).filter(Boolean);
        body.active=values.has('active');
      }
      if (type === 'plan') body.features=features.map((_,index)=>values.has('feature-'+index));
      save(type,body,event.submitter);
    };
  }

  async function save(type,body,button) {
    if (button) button.disabled=true;
    try {
      if (live) await request(type,body);
      else demoWrite(data.actor,type,body);
      await load();
      if (['plan','program','brand'].includes(type)) {
        const published = live ? await request('public') : {
          brand:demoData.brand,plans:demoData.plans,programs:demoData.programs.filter(program=>program.active)
        };
        onCatalog(published);
      }
      error=false;message='Изменения сохранены.';render();
    } catch (problem) {
      if (!here()) return;
      if (problem.status===401) { login(problem.message);return; }
      error=true;message=problem.message;
      const banner=root.querySelector('.office-content > [role="alert"],.office-content > [role="status"]');
      if (banner) {banner.textContent=message;banner.className='error';banner.setAttribute('role','alert');}
      else {
        const note=document.createElement('p');note.className='error';note.setAttribute('role','alert');note.textContent=message;
        root.querySelector('.office-content').prepend(note);
      }
      if (button) button.disabled=false;
    }
  }
  try { await load();render(); }
  catch (problem) { if (here()) login(problem.status === 401 ? '' : problem.message); }
}
