import { esc,icon,option,paintIcons,wordmark } from './ui.js';
import { defaultBrand } from '../shared/catalog.mjs';

const storage = 'online-school.sales.v1';
const steps = {queued:'К первому контакту',sent:'Кружок отправлен',reply:'Есть ответ',hot:'Горячий',meeting:'Демо назначено',won:'Купили',closed:'Закрыт'};
const day = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'});
const leadMessage = 'У вас остались семьи, которые в декабре сказали «подумаем»? Покажу, как вернуть их к пробному уроку в январе. В Telegram родитель выбирает класс, предмет и время, а команда школы видит, кто записался и кто дошёл до оплаты. Скинуть короткое демо?';
const caption = 'Вот демо «Онлайн-школы». Нажмите «Попробовать бота» и пройдите как родитель. Если подойдёт, покажу, как настроим его под ваш январский набор.';

export function showSales(root) {
  let records = [];
  let filter = 'all';
  let note = '';
  try { records=JSON.parse(localStorage.getItem(storage) || '[]'); if (!Array.isArray(records)) records=[]; }
  catch { records=[];note='Список в этом браузере не удалось прочитать.'; }
  function persist(next) {
    try { localStorage.setItem(storage,JSON.stringify(next));records=next;note='Изменения сохранены.'; }
    catch { note='Не удалось сохранить список. Проверьте доступ к хранилищу браузера.'; }
    render();
  }
  function render() {
    const today=day.format(new Date());
    const sent=records.filter(item=>item.sent===today).length;
    const hot=records.filter(item=>['hot','meeting','won'].includes(item.status)).length;
    const todayFollow=records.filter(item=>item.next && item.next <= today && !['won','closed'].includes(item.status));
    const shown=filter==='due' ? todayFollow : records.filter(item=>filter==='all'||item.status===filter);
    root.innerHTML=`<header class="site-header wrap office-header">${wordmark(defaultBrand)}<a class="button header-button" href="./#home">${icon('chevron-left')} На витрину</a></header>
    <main class="wrap sales">
      <div class="office-title"><div><h1>Продажи школам</h1><p>Ручная работа с контактами и запись на демо</p></div><button class="button outline" data-export>${icon('clipboard')} Выгрузить список</button></div>
      <div class="stats"><article><span>${icon('send')} Отправлено сегодня</span><strong>${sent} / 50</strong><progress value="${Math.min(sent,50)}" max="50" aria-label="Дневная цель"></progress></article>
      <article><span>${icon('target')} Горячих по кампании</span><strong>${hot} / 10–15</strong></article><article><span>${icon('calendar-days')} Пора связаться</span><strong>${todayFollow.length}</strong></article></div>
      <details class="panel sales-copy"><summary>Текст для кружка и подпись</summary><p>${leadMessage}</p><p>${caption}</p><div><button class="button outline" data-copy="message">Копировать текст</button><button class="button outline" data-copy="caption">Копировать подпись</button></div></details>
      <p class="notice" role="status">${esc(note || 'Список хранится в этом браузере.')}</p>
      <form class="panel edit-form" data-add><h2>Добавить школу</h2>
      <label>Школа<input name="name" maxlength="100" required></label><label>Контакт или ссылка<input name="contact" maxlength="160" required></label><label class="wide">Почему подходит<input name="context" maxlength="240" placeholder="Например, объявили январский набор ОГЭ"></label><button class="button primary">${icon('plus')} Добавить</button></form>
      <div class="office-title"><h2>Контакты</h2><label>Фильтр<select data-sales-filter>${option('all','Все',filter)}${option('due','Пора связаться',filter)}${Object.entries(steps).map(([key,label])=>option(key,label,filter)).join('')}</select></label></div>
      <div class="records">${shown.length ? shown.map(item=>`<form class="record sales-record" data-edit="${esc(item.id)}">
      <div class="record-main"><h3>${esc(item.name)}</h3><p>${esc(item.contact)}</p><p>${esc(item.context)}</p>${item.sent ? `<small>Отправлено ${esc(item.sent)}</small>` : ''}</div>
      <label>Статус<select name="status">${Object.entries(steps).map(([key,label])=>option(key,label,item.status)).join('')}</select></label>
      <label>Следующий контакт<input type="date" name="next" value="${esc(item.next)}"></label><button class="button outline">Сохранить</button></form>`).join(''):'<p class="empty">В этом списке пока нет школ.</p>'}</div>
    </main>`;
    paintIcons();
    root.querySelector('[data-sales-filter]').onchange=event=>{filter=event.target.value;render();root.querySelector('[data-sales-filter]').focus();};
    root.querySelector('[data-add]').onsubmit=event=>{
      event.preventDefault();
      const {name,contact,context}=Object.fromEntries(new FormData(event.target));
      if (!name.trim() || !contact.trim()) return;
      if (records.some(item=>item.contact.trim().toLowerCase()===contact.trim().toLowerCase())) {
        note='Такой контакт уже в списке.';root.querySelector('[role="status"]').textContent=note;return;
      }
      persist([{id:crypto.randomUUID(),name:name.trim(),contact:contact.trim(),context:context.trim(),status:'queued',next:'',sent:''},...records]);
    };
    for (const form of root.querySelectorAll('[data-edit]')) form.onsubmit=event=>{
      event.preventDefault();
      const {status,next}=Object.fromEntries(new FormData(form));
      persist(records.map(item=>item.id===form.dataset.edit ? {...item,status,next,sent:item.sent|| (status==='sent' ? today : '')}:item));
    };
    for (const control of root.querySelectorAll('[data-copy]')) control.onclick=async()=>{
      try { await navigator.clipboard.writeText(control.dataset.copy==='message'?leadMessage:caption);note='Текст скопирован.'; }
      catch { note='Выделите нужный текст и скопируйте вручную.'; }
      root.querySelector('[role="status"]').textContent=note;
    };
    root.querySelector('[data-export]').onclick=()=>{
      const file=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}));
      const link=document.createElement('a');link.href=file;link.download='school-sales-'+today+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(file),1000);
    };
  }
  render();
}
