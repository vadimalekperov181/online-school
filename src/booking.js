import { changeJourney,newJourney,renderJourney } from '../shared/journey.mjs';
import { slotDate,sources } from '../shared/catalog.mjs';
import { asset,esc,icon,paintIcons,request } from './ui.js';

const stages = { role:'Кто записывается', grade:'Класс', program:'Программа', subject:'Предмет', slot:'Время', consent:'Согласие', contact:'Контакт' };
const conversations = new WeakMap();
export const receiptStorageKey='online-school.receipt';

export function bookingTable(booking,subject) {
  if (!booking) return '';
  return `<dl class="booking-receipt"><div><dt>Преподаватель</dt><dd>${esc(booking.teacher)}</dd></div><div><dt>Предмет</dt><dd>${esc(subject)}</dd></div><div><dt>Дата и время</dt><dd>${slotDate.format(booking.at)} мск</dd></div><div><dt>Длительность</dt><dd>${booking.minutes} минут</dd></div></dl>`;
}

export function openBooking(dialog,catalog,{live,plan,program,subject,grade,handoff,embedded = false,onProgress}) {
  const requestedSource=new URLSearchParams(location.search).get('from');
  const campaign = Object.hasOwn(sources,requestedSource) ? requestedSource : embedded ? 'app' : 'website';
  const hint = catalog.programs.find(item => item.id === program);
  const hintGrade = [8,9,10,11].includes(Number(grade)) ? Number(grade) : undefined;
  const initial=newJourney(handoff || campaign,catalog);
  let state = {...initial,step:initial.step==='handoff'?'handoff':'role',hintProgram:hint?.id,hintSubject:hint?.subjects[Number(subject)],hintGrade,plan};
  let slots = [];
  let error = '';
  let pending = false;
  const resources = () => ({catalog,slots,botName:catalog.botName,accepting:live,requestId:crypto.randomUUID()});
  const history = [];
  if (!embedded && dialog.open) return;
  conversations.get(dialog)?.abort();
  const stop = new AbortController();
  conversations.set(dialog,stop);
  const listeners = {signal:stop.signal};

  function draw(focus = true) {
    const view = renderJourney(state,resources());
    const showTelegram=!live && !!catalog.botName && state.step!=='share';
    const telegramSlot=showTelegram && ['handoff','slot'].includes(state.step);
    const selectedGrade=state.grade ?? state.hintGrade;
    const selectedProgram=catalog.programs.find(item=>item.id===(state.program ?? state.hintProgram));
    const selectedIndex=selectedProgram?.subjects.indexOf(state.subject ?? state.hintSubject) ?? -1;
    const payload=selectedGrade ? `b${selectedGrade}_${selectedIndex>=0?selectedProgram.id:''}_${selectedIndex>=0?selectedIndex:''}_${campaign}` : campaign;
    const bookingUrl=`https://t.me/${catalog.botName}?start=${encodeURIComponent(state.step==='handoff'?handoff:payload)}`;
    const insideTelegram=typeof window.Telegram?.WebApp?.initData==='string' && Boolean(window.Telegram.WebApp.initData);
    const question=pending && state.step==='slot' ? 'Проверяем свободное время…' : telegramSlot ?
      'Класс и предмет сохранены. Продолжите в Telegram, чтобы выбрать время и оставить контакт.' : view.text;
    dialog.innerHTML = `<div class="chat">
      ${embedded ? '' : `<header class="chat-header"><span class="chat-avatar"><img src="${asset('tiger-mark.webp')}" width="46" height="46" alt=""></span><div><h2 id="dialog-title">Пробный урок</h2><p>Запись в школу</p></div><button class="icon-button" data-close aria-label="Закрыть">${icon('x')}</button></header>`}
      <div class="chat-body">
        ${stages[state.step] && !embedded ? `<p class="chat-stage">${esc(stages[state.step])}</p>` : ''}
        <p class="bubble" tabindex="-1">${esc(question)}</p>
        ${bookingTable(state.booking,state.subject)}
        ${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}
        <div class="chat-actions">${(telegramSlot?[]:view.buttons).filter(button=>!embedded || button.action!=='home' || !['role','grade','program','subject'].includes(state.step)).map(button => `<button class="button ${button.action === 'home' ? 'outline chat-home' : 'chat-choice'}" data-action="${esc(button.action)}" ${pending ? 'disabled' : ''}>${esc(button.label)}</button>`).join('')}</div>
        ${view.contact ? `<form class="chat-contact"><label>Телефон или Telegram<input name="contact" maxlength="64" required autocomplete="off" spellcheck="false" placeholder="+7 900 000-00-00 или @username"></label><button class="button primary" ${pending ? 'disabled' : ''}>Отправить заявку ${icon('send')}</button></form>` : ''}
        ${view.shareUrl ? `<a class="button outline" href="https://t.me/share/url?url=${encodeURIComponent(view.shareUrl)}" target="_blank" rel="noopener">Поделиться в Telegram ${icon('send')}</a>` : ''}
        ${state.step==='consent' && catalog.privacyUrl ? `<a class="button text-button" href="${esc(catalog.privacyUrl)}" target="_blank" rel="noopener noreferrer">Как используется контакт ${icon('arrow-up-right')}</a>` : ''}
        ${showTelegram ? `<a class="button ${telegramSlot?'primary':'outline'}" ${insideTelegram?'data-telegram':''} href="${esc(bookingUrl)}">${telegramSlot?'Выбрать время в Telegram':'Продолжить в Telegram'} ${icon('arrow-up-right')}</a>` : ''}
        ${history.length && state.step !== 'done' ? `<button class="button text-button" data-back ${pending ? 'disabled' : ''}>${icon('chevron-left')} Назад</button>` : ''}
      </div>
    </div>`;
    paintIcons();
    onProgress?.(state.step);
    if (focus) dialog.querySelector('.bubble').focus();
  }

  async function loadSlots() {
    if (!live) return;
    try { slots = await request('slots?program='+encodeURIComponent(state.program),undefined,undefined,catalog.backend); }
    catch { slots=[];error='Расписание пока недоступно. Можно оставить заявку на подбор.'; }
  }

  dialog.addEventListener('click',async event => {
    if (!embedded && (event.target === dialog || event.target.closest('[data-close]'))) { dialog.close();return; }
    if (pending) return;
    const telegram=event.target.closest('[data-telegram]');
    if (telegram && window.Telegram?.WebApp?.openTelegramLink) {
      event.preventDefault();
      window.Telegram.WebApp.openTelegramLink(telegram.href);
      return;
    }
    const action = event.target.closest('[data-action]')?.dataset.action;
    const back = event.target.closest('[data-back]');
    if (!action && !back) return;
    error = '';
    if (back) state=history.pop() ?? state;
    else {
      const next = embedded && action==='home' ? { ...initial,step:'role',hintGrade,plan } : changeJourney(state,action,resources());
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
      const result = await request('trial',{...state,contact},undefined,catalog.backend);
      try { localStorage.setItem(receiptStorageKey,state.requestKey); } catch { /* The current receipt remains visible. */ }
      state={...state,step:'done',lead:result.id,booking:result.booking};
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
