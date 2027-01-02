import { schoolDate,slotDate,sources,statuses } from '../shared/catalog.mjs';
import { esc,icon,option } from './ui.js';
import { quizChannel,quizLevel,quizTime } from '../shared/qualification.mjs';

const when = value => value ? slotDate.format(new Date(value))+' мск' : '—';
const personName = (data,login) => data.teachers.find(item=>item.login===login)?.name || '—';
const slotName = (data,slot) => slot.title || slot.subject || data.leads.find(item=>item.id===slot.lead_id)?.subject || data.programs.find(item=>item.id===slot.program)?.title || slot.program;
const teacherLabel = person => person.name+' · '+person.login;
const contextFor=lead=>{
  const data=JSON.parse(lead.qualification || '{}');
  return [quizLevel[data.level],quizTime[data.time],quizChannel[data.channel]].filter(Boolean).join(' · ');
};

function table(label,headers,rows,empty) {
  if (!rows.length) return `<p class="empty">${empty}</p>`;
  return `<div class="crm-table-scroll" tabindex="0" role="region" aria-label="${label}"><table class="crm-table"><caption class="sr-only">${label}</caption>
    <thead><tr>${headers.map(value=>`<th scope="col">${value}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

function metrics(items) {
  return `<div class="stats">${items.map(([label,count,glyph])=>`<article><span>${icon(glyph)} ${label}</span><strong>${count}</strong></article>`).join('')}</div>`;
}

function leadEditor(data,lead,admin) {
  const choices=data.slots.filter(slot=>slot.kind==='trial' && slot.program===lead.program && (!slot.subject || slot.subject===lead.subject) && (slot.id===lead.slot || (!slot.lead_id && slot.at>Date.now())));
  return `<form class="panel edit-form" data-save="lead" data-id="${esc(lead.id)}">
    <h2 class="wide">${esc(lead.full_name || lead.subject)} · №${esc(lead.id)}</h2><p class="wide">${esc(lead.subject)} · ${lead.grade} класс${admin && lead.requested_at?' · Запрошено '+esc(when(lead.requested_at)):''}</p>
    ${admin && contextFor(lead)?`<p class="wide">${esc(contextFor(lead))}</p>`:''}
    ${admin && lead.plan?`<p class="wide"><strong>${lead.plan_requested_at?'Запрос тарифа':'Предпочтительный тариф'}</strong> ${esc(data.plans.find(item=>item.id===lead.plan)?.name ?? lead.plan)}</p>`:''}
    ${admin ? `<p class="wide"><strong>Контакт семьи</strong> ${esc(lead.contact)}</p><label>Преподаватель<select name="teacher">${option('','Выбрать по времени',lead.teacher)}${data.teachers.map(person=>option(person.login,person.name,lead.teacher)).join('')}</select></label>
    <label>Пробный урок<select name="slot">${option('','Без времени',lead.slot)}${choices.map(slot=>option(slot.id,when(slot.at)+' · '+slot.teacher_name,lead.slot)).join('')}</select></label>` : ''}
    <label>Статус<select name="status">${Object.entries(statuses).filter(([key])=>admin || ['booked','attended',lead.status].includes(key)).map(([key,label])=>option(key,label,lead.status)).join('')}</select></label>
    <button class="button primary">Сохранить заявку</button>
  </form>`;
}

export function leadsView(data,admin,state) {
  const search=state.search.trim().toLowerCase();
  const records=data.leads.filter(lead=>(!state.status || lead.status===state.status) && (!search || [lead.id,lead.full_name,lead.subject,lead.contact,lead.program_title,contextFor(lead)].some(value=>String(value ?? '').toLowerCase().includes(search))));
  const selected=data.leads.find(lead=>lead.id===state.lead);
  const rows=records.map(lead=>`<tr><th scope="row"><button class="button text-button" data-lead="${esc(lead.id)}">${esc(lead.full_name || 'Заявка №'+lead.id)}</button><small>№${esc(lead.id)}${lead.source ? ' · '+esc(sources[lead.source]) : ''}</small></th><td>${esc(lead.subject)}<small>${lead.grade} класс</small></td>
    ${admin ? `<td>${esc(lead.contact)}</td><td>${esc(personName(data,lead.teacher))}</td>` : ''}
    <td>${lead.slot ? esc(when(data.slots.find(slot=>slot.id===lead.slot)?.at)) : admin && lead.requested_at ? `<small>Желаемое время</small>${esc(when(lead.requested_at))}` : '—'}</td><td><span class="crm-tag" data-state="${esc(lead.status)}">${esc(statuses[lead.status])}</span></td></tr>`);
  return `<div class="office-title"><div><h1>${admin?'Заявки школы':'Мои ученики'}</h1><p>Назначения, время и статус занятий</p></div></div>
    ${metrics([['Заявки',data.leads.length,'users'],['Пробный назначен',data.leads.filter(lead=>lead.status==='booked').length,'calendar-days'],[admin?'Оплачено':'Пробный проведён',data.leads.filter(lead=>lead.status===(admin?'paid':'attended')).length,'check']])}
    ${selected ? leadEditor(data,selected,admin) : ''}
    <form class="crm-filters" data-lead-filter><label>Поиск<input name="search" value="${esc(state.search)}" placeholder="Ученик, предмет или номер"></label><label>Статус<select name="status">${option('','Все заявки',state.status)}${Object.entries(statuses).map(([key,label])=>option(key,label,state.status)).join('')}</select></label><button class="button outline">Найти</button></form>
    ${table('Заявки на пробный',['Ученик','Предмет',...(admin?['Телефон','Преподаватель']:[]),'Дата и время','Статус'],rows,'Заявок пока нет.')}`;
}

function scheduleRows(data,slots,admin=true) {
  return slots.map(slot=>{
    const regular=slot.kind==='lesson';
    const label=regular ? (slot.lesson_status==='done' ? 'Проведён' : 'Урок') : (slot.lead_id ? 'Пробный назначен' : 'Свободное окно');
    const who=slot.lead_id || slot.student_lead;
    const pupil=data.leads.find(lead=>lead.id===who);
    return `<tr><th scope="row">${esc(when(slot.at))}<small>${slot.minutes} мин</small></th><td><strong>${esc(slotName(data,slot))}</strong><small>${esc(admin?slot.teacher_name:slot.subject)}</small></td>
      <td><span class="crm-tag" data-state="${regular?(slot.lesson_status==='done'?'attended':'booked'):(slot.lead_id?'booked':'new')}">${label}</span>
      ${who ? admin?`<button class="button text-button" data-lead="${esc(who)}">${esc(pupil?.full_name || '№'+who)}</button>`:`<small>${esc(pupil?.full_name || '№'+who)}</small>` : ''}
      ${slot.attendance_response?`<small>${slot.attendance_response==='no'?'Просит связаться':'Подтвердил участие'}</small>`:''}</td>
      <td>${admin?`<button class="button outline" data-lesson="${slot.id}">Открыть</button>`:
        slot.meeting?`<a class="button outline" href="${esc(slot.meeting)}" target="_blank" rel="noopener noreferrer">Открыть урок</a>`:'—'}</td></tr>`;
  });
}

function lessonEditor(data,slot) {
  return `<form class="panel edit-form" data-save="lesson" data-id="${slot.id}">
    <h2 class="wide">${esc(slotName(data,slot))}</h2><p class="wide">${esc(when(slot.at))} · ${esc(slot.teacher_name)} · ${slot.minutes} мин</p>
    ${slot.lesson_status!=='done' ? `<label>Время (мск)<input type="datetime-local" name="at" value="${new Date(slot.at+10800000).toISOString().slice(0,16)}" required></label>` : ''}
    <label>Ссылка на урок<input name="meeting" type="url" maxlength="500" value="${esc(slot.meeting)}" placeholder="https://…"></label>
    ${slot.meeting ? `<a class="button outline" href="${esc(slot.meeting)}" target="_blank" rel="noopener noreferrer">Открыть урок ${icon('arrow-up-right')}</a>` : ''}
    ${slot.kind==='lesson' && slot.lesson_status!=='done' ? '<label class="line"><input type="checkbox" name="completed"> Отметить проведённым</label>' : ''}
    <button class="button primary">Сохранить урок</button>
    ${slot.at>Date.now() && slot.lesson_status!=='done'?`<button type="button" class="button outline" data-remove="${slot.id}">Убрать из расписания</button>`:''}
  </form>`;
}

function scheduleForm(data,state) {
  return `<form class="panel edit-form" data-save="slot">
    <h2>Добавить в расписание</h2>
    <label>Преподаватель<select name="teacher" required>${option('','Выберите',state.teacher)}${data.teachers.map(person=>option(person.login,teacherLabel(person),state.teacher)).join('')}</select></label>
    <label>Программа<select name="program" required>${data.programs.filter(program=>program.active).map(program=>option(program.id,program.title)).join('')}</select></label>
    <label>Предмет<select name="subject" required></select></label>
    <label>Дата и время (мск)<input type="datetime-local" name="at" required></label>
    <label>Тип<select name="kind" data-lesson-kind>${option('trial','Свободное окно для пробного')}${option('lesson','Учебный урок')}</select></label>
    <div class="wide crm-extra" data-lesson-fields hidden>
      <label>Тема урока<input name="title" maxlength="100"></label>
      <label>Длительность<select name="minutes">${[30,45,60,90].map(minutes=>option(minutes,minutes+' мин',60)).join('')}</select></label>
      <label>Ученик<select name="student">${option('','Без назначения')}${data.leads.filter(lead=>lead.teacher && lead.status!=='closed').map(lead=>`<option value="${esc(lead.id)}" data-student-teacher="${esc(lead.teacher)}" data-student-program="${esc(lead.program)}" data-student-subject="${esc(lead.subject)}">${esc(lead.full_name || lead.subject)} · №${esc(lead.id)}</option>`).join('')}</select></label>
    </div>
    <label>Ссылка на урок<input type="url" name="meeting" maxlength="500" placeholder="https://…"></label>
    <button class="button primary">${icon('plus')} Добавить</button>
  </form>`;
}

export function slotsView(data,admin,state) {
  const selected=admin && data.slots.find(slot=>slot.id===state.lesson);
  const records=[...data.slots].filter(slot=>(!state.teacher || slot.teacher===state.teacher) &&
    (state.day ? schoolDate.format(slot.at)===state.day : state.period==='all' || (state.period==='past' ? slot.at<Date.now() : slot.at>=Date.now()))).sort((a,b)=>a.at-b.at);
  return `<div class="office-title"><div><h1>${admin?'Расписание':'Мои уроки'}</h1><p>${admin?'Пробные, учебные уроки и свободные окна':'Назначенные занятия и ссылки на уроки'}</p></div></div>
    ${selected ? lessonEditor(data,selected) : ''}
    <form class="crm-filters" data-schedule-filter>
      ${admin ? `<label>Преподаватель<select name="teacher">${option('','Все преподаватели',state.teacher)}${data.teachers.map(person=>option(person.login,person.name,state.teacher)).join('')}</select></label>` : ''}
      <label>Период<select name="period">${option('upcoming','Предстоящие',state.period)}${option('past','Прошедшие',state.period)}${option('all','Все даты',state.period)}</select></label>
      <label>Конкретная дата (мск)<input name="day" type="date" value="${esc(state.day)}"></label>
      <button class="button outline">Показать</button>
    </form>
    ${table('Расписание занятий',['Время','Занятие','Статус',admin?'Действие':'Ссылка'],scheduleRows(data,records,admin),'В расписании на этот период пока нет занятий.')}
    ${admin?scheduleForm(data,state):''}`;
}

function teacherForm(person={}) {
  return `<form class="edit-form" data-save="teacher">
    <label>Имя<input name="name" required maxlength="120" value="${esc(person.name)}"></label>
    <label>Логин<input name="login" spellcheck="false" required maxlength="32" pattern="[a-z0-9\\-]{1,32}" value="${esc(person.login)}" ${person.login?'readonly':''}></label>
    <label>Telegram ID<input name="telegramId" inputmode="numeric" pattern="[0-9]{1,16}" value="${esc(person.telegram_id)}" placeholder="Команда /id у бота"></label>
    <label>${person.login?'Новый пароль (по желанию)':'Пароль от 12 символов'}<input name="password" type="password" minlength="12" maxlength="200" autocomplete="new-password" ${person.login?'':'required'}></label>
    <label class="wide">Предметы<input name="subjects" maxlength="250" value="${esc(person.subjects)}"></label>
    <label class="wide">О преподавателе<textarea name="bio" maxlength="600" rows="2">${esc(person.bio)}</textarea></label>
    <label>Опыт преподавания, лет<input name="experienceYears" type="number" min="0" max="70" value="${esc(person.experience_years)}"></label>
    <label class="line"><input type="checkbox" name="publicProfile" ${person.public_profile?'checked':''}> Публиковать имя, предметы, описание и опыт</label>
    ${person.login?'':'<input type="hidden" name="create" value="true">'}
    <button class="button primary">${person.login?'Сохранить преподавателя':'Добавить преподавателя'}</button>
  </form>`;
}

export function teachersView(data,_admin,state) {
  const person=data.teachers.find(teacher=>teacher.login===state.profile);
  const upcoming=data.slots.filter(slot=>slot.teacher===person?.login && slot.at>=Date.now()).sort((a,b)=>a.at-b.at);
  const stats=(login)=>{
    const students=data.leads.filter(lead=>lead.teacher===login && lead.status!=='closed').length;
    const lessons=data.slots.filter(slot=>slot.teacher===login && slot.at>=Date.now() && (slot.lead_id || slot.kind==='lesson')).length;
    return [students,lessons];
  };
  const rows=data.teachers.map(teacher=>{
    const [students,lessons]=stats(teacher.login);
    return `<tr><th scope="row"><button class="button text-button" data-teacher="${esc(teacher.login)}">${esc(teacher.name)}</button><small>${esc(teacher.login)}</small></th><td>${esc(teacher.subjects || '—')}</td><td>${students}</td><td>${lessons}</td></tr>`;
  });
  return `<div class="office-title"><div><h1>Преподаватели</h1><p>Профили, ученики и уроки</p></div></div>
    <details class="panel crm-add"><summary>${icon('plus')} Добавить преподавателя</summary>${teacherForm()}</details>
    ${table('Преподаватели школы',['Преподаватель','Предметы','Ученики','Будущие уроки'],rows,'Добавьте первого преподавателя, чтобы назначать занятия.')}
    ${person ? `<section class="panel crm-profile"><div class="office-title"><div><h2>${esc(person.name)}</h2><p>${esc(person.bio || person.subjects || 'Профиль преподавателя')}</p></div><button class="button outline" data-teacher-schedule="${esc(person.login)}">Расписание</button></div>
      ${metrics([['Ученики',stats(person.login)[0],'users'],['Будущие уроки',stats(person.login)[1],'calendar-days'],['Пробные проведены',data.leads.filter(lead=>lead.teacher===person.login && ['attended','paid'].includes(lead.status)).length,'check']])}
      ${table('Ближайшие занятия преподавателя',['Время','Занятие','Статус','Действие'],scheduleRows(data,upcoming.slice(0,8)), 'Предстоящих занятий пока нет.')}
      <details class="panel"><summary>Редактировать профиль и доступ</summary>${teacherForm(person)}</details>
    </section>` : ''}`;
}
