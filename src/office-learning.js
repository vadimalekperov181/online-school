import { learnerStages } from '../shared/student-labels.mjs';
import { money,slotDate,statuses } from '../shared/catalog.mjs';
import { checked,esc,icon,option } from './ui.js';

const when=at=>slotDate.format(at)+' мск';
const stageFor=lead=>lead.stage || (lead.status==='paid'?'active':lead.status==='closed'?'closed':'trial');
const statusNames={yes:'Будет',no:'Просит связаться',attended:'Посетил',missed:'Пропустил'};

export function learningView(data,_admin,state) {
  const {student,report}=data;
  const search=(state.learningSearch ?? '').toLocaleLowerCase('ru').trim();
  const rows=data.leads.filter(lead=>!search || [lead.full_name,lead.subject,lead.id].some(value=>String(value ?? '').toLocaleLowerCase('ru').includes(search)));
  return `<div class="office-title"><div><h1>Ученики</h1><p>Обучение, посещения и зафиксированные оплаты</p></div></div>
  <div class="stats">${[['Заявки за 7 дней',report.leads],['Пробных проведено',report.attended],['Оплатили',report.paid.n],['Учатся сейчас',report.active],['Вернулись',report.returns],['Учтено оплат',money.format(report.paid.amount || 0)+' ₽']].map(([label,value])=>`<article><span>${label}</span><strong>${value}</strong></article>`).join('')}</div>
  <form class="crm-filters" data-learning-filter><label>Поиск<input name="learningSearch" value="${esc(state.learningSearch)}" placeholder="Ученик или предмет"></label><button class="button outline">Найти</button></form>
  ${rows.length?`<div class="crm-table-scroll" tabindex="0" role="region" aria-label="Ученики"><table class="crm-table"><thead><tr><th>Ученик</th><th>Предмет</th><th>Этап</th><th>Тема</th><th>Абонемент</th></tr></thead><tbody>
    ${rows.map(lead=>`<tr><th scope="row"><button class="button text-button" data-pupil="${esc(lead.id)}">${esc(lead.full_name || 'Заявка №'+lead.id)}</button></th><td>${esc(lead.subject)}</td><td>${esc(learnerStages[stageFor(lead)])}${lead.plan_requested_at && lead.status==='attended'?' <small>Выбран тариф</small>':''}</td><td>${esc(lead.topic || '—')}</td><td>${esc(lead.remaining ?? '—')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">Ученики появятся после первой заявки.</p>'}
  ${student?studentEditor(student,data.plans):''}`;
}

function studentEditor(data,plans) {
  const {lead,info,stage,payments,lessons,planRequest,trialAt,risk,next}=data;
  const plan=plans.find(item=>item.id===lead.plan);
  return `<section class="panel crm-profile"><h2>${esc(lead.full_name || lead.subject)}</h2><p>${esc(lead.subject)} · ${lead.grade} класс</p>
    <dl><dt>Статус заявки</dt><dd>${esc(statuses[lead.status])}</dd><dt>Контакт семьи</dt><dd>${esc(lead.contact)}</dd>
      <dt>Пробный урок</dt><dd>${trialAt?esc(when(trialAt)):'Время ещё не назначено'}</dd>
      <dt>Получено оплат</dt><dd>${money.format(payments.reduce((total,item)=>total+item.amount,0))} ₽</dd>
      ${plan?`<dt>Выбранный тариф</dt><dd>${esc(plan.name)}${planRequest?` · ${money.format(planRequest.price)} ₽ ${planRequest.first_month?'за первый месяц':'в месяц'}`:''}</dd>`:''}
      ${risk?`<dt>Риск ухода</dt><dd>${esc(risk)}</dd>`:''}
      ${next?`<dt>Следующий шаг</dt><dd>${esc(next.label)} · ${esc(when(next.at))}</dd>`:''}
    </dl>
    <button class="button outline" data-lead="${esc(lead.id)}">Открыть заявку и расписание</button>
    <form class="edit-form" data-save="pupil" data-id="${esc(lead.id)}">
      <label>Этап<select name="stage">${Object.entries(learnerStages).map(([key,label])=>option(key,label,stage)).join('')}</select></label>
      <label>Текущая тема<input name="topic" maxlength="100" value="${esc(info?.topic)}"></label>
      <label>Пройдено тем<input type="number" name="completed" min="0" max="1000" value="${info?.completed ?? 0}"></label>
      <label>Всего тем<input type="number" name="total" min="0" max="1000" value="${info?.total ?? 0}"></label>
      <label class="wide">Домашнее задание<textarea name="homework" maxlength="650" rows="3">${esc(info?.homework)}</textarea></label>
      <label class="wide">Ссылка на продление<input name="renew" type="url" maxlength="500" value="${esc(info?.renew)}" placeholder="https://…"></label>
      <button class="button primary">Сохранить прогресс</button>
    </form>
    <details class="panel"><summary>Учесть оплату</summary>
      <form class="edit-form" data-save="pupil/payment" data-id="${esc(lead.id)}">
        <input type="hidden" name="key" value="${crypto.randomUUID()}">
        <label>Получено, ₽<input type="number" name="amount" min="1" required></label>
        <label>Занятий в пакете<input type="number" name="credits" min="1" max="300" required></label>
        <label>Действует по<input type="date" name="until" required></label>
        <button class="button primary">Записать полученную оплату</button>
      </form>
      ${payments.length?`<ul>${payments.map(item=>`<li>${when(item.at)} · ${money.format(item.amount)} ₽ · ${item.credits} занятий · до ${esc(item.until_day)}</li>`).join('')}</ul>`:''}
    </details>
    <details class="panel"><summary>Посещения и ответы на напоминания</summary>
      ${lessons.length?lessons.slice(0,20).map(lesson=>`<div class="crm-lesson-attendance"><p>${when(lesson.at)} · ${esc(lesson.title || lesson.subject || lead.subject)} · ${esc(statusNames[lesson.result] || statusNames[lesson.response] || 'Ожидает отметки')}</p>
        ${lesson.at<=Date.now()?`<form class="edit-form" data-save="pupil/attendance" data-id="${esc(lead.id)}"><input type="hidden" name="slot" value="${lesson.id}">
          <label>Посещение<select name="result">${option('attended','Посетил',lesson.result)}${option('missed','Пропустил',lesson.result)}</select></label><button class="button outline">Сохранить</button></form>`:''}</div>`).join(''):'<p>Занятий пока нет.</p>'}
    </details>
  </section>`;
}

export function automationView(data) {
  const prefs=data.automation;
  const series=(key,label,days)=>`<fieldset class="wide"><legend>${label}</legend>${days.map((day,index)=>`<label>Через сколько дней<input type="number" min="1" max="90" required name="${key}Days-${index}" value="${day}"></label><label>Сообщение<textarea name="${key}Texts-${index}" rows="2" maxlength="500">${esc(prefs[key+'Texts'][index])}</textarea></label>`).join('')}</fieldset>`;
  return `<div class="office-title"><div><h1>Напоминания и серии</h1><p>Управление сообщениями ученикам и отчётами</p></div></div>
  <form class="panel edit-form" data-save="automation">
    ${[['reminders','Напоминания об уроках и абонементе'],['summary','Сводка прогресса раз в две недели'],['report','Отчёт по понедельникам'],['trial','Серия после пробного для подписчиков акций'],['return','Серия возврата для подписчиков акций']].map(([key,label])=>`<label class="wide line"><input type="checkbox" name="${key}" ${checked(prefs[key])}> ${label}</label>`).join('')}
    <label class="wide">Скидка на первый месяц после пробного, %<input type="number" name="trialDiscount" min="0" max="90" required value="${prefs.trialDiscount ?? 0}"></label>
    ${series('trial','После пробного',prefs.trialDays ?? [1,3,7])}
    ${series('return','После паузы',prefs.returnDays ?? [3,7,14])}
    <p class="wide">В тексте после пробного можно использовать {преподаватель}, {предмет} и {скидка}. Пустое сообщение пропускается. Серия останавливается после ответа или оплаты.</p>
    <button class="button primary">${icon('check')} Сохранить настройки</button>
  </form>`;
}
