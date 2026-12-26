import '@fontsource-variable/manrope';
import '@fontsource-variable/unbounded';
import './style.css';
import { defaultBrand,features,money,plans,programs } from '../shared/catalog.mjs';
import { applyTheme,asset,esc,icon,paintIcons,request,wordmark } from './ui.js';
import { openConversation } from './preview.js';
import { showOffice } from './office.js';

const root = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
let catalog = { brand:defaultBrand,plans,programs,accepting:false,botName:'' };
let live = false;
let renderedSeason = '';
const themeIcons = {holiday:'sparkles',winter:'snowflake',spring:'leaf',summer:'sun',autumn:'leaf'};
const trial = (text = 'Записаться на пробный', className = 'primary') => `<button class="button ${className}" data-trial>${text} ${icon('arrow-right')}</button>`;

function header() {
  return `<a class="skip" href="#main-content">К содержанию</a><header class="site-header wrap">
    ${wordmark(catalog.brand)}
    <nav aria-label="Основное меню"><a href="#programs">Программы</a><a href="#plans">Тарифы</a><a href="#questions">Вопросы</a></nav>
    <a class="button header-button" href="#office">${icon('layout-dashboard')} Кабинет школы</a>
  </header>`;
}

function landing() {
  const {brand,programs,plans,botName,accepting} = catalog;
  const season = applyTheme(brand);
  renderedSeason = season.key;
  document.title = brand.name + ' — подготовка к ОГЭ и ЕГЭ';
  const defaultHeadline = brand.headline === defaultBrand.headline;
  root.innerHTML = `${header()}<main id="main-content" class="wrap" tabindex="-1">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-content">
        <p class="season-label" data-season-label>${icon(themeIcons[season.key])} ${esc(season.title)}</p>
        <h1 id="hero-title">${defaultHeadline ? 'К экзаменам<br>с понятным <span>планом</span>' : esc(brand.headline)}</h1>
        <p class="hero-copy">${esc(brand.tagline)}</p>
        <div class="hero-actions">${trial()}<button class="button hero-secondary" data-preview>${icon('message-circle')} Попробовать бота</button></div>
        <p class="hero-note">${icon('clock')} 30 минут <span aria-hidden="true">·</span> Онлайн <span aria-hidden="true">·</span> Бесплатно</p>
      </div>
      <div class="hero-art">
        <span class="hero-orbit" aria-hidden="true"></span><span class="hero-dot-grid" aria-hidden="true"></span>
        <span class="hero-spark hero-spark-top" aria-hidden="true">${season.emoji}</span><span class="hero-spark hero-spark-bottom" aria-hidden="true">✷</span>
        <img class="mascots" src="${asset('mascots.webp')}" alt="Аксолотль с тетрадью и капибара с карандашом" width="960" height="960" fetchpriority="high">
        <button type="button" class="mascot-label" data-preview aria-label="Открыть демо-бота ${esc(brand.mascot)}">Привет, я ${esc(brand.mascot)}!</button>
      </div>
    </section>
    <section class="section" id="programs" aria-labelledby="program-title">
      <div class="section-head">
        <div><h2 id="program-title">Что будем учить?</h2><p>Выберите класс и предмет. Начнём с темы, которая сейчас даётся сложнее всего.</p></div>
      </div>
      ${programs.length ? `<div class="program-grid">${programs.map((program,index) => `<article class="program card-tone-${index%3}">
        <div class="program-top"><span class="level">${esc(program.level)}</span><span class="program-icon">${icon(program.icon)}</span></div>
        <h3>${esc(program.title)}</h3><p>${esc(program.description)}</p>
        <div class="subject-list">${program.subjects.map((subject,number) => `<button data-program="${esc(program.id)}" data-subject="${number}">${esc(subject)}</button>`).join('')}</div>
        <button class="button text-button" data-program="${esc(program.id)}">На пробный ${icon('arrow-right')}</button>
      </article>`).join('')}</div>` : '<p>Школа обновляет список программ.</p>'}
    </section>
    <section class="trial-band" aria-labelledby="trial-title">
      <div class="trial-band-icon">${icon('clipboard-check')}</div><div><h2 id="trial-title">Что получите после пробного?</h2><p>Разбор одной темы, обратную связь по уровню и список шагов на ближайшие недели.</p></div>${trial('Выбрать предмет','light')}
    </section>
    <section class="section" id="plans" aria-labelledby="plans-title">
      <div class="section-head"><div><h2 id="plans-title">Поддержка на выбор</h2><p>Начните с пробного и решите, сколько сопровождения нужно.</p></div>${!live ? '<p class="price-note">Пример цен для демо</p>' : ''}</div>
      <div class="plan-grid">${plans.map((plan,index) => `<article class="plan ${index === 1 ? 'plan-highlight' : ''}">
        <h3>${esc(plan.name)}</h3><p>${esc(plan.description)}</p><p class="price"><strong>${money.format(plan.price)} ₽</strong> <span>/ месяц</span></p>
        <ul>${features.map((feature,number) => `<li class="${plan.features[number] ? '' : 'excluded'}">${icon(plan.features[number] ? 'check' : 'x')}<span>${esc(feature)}</span><span class="sr-only">${plan.features[number] ? ' включено' : ' отсутствует'}</span></li>`).join('')}</ul>
        <button class="button ${index === 1 ? 'primary' : 'outline'}" data-plan="${esc(plan.id)}">Попробовать ${icon('arrow-right')}</button>
      </article>`).join('')}</div>
    </section>
    <section class="section faq" id="questions" aria-labelledby="questions-title">
      <h2 id="questions-title">Частые вопросы</h2>
      <div><details><summary>Как проходит пробный урок? ${icon('chevron-down')}</summary><p>За 30 минут преподаватель разберёт с учеником одну тему, посмотрит, что уже получается, и предложит план занятий.</p></details>
      <details><summary>Можно выбрать другой предмет? ${icon('chevron-down')}</summary><p>Да. Выберите нужный предмет в карточке класса или вернитесь к списку программ в боте.</p></details>
      <details><summary>Можно записаться школьнику? ${icon('chevron-down')}</summary><p>Школьник может пройти подбор в боте и отправить ссылку родителю. Запись оформляет родитель или совершеннолетний ученик.</p></details></div>
    </section>
  </main><footer class="wrap footer">${wordmark(brand)}<span>${!live || !accepting ? 'Демонстрационная витрина' : 'Подготовка к экзаменам'}</span><div>${botName ? `<a href="https://t.me/${esc(botName)}?start=website">Telegram ${icon('arrow-up-right')}</a>` : ''}<a href="#office">Кабинет школы</a></div></footer>`;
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
  try {
    const config = await fetch(asset('runtime.json'),{cache:'no-store'}).then(response => response.json());
    live = config.mode === 'live';
    if (live) catalog = await request('public');
  } catch {
    catalog.accepting = false;
  }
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
