import './fonts.js';
import './style.css';
import './school-design.css';
import { defaultBrand,features,money } from '../shared/catalog.mjs';
import { applyTheme,asset,esc,icon,paintIcons,wordmark } from './ui.js';
import { openConversation } from './preview.js';
import { showOffice } from './office.js';
import { defaultCatalog,loadCatalog } from './public-catalog.js';

const root = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
let catalog = defaultCatalog();
let live = false;
let renderedSeason = '';

const trial = (label = 'Бесплатный пробный урок', variant = 'button-lime') =>
  `<button class="button ${variant}" data-trial>${label} ${icon('arrow-right')}</button>`;

const appLink = (grade) => {
  const query = new URLSearchParams(location.search);
  if (grade) query.set('grade',grade);
  const suffix = query.toString();
  return esc(asset('app.html') + (suffix ? '?'+suffix : ''));
};

function header() {
  return `<a class="skip" href="#main-content">К содержанию</a><header class="site-header wrap">
    ${wordmark(catalog.brand)}
    <nav aria-label="Основное меню"><a href="#programs">Программы</a><a href="#trial">Пробный урок</a><a href="#plans">Тарифы</a></nav>
    <a class="button header-button" href="${appLink()}">${icon('layout-dashboard')} Приложение</a>
  </header>`;
}

function programCard(program,index) {
  return `<article class="program card-tone-${index%3}">
    <div class="program-top"><span class="level">${esc(program.level)}</span><span class="program-icon">${icon(program.icon)}</span></div>
    <h3>${esc(program.title)}</h3><p>${esc(program.description)}</p>
    <div class="subject-list">${program.subjects.map((subject,number) => `<button data-program="${esc(program.id)}" data-subject="${number}">${esc(subject)}</button>`).join('')}</div>
    <button class="button text-button" data-program="${esc(program.id)}">На пробный ${icon('arrow-right')}</button>
  </article>`;
}

function planCard(plan,index) {
  return `<article class="plan plan-tone-${index}">
    <h3>${esc(plan.name)}</h3><p>${esc(plan.description)}</p><p class="price"><strong>${money.format(plan.price)} ₽</strong> <span>/ месяц</span></p>
    <ul>${features.map((feature,number) => `<li class="${plan.features[number] ? '' : 'excluded'}">${icon(plan.features[number] ? 'check' : 'x')}<span>${esc(feature)}</span><span class="sr-only">${plan.features[number] ? ' включено' : ' отсутствует'}</span></li>`).join('')}</ul>
    <button class="button outline" data-plan="${esc(plan.id)}">Попробовать ${icon('arrow-right')}</button>
  </article>`;
}

