import './fonts.js';
import './style.css';
import './school-design.css';
import './mini-design.css';
import { applyTheme,asset,esc,icon,paintIcons,request,wordmark } from './ui.js';
import { loadCatalog } from './public-catalog.js';
import { bookingTable,openBooking,receiptStorageKey } from './booking.js';
import { statuses } from '../shared/catalog.mjs';

const root = document.querySelector('#school-app');
const query = new URLSearchParams(location.search);
const { live,catalog } = await loadCatalog();
const { brand,programs,accepting,botName } = catalog;
const grades = [8,9,10,11].filter(grade=>programs.some(program=>program.grades.includes(grade)));
let grade = grades.includes(Number(query.get('grade'))) ? Number(query.get('grade')) : null;
const stops=[['Класс','graduation-cap'],['Предмет','book-open'],['Время','clock'],['Запись','clipboard-check']];
const stepIndex={home:0,role:0,grade:0,program:1,subject:1,share:1,handoff:2,slot:2,consent:3,contact:3,done:4};
applyTheme(brand);
document.title = 'Приложение · ' + brand.name;

root.innerHTML = `<div class="learning-head"><header class="wrap site-header">${wordmark(brand,asset('./'))}<div class="mini-top-actions"><button class="button header-button" data-my-booking>${icon('calendar-days')} Моя запись</button><a class="button header-button mini-home" href="${asset('./')}">${icon('chevron-left')} На сайт</a></div></header></div>
  <div class="learning-layout mini-layout wrap">
    <div class="learning-intro">
      <div class="mini-hero"><div class="mini-hero-copy"><p class="mini-trial-chip">${icon('clock')} 30 минут · бесплатно</p><h1>Первый урок<span>по твоим правилам.</span></h1><p>Выбери предмет, который хочется наконец понять.</p></div>
        <div class="mini-art"><span aria-hidden="true">✷</span><img src="${asset('tiger-hero.webp')}" alt="" width="900" height="900" fetchpriority="high"></div></div>
      <section class="practice" aria-labelledby="practice-title">
        <h2 id="practice-title">Разминка по математике</h2><p>Какое число подходит вместо x?</p><p class="equation" aria-label="Три умножить на икс минус два равно пятнадцати">3(x − 2) = 15</p>
        <div class="practice-choices">${[3,5,7].map(value=>`<button class="button" data-answer="${value}" aria-pressed="false">${value}</button>`).join('')}</div>
        <p class="practice-result" role="status"></p>
      </section>
    </div>
    <section class="learning-booking mini-journey" aria-labelledby="booking-title">
      <h2 id="booking-title">Маршрут к пробному</h2>
      <div class="mini-map">
        <div class="mini-track" aria-hidden="true"></div>
        <ol aria-label="Этапы записи">${stops.map(([label,glyph])=>`<li data-route-stop><span class="mini-node">${icon(glyph)}</span><span>${label}</span></li>`).join('')}</ol>
      </div>
      <div class="learning-grades" role="group" aria-label="Класс">${grades.map(value=>`<button class="button" data-grade="${value}" aria-pressed="${value === grade}"><strong>${value}</strong><span>класс</span></button>`).join('')}</div>
      <div id="app-wizard"></div>
      ${botName ? `<a class="button outline open-in-telegram" href="https://t.me/${esc(botName)}?start=app">${icon('send')} Продолжить в Telegram</a>` : ''}
    </section>
  </div>
  <dialog class="mini-receipt" aria-labelledby="receipt-title"><div class="chat"><header class="chat-header"><div><h2 id="receipt-title">Моя запись</h2></div><button class="icon-button" data-close-receipt aria-label="Закрыть">${icon('x')}</button></header><div class="chat-body my-booking" role="status"></div></div></dialog>`;
paintIcons();
const wizard = document.querySelector('#app-wizard');
const map = root.querySelector('.mini-map');
const nodes = [...map.querySelectorAll('[data-route-stop]')];
const receipt = root.querySelector('.mini-receipt');

function showProgress(stage) {
  const index=stepIndex[stage] ?? 0;
  map.style.setProperty('--mini-progress',String(Math.min(index,3)/3));
  nodes.forEach((node,position)=>{
    node.dataset.state=position < index ? 'done' : position===index ? 'active' : '';
    if (position===index) node.setAttribute('aria-current','step');
    else node.removeAttribute('aria-current');
  });
}

function drawWizard() {
  openBooking(wizard,catalog,{embedded:true,live:Boolean((live || catalog.backend) && accepting),grade,program:query.get('program'),subject:query.has('subject') ? query.get('subject') : undefined,plan:query.get('plan'),handoff:query.get('parent'),onProgress:showProgress});
}
drawWizard();
const telegram = window.Telegram?.WebApp;
if (telegram?.initData) telegram.ready();

root.addEventListener('click',async event => {
  const button = event.target.closest('button');
  if (event.target===receipt || button?.hasAttribute('data-close-receipt')) {receipt.close();return;}
  if (!button) return;
  if (button.dataset.grade) {
    grade=Number(button.dataset.grade);
    query.set('grade',grade);
    query.delete('program');
    query.delete('subject');
    query.delete('parent');
    history.replaceState(null,'','?'+query.toString());
    for (const control of root.querySelectorAll('[data-grade]')) control.setAttribute('aria-pressed',String(control === button));
    drawWizard();
  }
  if (button.dataset.answer) {
    const correct=button.dataset.answer === '7';
    for (const control of root.querySelectorAll('[data-answer]')) control.setAttribute('aria-pressed',String(control === button));
    const result=root.querySelector('.practice-result');
    result.textContent=correct ? 'Да! Делим 15 на 3 и прибавляем 2. Получается 7.' : 'Попробуй ещё. Для начала раздели обе части на 3.';
    result.dataset.correct=String(correct);
  }
  if ('myBooking' in button.dataset) {
    const card=root.querySelector('.my-booking');
    button.disabled=true;
    card.textContent='Проверяем запись…';
    receipt.showModal();
    try {
      const key=localStorage.getItem(receiptStorageKey);
      if (!key) {card.textContent='На этом устройстве пока нет записей. Если записывались в боте, проверьте /my.';return;}
      const result=await request('booking/status',{key},undefined,catalog.backend);
      card.innerHTML=`<p><strong>№${esc(result.id)} · ${esc(statuses[result.status])}</strong></p>${bookingTable(result.booking,result.subject)}`;
    } catch (problem) {card.textContent=problem.message;}
    finally {button.disabled=false;}
  }
});
