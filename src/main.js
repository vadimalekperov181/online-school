import './fonts.js';
import './style.css';
import './school-design.css';
import './season-design.css';
import { currentPromotions,defaultBrand,features,money,planPrice,seasonScenes,yearUnit } from '../shared/catalog.mjs';
import { applyTheme,asset,esc,icon,paintIcons,wordmark } from './ui.js';
import { openBooking } from './booking.js';
import { openAssistant } from './assistant-chat.js';
import { defaultCatalog,loadCatalog } from './public-catalog.js';

const root = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const helper = document.querySelector('#helper');
let catalog = defaultCatalog();
let live = false;
let renderedSeason = '';

const trial = (label = 'Бесплатный пробный урок', variant = 'button-lime') =>
  `<button class="button ${variant}" data-trial>${label} ${icon('arrow-right')}</button>`;

const productLink = page => catalog.backend ? new URL('/'+page,catalog.backend).href : asset(page);
function appLink(settings={}) {
  const query = new URLSearchParams(location.search);
  for (const [key,value] of Object.entries(settings)) if (value !== undefined) query.set(key,value);
  const suffix = query.toString();
  return asset('app.html') + (suffix ? '?'+suffix : '');
}

function telegramLink(label,variant='outline') {
  return catalog.botName ? `<a class="button ${variant}" href="https://t.me/${esc(catalog.botName)}?start=website">${icon('send')} ${label}</a>` : '';
}

function header() {
  return `<a class="skip" href="#main-content">К содержанию</a><header class="site-header wrap">
    ${wordmark(catalog.brand)}
    <nav aria-label="Основное меню"><a href="#programs">Программы</a><a href="#results">Результаты</a><a href="#teachers">Преподаватели</a><a href="#plans">Тарифы</a></nav>
    <a class="button header-button" href="${esc(appLink())}">${icon('layout-dashboard')} Приложение</a>
  </header>`;
}

function programCard(program,index) {
  return `<article class="program card-tone-${index%3}" data-grades="${esc(program.grades.join(' '))}">
    <div class="program-top"><span class="level">${esc(program.level)}</span><span class="program-icon">${icon(program.icon)}</span></div>
    <h3>${esc(program.title)}</h3><p>${esc(program.description)}</p>
    <div class="subject-list">${program.subjects.map((subject,number) => `<button data-program="${esc(program.id)}" data-subject="${number}">${esc(subject)}</button>`).join('')}</div>
    <button class="button text-button" data-program="${esc(program.id)}">На пробный ${icon('arrow-right')}</button>
  </article>`;
}

function planCard(plan,index) {
  const price=planPrice(plan,currentPromotions(catalog.promotions));
  return `<article class="plan plan-tone-${index}">
    <h3>${esc(plan.name)}</h3><p>${esc(plan.description)}</p><p class="price"><strong>${money.format(price)} ₽</strong> <span>/ месяц</span>${price<plan.price ? ` <del>${money.format(plan.price)} ₽</del>` : ''}</p>
    <ul>${features.map((feature,number) => `<li class="${plan.features[number] ? '' : 'excluded'}">${icon(plan.features[number] ? 'check' : 'x')}<span>${esc(feature)}</span><span class="sr-only">${plan.features[number] ? ' включено' : ' отсутствует'}</span></li>`).join('')}</ul>
    <button class="button outline" data-plan="${esc(plan.id)}">Попробовать ${icon('arrow-right')}</button>
  </article>`;
}