function landing() {
  const {brand,programs,plans,botName,accepting} = catalog;
  const season = applyTheme(brand);
  renderedSeason = season.key;
  document.title = brand.name + ' — ОГЭ, ЕГЭ и школьные предметы';
  const headline = brand.headline === defaultBrand.headline
    ? 'Сложное станет <span>понятным.</span>' : esc(brand.headline);
  const grades = [8,9,10,11].filter(grade=>programs.some(program=>program.grades.includes(grade)));
  root.innerHTML = `<div class="school-top">${header()}
    <main id="main-content" tabindex="-1">
      <section class="hero wrap" aria-labelledby="hero-title">
        <div class="hero-content">
          <p class="school-level">${icon('target')} ОГЭ, ЕГЭ и школьные предметы</p>
          <h1 id="hero-title">${headline}</h1>
          <p class="hero-copy">${esc(brand.tagline)}</p>
          <div class="hero-actions">${trial()}<button class="button hero-secondary" data-preview>${icon('message-circle')} Попробовать бота</button></div>
        </div>
        <div class="hero-art">
          <div class="hero-disc" aria-hidden="true"></div>
          <span class="hero-mark hero-mark-top" aria-hidden="true">${season.emoji}</span>
          <span class="hero-mark hero-mark-bottom" aria-hidden="true">✷</span>
          <img class="mascots" src="${asset('tiger-hero.webp')}" alt="Тигр Штрих и геккон летят на большом карандаше" width="900" height="900" fetchpriority="high">
          <button type="button" class="mascot-label" data-preview aria-label="Открыть демо-бота ${esc(brand.mascot)}">Зови меня ${esc(brand.mascot)}!</button>
        </div>
      </section>
      ${grades.length ? `<div class="grade-dock wrap"><h2>В каком ты классе?</h2><nav aria-label="Выбрать класс">${grades.map(grade=>`<a href="${appLink(grade)}">${grade} класс ${icon('arrow-up-right')}</a>`).join('')}</nav></div>` : ''}
  <div class="school-content">
    <section class="section wrap" id="programs" aria-labelledby="program-title">
      <div class="section-head"><div><h2 id="program-title">Что будем учить?</h2><p>Выбери класс и предмет. Начнём со сложной темы.</p></div></div>
      ${programs.length ? `<div class="program-grid">${programs.map(programCard).join('')}</div>` : '<p>Школа обновляет список программ.</p>'}
    </section>
    <section class="section wrap" id="trial" aria-labelledby="trial-title">
      <div class="trial-scene">
        <div class="trial-intro"><p class="trial-time">${icon('clock')} 30 минут онлайн</p><h2 id="trial-title">Что будет на пробном?</h2><p>Поработаем над одной темой и покажем, в каком порядке готовиться дальше.</p>${trial('Выбрать предмет','button-ink')}</div>
        <ol class="trial-route">
          <li><span>1</span><div><strong>Вспомним, что уже знаешь</strong><p>Решим короткую задачу вместе.</p></div></li>
          <li><span>2</span><div><strong>Разберём трудный момент</strong><p>Преподаватель объяснит его на примере.</p></div></li>
          <li><span>3</span><div><strong>Соберём план</strong><p>Запишем, с чего начать и что повторить.</p></div></li>
        </ol>
      </div>
    </section>
    <section class="section wrap" id="plans" aria-labelledby="plans-title">
      <div class="section-head"><div><h2 id="plans-title">Поддержка на выбор</h2><p>После пробного выбери удобный формат занятий.</p></div>${!live ? '<p class="price-note">Пример цен для демо</p>' : ''}</div>
      <div class="plan-grid">${plans.map(planCard).join('')}</div>
    </section>
    <section class="section wrap faq" id="questions" aria-labelledby="questions-title">
      <h2 id="questions-title">Частые вопросы</h2>
      <div><details><summary>Как проходит пробный урок? ${icon('chevron-down')}</summary><p>Онлайн, 30 минут. Преподаватель разберёт с учеником тему и предложит план занятий.</p></details>
      <details><summary>Можно выбрать другой предмет? ${icon('chevron-down')}</summary><p>Да. Выбери нужный предмет на сайте, в боте или в приложении.</p></details>
      <details><summary>Как записаться школьнику? ${icon('chevron-down')}</summary><p>Выбери предмет в боте и отправь ссылку родителю. Запись оформляет родитель или совершеннолетний ученик.</p></details></div>
    </section>
  </div></main></div>
  <footer class="school-footer"><div class="wrap footer">${wordmark(brand)}<span>${!live || !accepting ? 'Демонстрационная витрина' : '8–11 классы'}</span><div>
    <a href="${appLink()}">Приложение</a><a href="#office">Кабинет школы</a>
    ${botName ? `<a href="https://t.me/${esc(botName)}?start=website">Telegram ${icon('arrow-up-right')}</a>` : ''}</div></div></footer>`;
  paintIcons();
}

function conversation(options = {}) {
  openConversation(dialog,catalog,{ ...options,live:live && catalog.accepting && !options.preview });
}

async function route() {
  const section = location.hash.slice(1);
  if (section === 'office') {
    applyTheme(catalog.brand);
    await showOffice(root,{ live,catalog,onCatalog:changes => { Object.assign(catalog,changes);applyTheme(catalog.brand); } });
    return;
  }
  if (!root.querySelector('.hero')) landing();
  if (section && section !== 'home') document.getElementById(section)?.scrollIntoView();
  if (section === 'main-content') document.getElementById(section)?.focus({preventScroll:true});
  if (section === 'home') window.scrollTo(0,0);
}

root.addEventListener('click',event => {
  const button = event.target.closest('button');
  if (!button) return;
  if ('preview' in button.dataset) conversation({preview:true});
  if ('trial' in button.dataset) conversation();
  if ('plan' in button.dataset) conversation({plan:button.dataset.plan});
  if ('program' in button.dataset) conversation({program:button.dataset.program,subject:button.dataset.subject});
});

async function init() {
  ({ live,catalog } = await loadCatalog());
  window.addEventListener('hashchange',route);
  await route();
  const refreshTheme = () => {
    const season = applyTheme(catalog.brand);
    if (season.key !== renderedSeason && root.querySelector('.hero')) landing();
  };
  window.setInterval(refreshTheme,60000);
  document.addEventListener('visibilitychange',refreshTheme);
}

init();
