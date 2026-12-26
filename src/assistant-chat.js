import { answerQuestion,quickQuestions } from '../shared/assistant.mjs';
import { asset,esc,icon,paintIcons } from './ui.js';

const links={trial:['Выбрать пробный','#trial'],programs:['Открыть программы','#programs'],plans:['Сравнить цены','#plans']};

export function openAssistant(dialog,catalog) {
  if (dialog.open) return;
  const stop=new AbortController();
  const listeners={signal:stop.signal};
  dialog.innerHTML=`<div class="chat"><header class="chat-header"><span class="chat-avatar"><img src="${asset('tiger-mark.webp')}" width="46" height="46" alt=""></span>
    <div><h2 id="helper-title">${esc(catalog.brand.mascot)} на связи</h2><p>Помощник школы</p></div>
    <button class="icon-button" data-close aria-label="Закрыть">${icon('x')}</button></header>
    <div class="chat-body helper-body"><div class="question-log" role="log" aria-live="polite" aria-label="Диалог со Штрихом"><p class="bubble">Привет! Спроси, что есть для твоего класса, сколько стоят занятия или как проходит пробный урок.</p></div>
    <div class="helper-quick">${quickQuestions.map(question=>`<button class="button outline" data-question="${esc(question)}">${esc(question)}</button>`).join('')}</div>
    <form class="helper-form"><label>Ваш вопрос<input name="question" maxlength="320" autocomplete="off" required placeholder="Например, что есть для 9 класса?"></label>
    <button class="button primary" aria-label="Отправить вопрос">${icon('send')}</button></form></div></div>`;
  paintIcons();
  const log=dialog.querySelector('.question-log');
  const input=dialog.querySelector('input');
  function answer(value) {
    const question=value.trim();
    if (!question) return;
    const response=answerQuestion(question,catalog);
    const link=links[response.action];
    log.insertAdjacentHTML('beforeend',`<p class="bubble user-bubble">${esc(question)}</p><div class="bubble"><p>${esc(response.text)}</p>
      ${link ? `<a class="button text-button" data-close href="${link[1]}">${link[0]}</a>` : ''}</div>`);
    input.value='';
    log.lastElementChild.scrollIntoView({block:'end'});
  }
  dialog.addEventListener('click',event=>{
    if (event.target===dialog || event.target.closest('[data-close]')) {dialog.close();return;}
    const question=event.target.closest('[data-question]')?.dataset.question;
    if (question) answer(question);
  },listeners);
  dialog.addEventListener('submit',event=>{event.preventDefault();answer(input.value);},listeners);
  dialog.addEventListener('close',()=>stop.abort(),{...listeners,once:true});
  dialog.showModal();
  input.focus();
}
