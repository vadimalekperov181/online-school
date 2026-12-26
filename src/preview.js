import { changeJourney,newJourney,renderJourney } from '../shared/journey.mjs';
import { asset,esc,icon,paintIcons,request } from './ui.js';

const stages = { role:'Кто записывается', grade:'Класс', program:'Программа', subject:'Предмет', slot:'Время', consent:'Согласие', contact:'Контакт' };
const demoSlots = () => [1,2,4].map((days,index) => ({id:index+1,at:Date.now()+days*86400000}));

const conversations = new WeakMap();

export function openConversation(dialog,catalog,{preview,live,plan,program,subject,grade,embedded = false}) {
  const campaign = new URLSearchParams(location.search).get('from') || (embedded ? 'app' : 'website');
  const hint = catalog.programs.find(item => item.id === program);
  const hintGrade = [8,9,10,11].includes(Number(grade)) ? Number(grade) : undefined;
  let state = {...newJourney(campaign,catalog),hintProgram:hint?.id,hintSubject:hint?.subjects[Number(subject)],hintGrade};
  if (!preview) state = {...state,step:'role',plan};
  let slots = [];
  let error = '';
  let pending = false;
  const resources = () => ({ catalog,slots,botName:catalog.botName,privacyUrl:catalog.privacyUrl,demo:!live,requestId:crypto.randomUUID() });
  const history = [];
  if (!embedded && dialog.open) return;
  conversations.get(dialog)?.abort();
  const stop = new AbortController();
  conversations.set(dialog,stop);
  const listeners = {signal:stop.signal};

  function draw(focus = true) {
    const view = renderJourney(state,resources());
    dialog.innerHTML = `<div class="chat">
      <header class="chat-header"><span class="chat-avatar"><img src="${asset('tiger-mark.webp')}" width="46" height="46" alt=""></span><div><h2 id="dialog-title">${preview ? 'Бот ' + esc(catalog.brand.name) : 'Пробный урок'}</h2><p>${live ? 'Запись в школу' : 'Интерактивное демо'}${hintGrade ? ' · '+hintGrade+' класс' : ''}</p></div>${embedded ? '' : `<button class="icon-button" data-close aria-label="Закрыть">${icon('x')}</button>`}</header>
      <div class="chat-body">
        ${stages[state.step] ? `<p class="chat-stage">${esc(stages[state.step])}</p>` : ''}
        <p class="bubble" tabindex="-1">${esc(view.text)}</p>
        ${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}
        <div class="chat-actions">${view.buttons.map(button => `<button class="button ${button.action === 'home' ? 'outline chat-home' : 'chat-choice'}" data-action="${esc(button.action)}" ${pending ? 'disabled' : ''}>${esc(button.label)}</button>`).join('')}</div>
        ${view.contact ? `<form class="chat-contact"><label>Телефон или Telegram<input name="contact" maxlength="64" required autocomplete="off" spellcheck="false" placeholder="+7 900 000-00-00 или @username"></label><button class="button primary" ${pending ? 'disabled' : ''}>Отправить заявку ${icon('send')}</button></form>` : ''}
        ${view.shareUrl ? `<a class="button outline" href="https://t.me/share/url?url=${encodeURIComponent(view.shareUrl)}" target="_blank" rel="noopener">Поделиться в Telegram ${icon('send')}</a>` : ''}
        ${preview && catalog.botName ? `<a class="button outline" href="https://t.me/${esc(catalog.botName)}?start=${esc(state.source)}" target="_blank" rel="noopener">Открыть в Telegram ${icon('arrow-up-right')}</a>` : ''}
        ${history.length && state.step !== 'done' ? `<button class="button text-button" data-back ${pending ? 'disabled' : ''}>${icon('chevron-left')} Назад</button>` : ''}
      </div>
    </div>`;
    paintIcons();
    if (focus) dialog.querySelector('.bubble').focus();
  }

  async function loadSlots() {
    if (!live) { slots = demoSlots(); return; }
    try { slots = await request('slots?program='+encodeURIComponent(state.program)); }
    catch { slots=[];error='Расписание пока недоступно. Можно оставить заявку на подбор.'; }
  }

  dialog.addEventListener('click',async event => {
    if (!embedded && (event.target === dialog || event.target.closest('[data-close]'))) { dialog.close();return; }
    if (pending) return;
    const action = event.target.closest('[data-action]')?.dataset.action;
    const back = event.target.closest('[data-back]');
    if (!action && !back) return;
    error = '';
    if (back) state=history.pop() ?? state;
    else if (action === 'preview-contact') state={...state,step:'done'};
    else if (action.startsWith('preview-parent:')) {
      history.push(state);
      state=newJourney(action.slice(15),catalog);
    } else {
      const next = changeJourney(state,action,resources());
      if (action === 'home') history.length=0;
      else if (next !== state) history.push(state);
      state=next;
    }
    if (state.step === 'slot') {
      pending=true;
      if (live) draw(false);
      await loadSlots();
      pending=false;
    }
    if (!stop.signal.aborted) draw();
  },listeners);

  dialog.addEventListener('submit',async event => {
    event.preventDefault();
    if (pending) return;
    const contact = new FormData(event.target).get('contact');
    const submit = event.submitter;
    pending=true;
    if (submit) submit.disabled=true;
    try {
      const result = await request('trial',{...state,contact});
      state={...state,step:'done',lead:result.id};
      error='';
    } catch (problem) {
      error=problem.message;
      if (problem.status === 409) {
        state={...state,step:'slot',slot:null};
        history.length=0;
        await loadSlots();
      }
    }
    pending=false;
    if (!stop.signal.aborted) {
      draw();
      const field=dialog.querySelector('[name="contact"]');
      if (field && error) { field.value=contact;field.focus(); }
    }
  },listeners);
  if (!embedded) dialog.addEventListener('close',() => stop.abort(),{...listeners,once:true});
  draw(false);
  if (!embedded) {
    dialog.showModal();
    dialog.querySelector('.bubble').focus();
  }
}
