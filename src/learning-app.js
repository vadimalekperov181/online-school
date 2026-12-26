import './fonts.js';
import './style.css';
import './school-design.css';
import { applyTheme,asset,esc,icon,paintIcons,wordmark } from './ui.js';
import { loadCatalog } from './public-catalog.js';
import { openConversation } from './preview.js';

const root = document.querySelector('#school-app');
const query = new URLSearchParams(location.search);
const { live,catalog } = await loadCatalog();
const { brand,programs,accepting,botName } = catalog;
const grades = [8,9,10,11].filter(grade=>programs.some(program=>program.grades.includes(grade)));
let grade = grades.includes(Number(query.get('grade'))) ? Number(query.get('grade')) : null;
applyTheme(brand);
document.title = 'Приложение · ' + brand.name;

root.innerHTML = `<div class="learning-head"><header class="wrap site-header">${wordmark(brand,asset('./'))}<a class="button header-button" href="${asset('./')}">${icon('chevron-left')} На сайт</a></header></div>
  <div class="learning-layout wrap">
    <div class="learning-intro">
      <div class="learning-poster"><h1>Твой первый урок</h1><p>Выбери класс, предмет и удобное время.</p><img src="${asset('tiger-hero.webp')}" alt="" width="900" height="900"></div>
      <section class="practice" aria-labelledby="practice-title">
        <h2 id="practice-title">Разминка по математике</h2><p>Какое число подходит вместо x?</p><p class="equation" aria-label="Три умножить на икс минус два равно пятнадцати">3(x − 2) = 15</p>
        <div class="practice-choices">${[3,5,7].map(value=>`<button class="button" data-answer="${value}" aria-pressed="false">${value}</button>`).join('')}</div>
        <p class="practice-result" role="status"></p>
      </section>
    </div>
    <section class="learning-booking" aria-labelledby="booking-title">
      <h2 id="booking-title">Подбери программу</h2>
      <div class="learning-grades" role="group" aria-label="Класс">${grades.map(value=>`<button class="button" data-grade="${value}" aria-pressed="${value === grade}">${value} класс</button>`).join('')}</div>
      <div id="app-wizard"></div>
      ${botName ? `<a class="button outline open-in-telegram" href="https://t.me/${esc(botName)}?start=app">${icon('send')} Открыть чат в Telegram</a>` : ''}
    </section>
  </div>`;
paintIcons();
const wizard = document.querySelector('#app-wizard');
const drawWizard = () => openConversation(wizard,catalog,{embedded:true,live:live && accepting,grade});
drawWizard();
const telegram = window.Telegram?.WebApp;
if (telegram?.initData) telegram.ready();

root.addEventListener('click',event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.grade) {
    grade=Number(button.dataset.grade);
    query.set('grade',grade);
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
});
