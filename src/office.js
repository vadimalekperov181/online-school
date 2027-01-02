import { features,money,palettes,seasonNames } from '../shared/catalog.mjs';
import { applyTheme,asset,checked,esc,icon,option,paintIcons,request,wordmark } from './ui.js';
import { leadsView,slotsView,teachersView } from './office-people.js';
import { campaignView,showCampaignPreview } from './office-campaign.js';
import { automationView,learningView } from './office-learning.js';

const roles={admin:'Администратор школы',teacher:'Преподаватель'};
const views={
  leads:['Заявки','clipboard',leadsView], pupils:['Ученики','graduation-cap',learningView], slots:['Расписание','calendar-days',slotsView],
  teachers:['Преподаватели','users',teachersView], catalog:['Услуги и цены','book-open',catalogView],
  promotions:['Акции','sparkles',promotionsView], campaign:['Рассылка','send',campaignView], automation:['Серии','clock',automationView], brand:['Оформление','settings-2',brandView]
};

function header(data) {
  return `<div class="learning-head"><header class="site-header wrap office-header">${wordmark(data.brand,asset('app.html'))}<a class="button header-button" href="${asset('app.html')}">${icon('chevron-left')} Приложение</a>${data.actor ? '<button class="button header-button" data-logout>Выйти</button>' : ''}</header></div>`;
}

function entrance(content) {
  return `<main class="wrap crm-entrance"><section class="crm-welcome" aria-labelledby="team-title">
    <div><p class="crm-welcome-tag">${icon('graduation-cap')} Для команды школы</p><h1 id="team-title">Кабинет школы</h1><p>Заявки, преподаватели и расписание в одном месте.</p></div>
    <img src="${asset('tiger-hero.webp')}" alt="" width="900" height="900" fetchpriority="high">
  </section>${content}</main>`;
}

function programForm(program,canPublish=true) {
  return `<form class="edit-form" data-save="program" data-id="${esc(program.id)}">
    <label>Название<input name="title" value="${esc(program.title)}" maxlength="120" required></label>
    <label>Подпись класса<input name="level" value="${esc(program.level)}" maxlength="50" required placeholder="8–9 класс"></label>
    <label>Классы через запятую<input name="grades" value="${esc(program.grades?.join(', '))}" required placeholder="8, 9"></label>
    <label>Предметы через запятую<input name="subjects" value="${esc(program.subjects?.join(', '))}" required></label>
    <label class="wide">Описание<textarea name="description" rows="2" maxlength="250" required>${esc(program.description)}</textarea></label>
    ${canPublish ? `<label class="line"><input type="checkbox" name="active" ${checked(program.active)}> Показывать на витрине и в боте</label>` : ''}
    <button class="button primary">${canPublish?'Сохранить программу':'Сохранить черновик'}</button>
  </form>`;
}

function catalogView(data,admin) {
  const programs=admin ? data.programs : data.programs.filter(program=>program.owner===data.actor.login);
  return `<div class="office-title"><div><h1>${admin?'Услуги и цены':'Мои услуги'}</h1><p>${admin?'Программы и цены для сайта и бота.':'Добавьте черновик услуги для публикации администратором.'}</p></div></div>
    <div class="edit-list">
      <details class="panel"><summary>${icon('plus')} Добавить услугу</summary>${programForm({active:true},admin)}</details>
      ${programs.map(program=>!admin && program.active ? `<p class="panel">${esc(program.title)} · Опубликована</p>`
        : `<details class="panel"><summary>${esc(program.title)} · ${program.active?esc(program.level):'Черновик'}</summary>${programForm(program,admin)}</details>`).join('')}
    </div>
    ${admin ? `<h2 class="office-subtitle">Тарифы</h2><div class="edit-list">${data.plans.map(plan=>`<details class="panel"><summary>${esc(plan.name)} · ${money.format(plan.price)} ₽</summary>
    <form class="edit-form" data-save="plan" data-id="${esc(plan.id)}">
      <label>Название<input name="name" value="${esc(plan.name)}" maxlength="40" required></label>
      <label>Цена в месяц, ₽<input type="number" min="1" max="1000000" name="price" value="${plan.price}" required></label>
      <label class="wide">Описание<input name="description" value="${esc(plan.description)}" maxlength="120" required></label>
      <fieldset class="wide"><legend>Что входит</legend>${features.map((feature,index)=>`<label class="line"><input type="checkbox" name="feature-${index}" ${checked(plan.features[index])}> ${esc(feature)}</label>`).join('')}</fieldset>
      <button class="button primary">Сохранить тариф</button>
    </form></details>`).join('')}</div>` : ''}`;
}

