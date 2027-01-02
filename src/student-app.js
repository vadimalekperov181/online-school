import { learnerStages } from '../shared/student-labels.mjs';
import { money,slotDate,statuses } from '../shared/catalog.mjs';
import { esc,icon,option } from './ui.js';

const when=at=>slotDate.format(at)+' мск';
export function studentView({students,student}) {
  if (!students.length) return '<p>Здесь появятся записи, уроки и прогресс, когда школа начнёт вести занятия в этом чате.</p>';
  const chooser=students.length>1?`<label class="student-picker">Ученик и предмет<select data-student-id>${option('','Выберите ученика','')}
    ${students.map(item=>option(item.id,[item.full_name,item.subject].filter(Boolean).join(' · '),student?.lead.id)).join('')}</select></label>`:'';
  if (!student) return chooser;
  const {lead,info,lessons,payments,stage,remaining,streak}=student;
  const upcoming=lessons.filter(item=>item.at>Date.now()).sort((a,b)=>a.at-b.at).slice(0,6);
  return `${chooser}<div class="student-summary"><h3>${esc(lead.full_name || lead.subject)}</h3><p>${esc(lead.subject)} · ${lead.grade} класс · ${esc(learnerStages[stage])}</p>
    <dl><div><dt>Запись</dt><dd>${esc(statuses[lead.status])}</dd></div><div><dt>Осталось занятий</dt><dd>${remaining ?? '—'}</dd></div>
      ${streak?`<div><dt>Занятий подряд</dt><dd>${streak}</dd></div>`:''}</dl>
    ${info?.topic?`<p>Текущая тема <strong>${esc(info.topic)}</strong></p>`:''}
    ${info?.total?`<label>Прогресс <progress value="${info.completed}" max="${info.total}"></progress><small>${info.completed} из ${info.total} тем</small></label>`:''}
  </div>
  <div class="student-details">
    <details open><summary>${icon('calendar-days')} Расписание</summary>${upcoming.length?`<ul>${upcoming.map(item=>`<li><strong>${when(item.at)}</strong><span>${esc(item.title || item.subject || lead.subject)} · ${esc(item.teacher)}</span>${item.meeting?`<a href="${esc(item.meeting)}" target="_blank" rel="noopener noreferrer">Открыть урок</a>`:''}</li>`).join('')}</ul>`:'<p>Будущих занятий пока нет.</p>'}</details>
    <details><summary>${icon('book-open')} Домашнее задание</summary><p class="student-homework">${esc(info?.homework || 'Школа пока не добавила задание.')}</p></details>
    <details><summary>${icon('clipboard')} Оплаты</summary>
      ${payments.length?`<ul>${payments.slice(0,6).map(item=>`<li>${money.format(item.amount)} ₽ · ${item.credits} занятий · до ${esc(item.until_day)}</li>`).join('')}</ul>`:'<p>Записей об оплате пока нет.</p>'}
      ${info?.renew?`<a class="button outline" href="${esc(info.renew)}" target="_blank" rel="noopener noreferrer">Продлить абонемент</a>`:''}</details>
  </div>`;
}
