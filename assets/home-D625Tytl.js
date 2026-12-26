import"./school-design-CVS1plL0.js";import{o as I,a as C}from"./assistant-chat-BTf2XHLJ.js";import{q as A,l as B,a as k,t as j,u as g,e as s,s as E,i,b as m,w as S,p as P,v as R,m as f,h as U}from"./public-catalog-CfQI-yGV.js";const d=document.querySelector("#app"),N=document.querySelector("#dialog"),F=document.querySelector("#helper");let n=A(),q=!1,x="";const p=(e="Бесплатный пробный урок",a="button-lime")=>`<button class="button ${a}" data-trial>${e} ${i("arrow-right")}</button>`,Y=e=>n.backend?new URL("/"+e,n.backend).href:m(e);function u(e={}){const a=new URLSearchParams(location.search);for(const[l,r]of Object.entries(e))r!==void 0&&a.set(l,r);const o=a.toString();return m("app.html")+(o?"?"+o:"")}function y(e,a="outline"){return n.botName?`<a class="button ${a}" href="https://t.me/${s(n.botName)}?start=website">${i("send")} ${e}</a>`:""}function D(){return`<a class="skip" href="#main-content">К содержанию</a><header class="site-header wrap">
    ${S(n.brand)}
    <nav aria-label="Основное меню"><a href="#programs">Программы</a><a href="#results">Результаты</a><a href="#teachers">Преподаватели</a><a href="#plans">Тарифы</a></nav>
    <a class="button header-button" href="${s(u())}">${i("layout-dashboard")} Приложение</a>
  </header>`}function z(e,a){return`<article class="program card-tone-${a%3}" data-grades="${s(e.grades.join(" "))}">
    <div class="program-top"><span class="level">${s(e.level)}</span><span class="program-icon">${i(e.icon)}</span></div>
    <h3>${s(e.title)}</h3><p>${s(e.description)}</p>
    <div class="subject-list">${e.subjects.map((o,l)=>`<button data-program="${s(e.id)}" data-subject="${l}">${s(o)}</button>`).join("")}</div>
    <button class="button text-button" data-program="${s(e.id)}">На пробный ${i("arrow-right")}</button>
  </article>`}function H(e,a){const o=R(e,j(n.promotions));return`<article class="plan plan-tone-${a}">
    <h3>${s(e.name)}</h3><p>${s(e.description)}</p><p class="price"><strong>${f.format(o)} ₽</strong> <span>/ месяц</span>${o<e.price?` <del>${f.format(e.price)} ₽</del>`:""}</p>
    <ul>${U.map((l,r)=>`<li class="${e.features[r]?"":"excluded"}">${i(e.features[r]?"check":"x")}<span>${s(l)}</span><span class="sr-only">${e.features[r]?" включено":" отсутствует"}</span></li>`).join("")}</ul>
    <button class="button outline" data-plan="${s(e.id)}">Попробовать ${i("arrow-right")}</button>
  </article>`}function T(){const{brand:e,programs:a,plans:o,teachers:l=[]}=n,r=j(n.promotions),c=k(e),b=E[c.key];x=c.key,document.title=e.name+" — ОГЭ, ЕГЭ и школьные предметы";const L=e.headline===g.headline?"Сложное станет <span>понятным.</span>":s(e.headline),v=[8,9,10,11].filter(t=>a.some($=>$.grades.includes(t)));d.innerHTML=`<div class="school-top">${D()}
    <main id="main-content" tabindex="-1">
      <section class="hero wrap" aria-labelledby="hero-title">
        <div class="hero-content">
          <p class="school-level">${i("target")} ОГЭ, ЕГЭ и школьные предметы</p>
          <h1 id="hero-title">${L}</h1>
          <p class="hero-copy">${s(e.tagline.includes("которая стопорит")?g.tagline:e.tagline)}</p>
          <div class="hero-actions">${p()}${y("Бот в Telegram","hero-secondary")}</div>
        </div>
        <div class="hero-art">
          <div class="hero-disc" aria-hidden="true"></div>
          <span class="hero-mark hero-mark-top" aria-hidden="true">${c.emoji}</span>
          <span class="hero-mark hero-mark-bottom" aria-hidden="true">✷</span>
          <img class="mascots" src="${m("tiger-hero.webp")}" alt="Тигр Штрих и геккон летят на большом карандаше" width="900" height="900" fetchpriority="high">
          <button type="button" class="mascot-label" data-helper>Спросить Штриха</button>
        </div>
      </section>
      ${v.length?`<div class="grade-dock wrap"><h2>Выберите класс</h2><nav aria-label="Выбрать класс">${v.map(t=>`<a href="${s(u({grade:t}))}">${t} класс ${i("arrow-up-right")}</a>`).join("")}</nav></div>`:""}
  <div class="school-content">
    <section class="section wrap" id="promotions" aria-labelledby="promo-title">
      <div class="season-feature"><div><h2 id="promo-title">${b.title}</h2><p>${b.description}</p>${p("Записаться бесплатно","button-lime")}</div><span class="season-ornament" aria-hidden="true">${c.emoji}</span></div>
      ${r.length?`<div class="school-promo-grid">${r.map(t=>`<article class="school-promo"><h3>${s(t.title)}</h3><p>${s(t.description)}</p>${t.end?`<p><time datetime="${s(t.end)}">До ${new Intl.DateTimeFormat("ru-RU",{dateStyle:"long",timeZone:"UTC"}).format(new Date(t.end))} включительно</time></p>`:""}${t.plan?'<a href="#plans" class="button button-ink">Посмотреть тарифы</a>':""}</article>`).join("")}</div>`:""}
    </section>
    <section class="section wrap" id="programs" aria-labelledby="program-title">
      <div class="section-head"><div><h2 id="program-title">Программы по классам</h2><p>Выберите класс и предмет. На пробном начнём с одной сложной темы.</p></div></div>
      ${a.length?`<div class="program-filters" role="group" aria-label="Фильтр программ">${[["","Все классы"],...v.map(t=>[t,t+" класс"])].map(([t,$])=>`<button type="button" class="button outline" data-grade-filter="${t}" aria-pressed="${t===""}">${$}</button>`).join("")}</div>
      <p class="sr-only" data-filter-result role="status"></p><div class="program-grid">${a.map(z).join("")}</div>`:"<p>Школа обновляет список программ.</p>"}
    </section>
    <section class="section wrap" id="trial" aria-labelledby="trial-title">
      <div class="trial-scene">
        <div class="trial-intro"><p class="trial-time">${i("clock")} 30 минут онлайн</p><h2 id="trial-title">Что будет на пробном?</h2><p>Поработаем над одной темой и покажем, в каком порядке готовиться дальше.</p>${p("Выбрать предмет","button-ink")}</div>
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
        <article><span aria-hidden="true">${i("target")}</span><h3>Точка старта</h3><p>На пробном преподаватель показывает, на каких заданиях возникают ошибки и что стоит повторить первым.</p></article>
        <article><span aria-hidden="true">${i("book-open")}</span><h3>Уверенность в теме</h3><p>После разбора ученик пробует похожую задачу сам. По ответу видно, что уже понятно и что нужно закрепить.</p></article>
        <article><span aria-hidden="true">${i("clipboard-check")}</span><h3>Готовность к экзамену</h3><p>Во время подготовки сравниваем пробные варианты и отмечаем, какие типы заданий даются лучше.</p></article>
      </div></div>
    </section>
    <section class="section wrap" id="teachers" aria-labelledby="teachers-title">
      <div class="section-head"><div><h2 id="teachers-title">Кто будет вести занятия</h2><p>На пробном можно познакомиться с преподавателем, спросить о его опыте и понять, подходит ли ученику темп.</p></div></div>
      <div class="teacher-grid">
        ${l.map(t=>`<article class="teacher-card"><span aria-hidden="true">${i("graduation-cap")}</span><div><h3>${s(t.name)}</h3><p>${s(t.subjects)}${t.experienceYears==null?"":` · Опыт ${t.experienceYears} ${M(t.experienceYears)}`}</p>${t.bio?`<p>${s(t.bio)}</p>`:""}</div></article>`).join("")||`<article class="teacher-card"><span aria-hidden="true">${i("calendar-days")}</span><div><h3>Имя преподавателя видно при записи</h3><p>Если удобного времени нет, школа предложит другой вариант.</p></div>${p("Посмотреть запись","button-ink")}</article>`}
      </div>
    </section>
    <section class="section wrap" id="plans" aria-labelledby="plans-title">
      <div class="section-head"><div><h2 id="plans-title">Тарифы и форматы занятий</h2><p>Сравните, сколько поддержки получает ученик в каждом формате.</p></div></div>
      <div class="plan-grid">${o.map(H).join("")}</div>
    </section>
    <section class="section wrap" id="learning" aria-labelledby="learning-title">
      <div class="learning-band">
        <div><p class="trial-time">${i("flask-conical")} Разминка</p><h2 id="learning-title">Попробуй одну задачу</h2><p>Проверь, как Штрих подсказывает следующий шаг. Потом выбери предмет и время первого урока.</p><a class="button button-ink" href="${s(u())}">Подобрать программу ${i("arrow-right")}</a></div>
        <div class="practice"><p>Если 4x + 2 = 18, то чему равен x?</p><div class="practice-choices" role="group" aria-label="Ответы">${[3,4,5].map(t=>`<button class="button" data-practice="${t}" aria-pressed="false">${t}</button>`).join("")}</div><p class="practice-result" role="status"></p></div>
      </div>
    </section>
    <section class="section wrap" aria-labelledby="help-title"><div class="help-band">
      <img src="${m("tiger-mark.webp")}" alt="" width="90" height="90" loading="lazy">
      <div><h2 id="help-title">Остались вопросы?</h2><p>${s(e.mascot)} подскажет про ОГЭ, ЕГЭ, цены и пробный урок.</p></div>
      <div class="help-actions"><button class="button button-lime" data-helper>${i("message-circle")} Спросить помощника</button>${y("Открыть Telegram")}</div>
    </div></section>
    <section class="section wrap faq" id="questions" aria-labelledby="questions-title">
      <h2 id="questions-title">Частые вопросы</h2>
      <div><details><summary>Как проходит пробный урок? ${i("chevron-down")}</summary><p>Онлайн, 30 минут. Преподаватель разберёт с учеником тему и предложит план занятий.</p></details>
      <details><summary>Можно выбрать другой предмет? ${i("chevron-down")}</summary><p>Да. Выберите нужный предмет на сайте, в боте или в приложении.</p></details>
      <details><summary>Подойдёт ли курс, если есть пробелы? ${i("chevron-down")}</summary><p>На пробном преподаватель поможет определить, какие темы мешают двигаться дальше. С них можно начать подготовку.</p></details>
      <details><summary>Можно ли сначала узнать стоимость? ${i("chevron-down")}</summary><p>Стоимость за месяц указана в тарифах. Пробный урок бесплатный.</p></details>
      <details><summary>Как записаться школьнику? ${i("chevron-down")}</summary><p>Выбери предмет в боте и отправь ссылку родителю. Запись оформляет родитель или совершеннолетний ученик.</p></details>
      <details><summary>Где посмотреть время и имя преподавателя? ${i("chevron-down")}</summary><p>После выбора свободного окна время и имя преподавателя появятся в подтверждении заявки.</p></details>
      <details><summary>Если свободных окон нет? ${i("chevron-down")}</summary><p>Можно оставить заявку на подбор. Администратор свяжется с вами и предложит время.</p></details></div>
    </section>
  </div></main></div>
  <footer class="school-footer"><div class="wrap footer">${S(e)}<span>8–11 классы</span><div>
    <a href="${s(u())}">Приложение</a>
    <a href="${s(Y("privacy.html"))}">Как используются контакты</a>
    ${n.botName?`<a href="https://t.me/${s(n.botName)}?start=website">Telegram ${i("arrow-up-right")}</a>`:""}</div></div></footer>`,P()}const M=e=>new Intl.PluralRules("ru").select(e)==="one"?"год":new Intl.PluralRules("ru").select(e)==="few"?"года":"лет";function h(e={}){C(N,n,{...e,live:!!((q||n.backend)&&n.accepting)})}async function w(){const e=location.hash.slice(1);d.querySelector(".hero")||T(),e&&e!=="home"&&document.getElementById(e)?.scrollIntoView(),e==="main-content"&&document.getElementById(e)?.focus({preventScroll:!0}),e==="home"&&window.scrollTo(0,0)}d.addEventListener("click",e=>{const a=e.target.closest("button");if(a){if("helper"in a.dataset&&I(F,n,{onTrial:h}),"gradeFilter"in a.dataset){const o=a.dataset.gradeFilter;for(const r of d.querySelectorAll("[data-grade-filter]"))r.setAttribute("aria-pressed",String(r===a));let l=0;for(const r of d.querySelectorAll("[data-grades]"))r.hidden=!!o&&!r.dataset.grades.split(" ").includes(o),r.hidden||l++;d.querySelector("[data-filter-result]").textContent="Программ по фильтру: "+l}if("practice"in a.dataset){const o=a.dataset.practice==="4",l=a.closest(".practice");for(const c of l.querySelectorAll("[data-practice]"))c.setAttribute("aria-pressed",String(c===a));const r=l.querySelector(".practice-result");r.textContent=o?"Верно. 18 − 2 = 16, а 16 ÷ 4 = 4.":"Сначала вычти 2 из обеих частей, затем раздели на 4."}"trial"in a.dataset&&h(),"plan"in a.dataset&&h({plan:a.dataset.plan}),"program"in a.dataset&&h({program:a.dataset.program,subject:a.dataset.subject})}});async function O(){({live:q,catalog:n}=await B()),window.addEventListener("hashchange",w),await w();const e=()=>{k(n.brand).key!==x&&d.querySelector(".hero")&&T()};window.setInterval(e,6e4),document.addEventListener("visibilitychange",e)}O();