function landing() {
  const {brand,programs,plans,teachers=[]} = catalog;
  const promotions=currentPromotions(catalog.promotions);
  const season = applyTheme(brand);
  const scene=seasonScenes[season.key];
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
          <p class="hero-copy">${esc(brand.tagline.includes('которая стопорит')?defaultBrand.tagline:brand.tagline)}</p>
          <div class="hero-actions">${trial()}${telegramLink('Бот в Telegram','hero-secondary')}</div>
        </div>
        <div class="hero-art">
          <div class="hero-disc" aria-hidden="true"></div>
          <span class="hero-mark hero-mark-top" aria-hidden="true">${season.emoji}</span>
          <span class="hero-mark hero-mark-bottom" aria-hidden="true">✷</span>
          <img class="mascots" src="${asset('tiger-hero.webp')}" alt="Тигр Штрих и геккон летят на большом карандаше" width="900" height="900" fetchpriority="high">
          <button type="button" class="mascot-label" data-helper>Задать вопрос</button>
        </div>
      </section>
      ${grades.length ? `<div class="grade-dock wrap"><h2>Выберите класс</h2><nav aria-label="Выбрать класс">${grades.map(grade=>`<a href="${esc(appLink({grade}))}">${grade} класс ${icon('arrow-up-right')}</a>`).join('')}</nav></div>` : ''}
  <div class="school-content">
    <section class="section wrap" id="promotions" aria-labelledby="promo-title">
      <div class="season-feature"><div><h2 id="promo-title">${scene.title}</h2><p>${scene.description}</p>${trial('Записаться бесплатно','button-lime')}</div><span class="season-ornament" aria-hidden="true">${season.emoji}</span></div>
      ${promotions.length ? `<div class="school-promo-grid">${promotions.map(item=>`<article class="school-promo"><h3>${esc(item.title)}</h3><p>${esc(item.description)}</p>${item.end ? `<p><time datetime="${esc(item.end)}">До ${new Intl.DateTimeFormat('ru-RU',{dateStyle:'long',timeZone:'UTC'}).format(new Date(item.end))} включительно</time></p>` : ''}${item.plan ? '<a href="#plans" class="button button-ink">Посмотреть тарифы</a>' : ''}</article>`).join('')}</div>` : ''}
    </section>
    <section class="section wrap" id="programs" aria-labelledby="program-title">
      <div class="section-head"><div><h2 id="program-title">Программы по классам</h2><p>Выберите класс и предмет. На пробном начнём с одной сложной темы.</p></div></div>
      ${programs.length ? `<div class="program-filters" role="group" aria-label="Фильтр программ">${[['','Все классы'],...grades.map(grade=>[grade,grade+' класс'])].map(([value,label])=>`<button type="button" class="button outline" data-grade-filter="${value}" aria-pressed="${value===''}">${label}</button>`).join('')}</div>
      <p class="sr-only" data-filter-result role="status"></p><div class="program-grid">${programs.map(programCard).join('')}</div>` : '<p>Школа обновляет список программ.</p>'}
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
    <section class="section wrap" id="results" aria-labelledby="results-title">
      <div class="progress-feature"><div class="section-head"><div><h2 id="results-title">Как увидеть прогресс</h2><p>Сравниваем, какие задачи ученик решал до занятий и какие может решить самостоятельно после практики.</p></div></div>
      <div class="outcome-grid">
        <article><span aria-hidden="true">${icon('target')}</span><h3>Точка старта</h3><p>На пробном преподаватель показывает, на каких заданиях возникают ошибки и что стоит повторить первым.</p></article>
        <article><span aria-hidden="true">${icon('book-open')}</span><h3>Уверенность в теме</h3><p>После разбора ученик пробует похожую задачу сам. По ответу видно, что уже понятно и что нужно закрепить.</p></article>
        <article><span aria-hidden="true">${icon('clipboard-check')}</span><h3>Готовность к экзамену</h3><p>Во время подготовки сравниваем пробные варианты и отмечаем, какие типы заданий даются лучше.</p></article>
      </div></div>
    </section>
    <section class="section wrap" id="teachers" aria-labelledby="teachers-title">
      <div class="section-head"><div><h2 id="teachers-title">Кто будет вести занятия</h2><p>На пробном можно познакомиться с преподавателем, спросить о его опыте и понять, подходит ли ученику темп.</p></div></div>
      <div class="teacher-grid">
        ${teachers.map(person=>`<article class="teacher-card"><span aria-hidden="true">${icon('graduation-cap')}</span><div><h3>${esc(person.name)}</h3><p>${esc(person.subjects)}${person.experienceYears==null?'':` · Опыт ${person.experienceYears} ${yearUnit(person.experienceYears)}`}</p>${person.bio?`<p>${esc(person.bio)}</p>`:''}</div></article>`).join('') || `<article class="teacher-card"><span aria-hidden="true">${icon('calendar-days')}</span><div><h3>Имя преподавателя видно при записи</h3><p>Если удобного времени нет, школа предложит другой вариант.</p></div>${trial('Посмотреть запись','button-ink')}</article>`}
      </div>
    </section>
    <section class="section wrap" id="plans" aria-labelledby="plans-title">
      <div class="section-head"><div><h2 id="plans-title">Тарифы и форматы занятий</h2><p>Сравните, сколько поддержки получает ученик в каждом формате.</p></div></div>
      <div class="plan-grid">${plans.map(planCard).join('')}</div>
    </section>
    <section class="section wrap" id="learning" aria-labelledby="learning-title">
      <div class="learning-band">
        <div><p class="trial-time">${icon('flask-conical')} Разминка</p><h2 id="learning-title">Попробуй одну задачу</h2><p>Проверь, как Штрих подсказывает следующий шаг. Потом выбери предмет и время первого урока.</p><a class="button button-ink" href="${esc(appLink())}">Подобрать программу ${icon('arrow-right')}</a></div>
        <div class="practice"><p>Если 4x + 2 = 18, то чему равен x?</p><div class="practice-choices" role="group" aria-label="Ответы">${[3,4,5].map(value=>`<button class="button" data-practice="${value}" aria-pressed="false">${value}</button>`).join('')}</div><p class="practice-result" role="status"></p></div>
      </div>
    </section>
    <section class="section wrap" aria-labelledby="help-title"><div class="help-band">
      <img src="${asset('tiger-mark.webp')}" alt="" width="90" height="90" loading="lazy">
      <div><h2 id="help-title">Остались вопросы?</h2><p>${esc(brand.mascot)} подскажет про ОГЭ, ЕГЭ, цены и пробный урок.</p></div>
      <div class="help-actions"><button class="button button-lime" data-helper>${icon('message-circle')} Спросить помощника</button>${telegramLink('Открыть Telegram')}</div>
    </div></section>
    <section class="section wrap faq" id="questions" aria-labelledby="questions-title">
      <h2 id="questions-title">Частые вопросы</h2>
      <div><details><summary>Как проходит пробный урок? ${icon('chevron-down')}</summary><p>Онлайн, 30 минут. Преподаватель разберёт с учеником тему и предложит план занятий.</p></details>
      <details><summary>Можно выбрать другой предмет? ${icon('chevron-down')}</summary><p>Да. Выберите нужный предмет на сайте, в боте или в приложении.</p></details>
      <details><summary>Подойдёт ли курс, если есть пробелы? ${icon('chevron-down')}</summary><p>На пробном преподаватель поможет определить, какие темы мешают двигаться дальше. С них можно начать подготовку.</p></details>
      <details><summary>Можно ли сначала узнать стоимость? ${icon('chevron-down')}</summary><p>Стоимость за месяц указана в тарифах. Пробный урок бесплатный.</p></details>
      <details><summary>Как записаться школьнику? ${icon('chevron-down')}</summary><p>Выбери предмет в боте и отправь ссылку родителю. Запись оформляет родитель или совершеннолетний ученик.</p></details>
      <details><summary>Где посмотреть время и имя преподавателя? ${icon('chevron-down')}</summary><p>После выбора свободного окна время и имя преподавателя появятся в подтверждении заявки.</p></details>
      <details><summary>Если свободных окон нет? ${icon('chevron-down')}</summary><p>Можно оставить заявку на подбор. Администратор свяжется с вами и предложит время.</p></details></div>
    </section>
  </div></main></div>
  <footer class="school-footer"><div class="wrap footer">${wordmark(brand)}<span>8–11 классы</span><div>
    <a href="${esc(appLink())}">Приложение</a>
    <a href="${esc(productLink('privacy.html'))}">Как используются контакты</a>
    ${catalog.botName ? `<a href="https://t.me/${esc(catalog.botName)}?start=website">Telegram ${icon('arrow-up-right')}</a>` : ''}</div></div></footer>`;
  paintIcons();
}

function conversation(options = {}) {
  openBooking(dialog,catalog,{...options,live:Boolean((live || catalog.backend) && catalog.accepting)});
}

async function route() {
  const section = location.hash.slice(1);
  if (!root.querySelector('.hero')) landing();
  if (section && section !== 'home') document.getElementById(section)?.scrollIntoView();
  if (section === 'main-content') document.getElementById(section)?.focus({preventScroll:true});
  if (section === 'home') window.scrollTo(0,0);
}

root.addEventListener('click',event => {
  const button = event.target.closest('button');
  if (!button) return;
  if ('helper' in button.dataset) openAssistant(helper,catalog,{onTrial:conversation});
  if ('gradeFilter' in button.dataset) {
    const grade=button.dataset.gradeFilter;
    for (const control of root.querySelectorAll('[data-grade-filter]')) control.setAttribute('aria-pressed',String(control===button));
    let visible=0;
    for (const card of root.querySelectorAll('[data-grades]')) {
      card.hidden=!!grade && !card.dataset.grades.split(' ').includes(grade);
      if (!card.hidden) visible++;
    }
    root.querySelector('[data-filter-result]').textContent='Программ по фильтру: '+visible;
  }
  if ('practice' in button.dataset) {
    const correct=button.dataset.practice==='4';
    const practice=button.closest('.practice');
    for (const choice of practice.querySelectorAll('[data-practice]')) choice.setAttribute('aria-pressed',String(choice===button));
    const result=practice.querySelector('.practice-result');
    result.textContent=correct?'Верно. 18 − 2 = 16, а 16 ÷ 4 = 4.':'Сначала вычти 2 из обеих частей, затем раздели на 4.';
  }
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
