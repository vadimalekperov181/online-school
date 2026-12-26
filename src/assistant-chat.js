import { advise,quickQuestions } from '../shared/assistant.mjs';
import { asset,esc,icon,paintIcons } from './ui.js';

export function openAssistant(dialog,catalog,{onTrial,site=asset('./')}={}) {
  if (dialog.open) return;
  const stop=new AbortController();
  const listeners={signal:stop.signal};
  dialog.innerHTML=`<div class="chat"><header class="chat-header"><span class="chat-avatar"><img src="${asset('tiger-mark.webp')}" width="46" height="46" alt=""></span>
    <div><h2 id="helper-title">Помощник школы</h2><p>${esc(catalog.brand.mascot)}</p></div>
    <button class="icon-button" data-close aria-label="Закрыть">${icon('x')}</button></header>
    <div class="chat-body helper-body"><div class="question-log" role="log" aria-live="polite" aria-label="Диалог с помощником"><p class="bubble">Здравствуйте! Напишите, для какого класса и предмета вы ищете занятия. Также можно спросить о пробном уроке, ценах и расписании.</p></div>
    <div class="helper-quick"></div>
    <form class="helper-form"><label>Ваш вопрос<input name="question" maxlength="320" autocomplete="off" required placeholder="Например, что есть для 9 класса?"></label>
    <button class="button primary" aria-label="Отправить вопрос">${icon('send')}</button></form></div></div>`;
  paintIcons();
  const log=dialog.querySelector('.question-log');
  const input=dialog.querySelector('input');
  const quick=dialog.querySelector('.helper-quick');
  let context={};
  let selection=null;
  const paintQuestions=questions=>{
    quick.innerHTML=questions.map(question=>`<button class="button outline" data-question="${esc(question)}">${esc(question)}</button>`).join('');
  };
  paintQuestions(quickQuestions);
  function answer(value) {
    const question=value.trim();
    if (!question) return;
    const response=advise(question,catalog,context);
    log.querySelector('[data-helper-trial]')?.remove();
    context=response.context;
    selection=response.selection ? {...response.selection,subject:catalog.programs.find(p=>p.id===response.selection.program)?.subjects.indexOf(response.selection.subject)} : {grade:context.grade};
    log.insertAdjacentHTML('beforeend',`<p class="bubble user-bubble">${esc(question)}</p><div class="bubble"><p>${esc(response.text)}</p>
      ${response.action==='trial' && onTrial ? '<button class="button text-button" data-helper-trial>Перейти к записи</button>' : ''}
      ${response.action==='bookingStatus' && catalog.botName ? `<a class="button text-button" href="https://t.me/${esc(catalog.botName)}">Открыть Telegram</a>` : ''}
      ${response.action==='plans' ? `<a class="button text-button" data-close href="${esc(site)}#plans">Сравнить тарифы</a>` : ''}</div>`);
    paintQuestions(response.choices);
    input.value='';
    log.lastElementChild.scrollIntoView({block:'end'});
  }
  dialog.addEventListener('click',event=>{
    if (event.target===dialog || event.target.closest('[data-close]')) {dialog.close();return;}
    if (event.target.closest('[data-helper-trial]')) {dialog.close();onTrial?.(selection ?? {});return;}
    const question=event.target.closest('[data-question]')?.dataset.question;
    if (question) answer(question);
  },listeners);
  dialog.addEventListener('submit',event=>{event.preventDefault();answer(input.value);},listeners);
  dialog.addEventListener('close',()=>stop.abort(),{...listeners,once:true});
  dialog.showModal();
  input.focus();
}