function promotionsView(data) {
  const form=item=>`<form class="edit-form" data-save="promotion" data-id="${esc(item.id)}">
    <label class="wide">Название акции<input name="title" maxlength="80" value="${esc(item.title)}" required></label>
    <label class="wide">Условия<textarea name="description" maxlength="250" rows="2" required>${esc(item.description)}</textarea></label>
    <label>Начало (мск)<input name="start" type="date" value="${esc(item.start)}"></label>
    <label>Окончание (мск)<input name="end" type="date" value="${esc(item.end)}"></label>
    <label>Тариф<select name="plan">${option('','Информационная акция',item.plan)}${data.plans.map(plan=>option(plan.id,plan.name,item.plan)).join('')}</select></label>
    <label>Скидка для тарифа, %<input name="discount" type="number" min="0" max="90" value="${esc(item.discount ?? 0)}"></label>
    <label class="line"><input type="checkbox" name="firstMonth" ${checked(item.firstMonth)}> Скидка на первый месяц</label>
    <label class="line"><input type="checkbox" name="active" ${checked(item.active)}> Показывать в период действия</label>
    <button class="button primary">Сохранить акцию</button>
  </form>`;
  return `<div class="office-title"><div><h1>Акции</h1><p>Даты, условия и скидки на тарифы</p></div></div><div class="edit-list">
    <details class="panel"><summary>${icon('plus')} Добавить акцию</summary>${form({active:true})}</details>
    ${data.promotions.map(item=>`<details class="panel"><summary>${esc(item.title)}${item.active?'':' · Скрыта'}</summary>${form(item)}</details>`).join('')}
  </div>`;
}

function brandView(data) {
  const brand=data.brand;
  return `<div class="office-title"><div><h1>Оформление</h1><p>Название, тексты и цветовая тема школы</p></div></div>
  <form class="panel edit-form" data-save="brand">
    <label>Название школы<input name="name" maxlength="100" value="${esc(brand.name)}" required></label>
    <label>Имя маскота<input name="mascot" maxlength="100" value="${esc(brand.mascot)}" required></label>
    <label class="wide">Заголовок<input name="headline" maxlength="100" value="${esc(brand.headline)}" required></label>
    <label class="wide">Текст первого экрана<textarea name="tagline" rows="3" maxlength="250" required>${esc(brand.tagline)}</textarea></label>
    <label>Сезон<select name="season">${Object.entries(seasonNames).map(([key,label])=>option(key,label,brand.season)).join('')}</select></label>
    <label>Палитра<select name="palette">${Object.entries(palettes).map(([key,label])=>option(key,label,brand.palette || 'auto')).join('')}</select></label>
    <label>Цвет акцента (необязательно)<input name="accent" pattern="#[a-fA-F0-9]{6}" value="${esc(brand.accent)}" placeholder="#f6cf70"></label>
    <label class="wide">Ссылка на фрагмент занятия<input name="lessonMedia" type="url" maxlength="500" value="${esc(brand.lessonMedia)}" placeholder="https://…"></label>
    <button class="button primary">Сохранить оформление</button>
  </form>`;
}

function valuesFor(form) {
  const values=new FormData(form);
  const body=Object.fromEntries(values);
  const type=form.dataset.save;
  if (form.dataset.id) body.id=form.dataset.id;
  if (type==='slot') {
    body.at=Date.parse(body.at+'+03:00');
    if (body.kind==='trial') body.student='';
  }
  if (type==='program') {
    body.grades=body.grades.split(',').map(value=>Number(value.trim()));
    body.subjects=body.subjects.split(',').map(value=>value.trim()).filter(Boolean);
  }
  if (['program','promotion'].includes(type)) body.active=values.has('active');
  if (type==='promotion') body.firstMonth=values.has('firstMonth');
  if (type==='campaign') body.includeOffers=values.has('includeOffers');
  if (type==='automation') {
    for (const key of ['reminders','summary','report','trial','return']) body[key]=values.has(key);
    for (const key of ['trialTexts','returnTexts','trialDays','returnDays']) body[key]=Array.from({length:3},(_,i)=>values.get(key+'-'+i));
  }
  if (type==='plan') body.features=features.map((_,index)=>values.has('feature-'+index));
  if (type==='teacher') {
    body.create=values.has('create');
    body.publicProfile=values.has('publicProfile');
  }
  if (type==='lesson') {
    body.completed=values.has('completed');
    if (body.at) body.at=Date.parse(body.at+'+03:00');
  }
  return body;
}

export async function showOffice(root,{live,catalog,telegram}) {
  let data;
  let accessToken;
  let message='';
  let tab='leads';
  const state={status:'',search:'',teacher:'',period:'upcoming',day:''};
  applyTheme(catalog.brand);
  if (!live) {
    root.innerHTML=header(catalog)+entrance(`<section class="panel crm-login-card"><h2>Вход через Telegram</h2><p>Откройте бота и отправьте /admin.</p>${catalog.botName ? `<a class="button primary" href="https://t.me/${esc(catalog.botName)}">${icon('send')} Открыть Telegram</a>` : ''}</section>`);
    paintIcons();
    return;
  }
  const api=(path,body)=>request(path,body,accessToken);
  const load=async()=>{
    data=await api('office');
    if (data.actor.role==='admin') {
      const roster=new Map(data.roster.map(item=>[item.id,item]));
      data.leads=data.leads.map(lead=>({...lead,...roster.get(lead.id)}));
      if (state.pupil) data.student=await api('pupil/read',{id:state.pupil});
    }
  };
  function login(problem='') {
    accessToken=undefined;
    root.innerHTML=header(catalog)+entrance(`<form class="panel edit-form crm-login-card" data-login>
      <h2 class="wide">${icon('lock-keyhole')} Войти в кабинет</h2>
      <label class="wide">${telegram?'Логин для отдельной учётной записи':'Логин'}<input name="login" ${telegram?'placeholder="Для владельца можно оставить пустым"':'required'} autocomplete="username"></label>
      <label class="wide">Пароль<input type="password" name="password" required autocomplete="current-password"></label>
      <p class="wide error" role="alert">${esc(problem)}</p><button class="button primary">Войти ${icon('arrow-right')}</button></form>`);
    paintIcons();
    const form=root.querySelector('[data-login]');
    form.onsubmit=async event=>{
      event.preventDefault();
      event.submitter.disabled=true;
      try {
        const credentials=Object.fromEntries(new FormData(form));
        if (telegram) {
          const result=await api('telegram-login',{...credentials,initData:telegram.initData});
          accessToken=result.accessToken;
        } else await api('login',credentials);
        await load();
        tab=data.actor.role==='teacher'?'slots':'leads';
        render();
      } catch (error) {
        form.querySelector('[role="alert"]').textContent=error.message;
        event.submitter.disabled=false;
      }
    };
  }
  function render() {
    const admin=data.actor.role==='admin';
    const allowed=admin ? Object.keys(views) : ['slots'];
    if (!allowed.includes(tab)) tab=allowed[0];
    applyTheme(data.brand);
    root.innerHTML=`${header(data)}<main class="wrap office">
      <aside class="office-sidebar">
        <div class="staff"><span>${icon('graduation-cap')}</span><div><strong>${esc(data.actor.name)}</strong><small>${roles[data.actor.role]}</small></div></div>
        <nav aria-label="Разделы кабинета">${allowed.map(key=>`<button class="button ${key===tab?'active':''}" ${key===tab?'aria-current="page"':''} data-tab="${key}">${icon(views[key][1])} ${views[key][0]}</button>`).join('')}</nav>
      </aside>
      <div class="office-content"><p class="notice crm-message" role="status">${esc(message)}</p>
        ${data.canPublish && ['teachers','catalog','promotions','brand'].includes(tab)?`<button class="button outline" data-publish>${icon('arrow-up-right')} Опубликовать в приложении</button>`:''}
        ${views[tab][2](data,admin,state)}</div>
      </main>`;
    paintIcons();
    const slotForm=root.querySelector('[data-save="slot"]');
    if (slotForm) updateSlotFields(slotForm);
  }
  function updateSlotFields(form) {
    const teacher=form.elements.teacher.value;
    const program=data.programs.find(item=>item.id===form.elements.program.value);
    const select=form.elements.subject;
    const previous=select.value;
    select.innerHTML=option('','Выберите предмет','')+(program?.subjects ?? []).map(subject=>option(subject,subject,previous)).join('');
    const student=form.elements.student;
    for (const candidate of student.querySelectorAll('[data-student-teacher]')) {
      candidate.disabled=candidate.hidden=candidate.dataset.studentTeacher!==teacher || candidate.dataset.studentProgram!==program?.id ||
        (select.value && candidate.dataset.studentSubject!==select.value);
    }
    if (student.selectedOptions[0]?.disabled) student.value='';
  }
  function showError(error) {
    if (error.status===401) {login(error.message);return;}
    const note=root.querySelector('.crm-message');
    if (!note) return;
    note.className='error crm-message';
    note.setAttribute('role','alert');
    note.textContent=error.message;
  }
  async function save(type,body,button) {
    button.disabled=true;
    try {
      await api(type,body);
      if (type==='slot/remove') state.lesson=null;
      if (type==='teacher') state.profile=body.login;
      try { await load(); }
      catch (error) {
        showError(error);
        return;
      }
      message='Изменения сохранены.';
      render();
    } catch (error) {
      showError(error);
      button.disabled=false;
    }
  }
  root.addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const info=button.dataset;
    try {
      if ('logout' in info) {await api('logout',{});login();return;}
      if ('publish' in info) {
        button.disabled=true;
        try {
          const result=await api('publish',{});
          message=result.changed?'Витрина поставлена на обновление в GitHub Pages.':'Витрина уже показывает актуальный каталог.';
          render();
        } finally {button.disabled=false;}
        return;
      }
      if (info.campaign) {
        const action=info.campaign;
        if (action==='preview') {
          showCampaignPreview(root.querySelector('.crm-campaign-preview'),await api('campaign/preview',{}));
          return;
        }
        if (action==='send' && !window.confirm('Поставить сообщение в очередь для подписчиков?')) return;
        if (action==='enable' && !window.confirm('Включить ежедневную отправку до выбранной даты?')) return;
        button.disabled=true;
        try {
          if (action==='send') {
            const result=await api('campaign/send',{});
            message='В очереди получателей: '+result.count+'.';
          } else {
            await api('campaign/daily',{enabled:action==='enable'});
            message=action==='enable'?'Расписание включено.':'Расписание приостановлено.';
          }
          await load();
          render();
        } finally {button.disabled=false;}
        return;
      }
      if (info.tab) {await load();tab=info.tab;state.lead=null;state.lesson=null;}
      else if (info.pupil) {state.pupil=info.pupil;tab='pupils';await load();}
      else if (info.lead) {state.lead=info.lead;tab='leads';}
      else if (info.lesson) {state.lesson=Number(info.lesson);tab='slots';}
      else if (info.teacher) {state.profile=info.teacher;}
      else if (info.teacherSchedule) {state.teacher=info.teacherSchedule;tab='slots';state.lesson=null;}
      else if (info.remove) {
        if (window.confirm('Убрать занятие? Связанная заявка сохранится.')) await save('slot/remove',{id:Number(info.remove),cancel:true},button);
        return;
      } else return;
      message='';
      render();
      if (info.tab) root.querySelector('[data-tab="'+tab+'"]')?.focus();
    } catch (error) {showError(error);}
  });
  root.addEventListener('submit',event=>{
    const form=event.target;
    if (form.dataset.save) {
      event.preventDefault();
      save(form.dataset.save,valuesFor(form),event.submitter);
    } else if (form.matches('[data-lead-filter],[data-schedule-filter],[data-learning-filter]')) {
      event.preventDefault();
      Object.assign(state,Object.fromEntries(new FormData(form)));
      render();
    }
  });
  root.addEventListener('change',event=>{
    const form=event.target.form;
    if (event.target.matches('[data-lesson-kind]')) {
      const lesson=event.target.value==='lesson';
      const fields=root.querySelector('[data-lesson-fields]');
      fields.hidden=!lesson;
      fields.querySelector('[name="title"]').required=lesson;
    }
    if (form?.dataset.save==='slot' && ['teacher','program','subject'].includes(event.target.name)) updateSlotFields(form);
  });
  if (telegram) login();
  else {
    try {await load();if(data.actor.role==='teacher')tab='slots';render();}
    catch (error) {login(error.status===401?'':error.message);}
  }
}
