import"./school-design-CVS1plL0.js";import{n as I,q as L,m as y,b as v,e as s,i as l,p as x,l as M,t as N,a as C,u as B,w as T,g as D}from"./public-catalog-ByTO4sge.js";import{o as U}from"./booking-CLn0TUpW.js";const F=["Что есть для ОГЭ?","Сколько стоит обучение?","Как проходит пробный урок?","Как записаться?"];function H(t,e){const i=String(t??"").slice(0,320).toLocaleLowerCase("ru").replaceAll("ё","е"),o=I(e.promotions),n=Number(/(?:^|\D)(8|9|10|11)\s*(?:[-‑]?й\s*)?класс/.exec(i)?.[1]),p=i.includes("огэ")?"oge":i.includes("егэ")?"ege":"",h=[...new Set(e.programs.flatMap(r=>r.subjects))].filter(r=>r.toLocaleLowerCase("ru").replaceAll("ё","е").split(/\s+/).some(u=>u.length>=5&&i.includes(u.slice(0,-2)))),a=e.programs.filter(r=>(!n||r.grades.includes(n))&&(!p||r.id===p||r.title.toLowerCase().includes(p==="oge"?"огэ":"егэ"))&&(!h.length||r.subjects.some(u=>h.includes(u)))),c=(r,u)=>({text:r,action:u}),b=/цен[аыуе]|стоит|рубл|тариф|оплат|прайс|стоимост|деньг/.test(i);if(b&&/пробн|перв.{0,8}урок/.test(i))return c("Пробный урок бесплатный и длится 30 минут. На нём разберём одну задачу и составим план подготовки.","trial");if(b){const r=e.plans.map(u=>{const k=L(u,o);return`${u.name} — ${y.format(k)} ₽ в месяц${k<u.price?" по акции":""}. ${u.description}.`});return c(r.join(`
`)+`
Первый урок бесплатный.`,"plans")}return/акци|скидк|промокод/.test(i)?c(o.length?o.map(r=>r.title+" — "+r.description).join(`
`):"Сейчас в каталоге нет действующих акций. Первый пробный урок бесплатный.","trial"):/запис|заброниров|заявк|как начать/.test(i)?c("Нажмите «Пробный урок», выберите класс, предмет и время. Если свободных окон нет, можно попросить школу подобрать время. Для школьника до 18 лет заявку подтверждает родитель.","trial"):/пробн|перв.{0,8}урок|бесплат|сколько.*минут/.test(i)?c("На бесплатном пробном за 30 минут преподаватель разберёт с учеником одну задачу, покажет сложное место и поможет составить план занятий. Урок проходит онлайн.","trial"):/распис|какое время|во сколько|слот|когда заняти/.test(i)?c("Свободное время видно после выбора предмета. Время указано по Москве. Если доступных окон нет, школа предложит время после заявки.","trial"):/(?:^|[^\p{L}])(?:формат|онлайн|групп|индивидуал|куратор|наставни)/u.test(i)?c("Занятия проходят онлайн. Можно выбрать группу, занятия с куратором или индивидуальный формат. Состав и текущая стоимость каждого тарифа есть на странице.","plans"):p||n||h.length||/предмет|программ|готов|курс/.test(i)?c(a.length?a.map(r=>`${r.level}. ${r.title}. ${r.subjects.join(", ")}.`).join(`
`):"Для этого запроса пока нет опубликованной программы. Откройте каталог, чтобы посмотреть доступные классы и предметы.","programs"):c("Я могу подсказать программы по классам, цены, условия пробного и как записаться. Например, спросите «Что есть для 9 класса?» или «Сколько стоит обучение?»")}const P={trial:["Выбрать пробный","#trial"],programs:["Открыть программы","#programs"],plans:["Сравнить цены","#plans"]};function R(t,e){if(t.open)return;const i=new AbortController,o={signal:i.signal};t.innerHTML=`<div class="chat"><header class="chat-header"><span class="chat-avatar"><img src="${v("tiger-mark.webp")}" width="46" height="46" alt=""></span>
    <div><h2 id="helper-title">${s(e.brand.mascot)} на связи</h2><p>Помощник школы</p></div>
    <button class="icon-button" data-close aria-label="Закрыть">${l("x")}</button></header>
    <div class="chat-body helper-body"><div class="question-log" role="log" aria-live="polite" aria-label="Диалог со Штрихом"><p class="bubble">Привет! Спроси, что есть для твоего класса, сколько стоят занятия или как проходит пробный урок.</p></div>
    <div class="helper-quick">${F.map(a=>`<button class="button outline" data-question="${s(a)}">${s(a)}</button>`).join("")}</div>
    <form class="helper-form"><label>Ваш вопрос<input name="question" maxlength="320" autocomplete="off" required placeholder="Например, что есть для 9 класса?"></label>
    <button class="button primary" aria-label="Отправить вопрос">${l("send")}</button></form></div></div>`,x();const n=t.querySelector(".question-log"),p=t.querySelector("input");function h(a){const c=a.trim();if(!c)return;const b=H(c,e),r=P[b.action];n.insertAdjacentHTML("beforeend",`<p class="bubble user-bubble">${s(c)}</p><div class="bubble"><p>${s(b.text)}</p>
      ${r?`<a class="button text-button" data-close href="${r[1]}">${r[0]}</a>`:""}</div>`),p.value="",n.lastElementChild.scrollIntoView({block:"end"})}t.addEventListener("click",a=>{if(a.target===t||a.target.closest("[data-close]")){t.close();return}const c=a.target.closest("[data-question]")?.dataset.question;c&&h(c)},o),t.addEventListener("submit",a=>{a.preventDefault(),h(p.value)},o),t.addEventListener("close",()=>i.abort(),{...o,once:!0}),t.showModal(),p.focus()}const m=document.querySelector("#app"),Q=document.querySelector("#dialog"),V=document.querySelector("#helper");let d=N(),w=!1,A="";const q=(t="Бесплатный пробный урок",e="button-lime")=>`<button class="button ${e}" data-trial>${t} ${l("arrow-right")}</button>`,$=t=>d.backend?new URL("/"+t,d.backend).href:v(t);function f(t={}){const e=new URLSearchParams(location.search);for(const[o,n]of Object.entries(t))n!==void 0&&e.set(o,n);const i=e.toString();return $("app.html")+(i?"?"+i:"")}function j(t,e="outline"){return d.botName?`<a class="button ${e}" href="https://t.me/${s(d.botName)}?start=website">${l("send")} ${t}</a>`:""}function z(){return`<a class="skip" href="#main-content">К содержанию</a><header class="site-header wrap">
    ${T(d.brand)}
    <nav aria-label="Основное меню"><a href="#programs">Программы</a><a href="#trial">Пробный урок</a><a href="#plans">Тарифы</a><a href="#questions">Вопросы</a></nav>
    <a class="button header-button" href="${s(f())}">${l("layout-dashboard")} Приложение</a>
  </header>`}function O(t,e){return`<article class="program card-tone-${e%3}" data-grades="${s(t.grades.join(" "))}">
    <div class="program-top"><span class="level">${s(t.level)}</span><span class="program-icon">${l(t.icon)}</span></div>
    <h3>${s(t.title)}</h3><p>${s(t.description)}</p>
    <div class="subject-list">${t.subjects.map((i,o)=>`<button data-program="${s(t.id)}" data-subject="${o}">${s(i)}</button>`).join("")}</div>
    <button class="button text-button" data-program="${s(t.id)}">На пробный ${l("arrow-right")}</button>
  </article>`}function Z(t,e){const i=L(t,d.promotions);return`<article class="plan plan-tone-${e}">
    <h3>${s(t.name)}</h3><p>${s(t.description)}</p><p class="price"><strong>${y.format(i)} ₽</strong> <span>/ месяц</span>${i<t.price?` <del>${y.format(t.price)} ₽</del>`:""}</p>
    <ul>${D.map((o,n)=>`<li class="${t.features[n]?"":"excluded"}">${l(t.features[n]?"check":"x")}<span>${s(o)}</span><span class="sr-only">${t.features[n]?" включено":" отсутствует"}</span></li>`).join("")}</ul>
    <button class="button outline" data-plan="${s(t.id)}">Попробовать ${l("arrow-right")}</button>
  </article>`}function E(){const{brand:t,programs:e,plans:i,promotions:o}=d,n=C(t);A=n.key,document.title=t.name+" — ОГЭ, ЕГЭ и школьные предметы";const p=t.headline===B.headline?"Сложное станет <span>понятным.</span>":s(t.headline),h=[8,9,10,11].filter(a=>e.some(c=>c.grades.includes(a)));m.innerHTML=`<div class="school-top">${z()}
    <main id="main-content" tabindex="-1">
      <section class="hero wrap" aria-labelledby="hero-title">
        <div class="hero-content">
          <p class="school-level">${l("target")} ОГЭ, ЕГЭ и школьные предметы</p>
          <h1 id="hero-title">${p}</h1>
          <p class="hero-copy">${s(t.tagline)}</p>
          <div class="hero-actions">${q()}${j("Бот в Telegram","hero-secondary")}</div>
        </div>
        <div class="hero-art">
          <div class="hero-disc" aria-hidden="true"></div>
          <span class="hero-mark hero-mark-top" aria-hidden="true">${n.emoji}</span>
          <span class="hero-mark hero-mark-bottom" aria-hidden="true">✷</span>
          <img class="mascots" src="${v("tiger-hero.webp")}" alt="Тигр Штрих и геккон летят на большом карандаше" width="900" height="900" fetchpriority="high">
          <button type="button" class="mascot-label" data-helper aria-label="Спросить помощника ${s(t.mascot)}">Зови меня ${s(t.mascot)}!</button>
        </div>
      </section>
      ${h.length?`<div class="grade-dock wrap"><h2>В каком ты классе?</h2><nav aria-label="Выбрать класс">${h.map(a=>`<a href="${s(f({grade:a}))}">${a} класс ${l("arrow-up-right")}</a>`).join("")}</nav></div>`:""}
  <div class="school-content">
    <section class="section wrap" id="programs" aria-labelledby="program-title">
      <div class="section-head"><div><h2 id="program-title">Что будем учить?</h2><p>Выбери класс и предмет. Начнём со сложной темы.</p></div></div>
      ${e.length?`<div class="program-filters" role="group" aria-label="Фильтр программ">${[["","Все классы"],...h.map(a=>[a,a+" класс"])].map(([a,c])=>`<button type="button" class="button outline" data-grade-filter="${a}" aria-pressed="${a===""}">${c}</button>`).join("")}</div>
      <p class="sr-only" data-filter-result role="status"></p><div class="program-grid">${e.map(O).join("")}</div>`:"<p>Школа обновляет список программ.</p>"}
    </section>
    <section class="section wrap" id="trial" aria-labelledby="trial-title">
      <div class="trial-scene">
        <div class="trial-intro"><p class="trial-time">${l("clock")} 30 минут онлайн</p><h2 id="trial-title">Что будет на пробном?</h2><p>Поработаем над одной темой и покажем, в каком порядке готовиться дальше.</p>${q("Выбрать предмет","button-ink")}</div>
        <ol class="trial-route">
          <li><span>1</span><div><strong>Вспомним, что уже знаешь</strong><p>Решим короткую задачу вместе.</p></div></li>
          <li><span>2</span><div><strong>Разберём трудный момент</strong><p>Преподаватель объяснит его на примере.</p></div></li>
          <li><span>3</span><div><strong>Соберём план</strong><p>Запишем, с чего начать и что повторить.</p></div></li>
        </ol>
      </div>
    </section>
    ${o.length?`<section class="section wrap" id="promotions" aria-labelledby="promo-title"><div class="section-head"><div><h2 id="promo-title">Акции школы</h2></div></div><div class="school-promo-grid">${o.map(a=>`<article class="school-promo"><h3>${s(a.title)}</h3><p>${s(a.description)}</p>${a.end?`<p><time datetime="${s(a.end)}">До ${new Intl.DateTimeFormat("ru-RU",{dateStyle:"long",timeZone:"UTC"}).format(new Date(a.end))} включительно</time></p>`:""}${a.plan?'<a href="#plans" class="button button-ink">Посмотреть тарифы</a>':""}</article>`).join("")}</div></section>`:""}
    <section class="section wrap" id="plans" aria-labelledby="plans-title">
      <div class="section-head"><div><h2 id="plans-title">Поддержка на выбор</h2><p>После пробного выбери удобный формат занятий.</p></div></div>
      <div class="plan-grid">${i.map(Z).join("")}</div>
    </section>
    <section class="section wrap" id="learning" aria-labelledby="learning-title">
      <div class="learning-band">
        <div><p class="trial-time">${l("flask-conical")} Разминка</p><h2 id="learning-title">Попробуй одну задачу</h2><p>Проверь, как Штрих подсказывает следующий шаг. Потом выбери предмет и время первого урока.</p><a class="button button-ink" href="${s(f())}">Подобрать программу ${l("arrow-right")}</a></div>
        <div class="practice"><p>Если 4x + 2 = 18, то чему равен x?</p><div class="practice-choices" role="group" aria-label="Ответы">${[3,4,5].map(a=>`<button class="button" data-practice="${a}" aria-pressed="false">${a}</button>`).join("")}</div><p class="practice-result" role="status"></p></div>
      </div>
    </section>
    <section class="section wrap" aria-labelledby="help-title"><div class="help-band">
      <img src="${v("tiger-mark.webp")}" alt="" width="90" height="90" loading="lazy">
      <div><h2 id="help-title">Остались вопросы?</h2><p>${s(t.mascot)} подскажет про ОГЭ, ЕГЭ, цены и пробный урок.</p></div>
      <div class="help-actions"><button class="button button-lime" data-helper>${l("message-circle")} Спросить помощника</button>${j("Открыть Telegram")}</div>
    </div></section>
    <section class="section wrap faq" id="questions" aria-labelledby="questions-title">
      <h2 id="questions-title">Частые вопросы</h2>
      <div><details><summary>Как проходит пробный урок? ${l("chevron-down")}</summary><p>Онлайн, 30 минут. Преподаватель разберёт с учеником тему и предложит план занятий.</p></details>
      <details><summary>Можно выбрать другой предмет? ${l("chevron-down")}</summary><p>Да. Выбери нужный предмет на сайте, в боте или в приложении.</p></details>
      <details><summary>Как записаться школьнику? ${l("chevron-down")}</summary><p>Выбери предмет в боте и отправь ссылку родителю. Запись оформляет родитель или совершеннолетний ученик.</p></details>
      <details><summary>Где посмотреть время и имя преподавателя? ${l("chevron-down")}</summary><p>После выбора свободного окна время и имя преподавателя появятся в подтверждении заявки.</p></details>
      <details><summary>Если свободных окон нет? ${l("chevron-down")}</summary><p>Можно оставить заявку на подбор. Администратор свяжется с вами и предложит время.</p></details></div>
    </section>
  </div></main></div>
  <footer class="school-footer"><div class="wrap footer">${T(t)}<span>8–11 классы</span><div>
    <a href="${s(f())}">Приложение</a><a href="${s($("crm.html"))}">Кабинет школы</a>
    <a href="${s($("privacy.html"))}">Как используются контакты</a>
    ${d.botName?`<a href="https://t.me/${s(d.botName)}?start=website">Telegram ${l("arrow-up-right")}</a>`:""}</div></div></footer>`,x()}function g(t={}){!w&&d.backend?location.assign(f(t)):U(Q,d,{...t,live:w&&d.accepting})}async function S(){const t=location.hash.slice(1);if(t==="office"){location.replace($("crm.html"));return}m.querySelector(".hero")||E(),t&&t!=="home"&&document.getElementById(t)?.scrollIntoView(),t==="main-content"&&document.getElementById(t)?.focus({preventScroll:!0}),t==="home"&&window.scrollTo(0,0)}m.addEventListener("click",t=>{const e=t.target.closest("button");if(e){if("helper"in e.dataset&&R(V,d),"gradeFilter"in e.dataset){const i=e.dataset.gradeFilter;for(const n of m.querySelectorAll("[data-grade-filter]"))n.setAttribute("aria-pressed",String(n===e));let o=0;for(const n of m.querySelectorAll("[data-grades]"))n.hidden=!!i&&!n.dataset.grades.split(" ").includes(i),n.hidden||o++;m.querySelector("[data-filter-result]").textContent="Программ по фильтру: "+o}if("practice"in e.dataset){const i=e.dataset.practice==="4",o=e.closest(".practice");for(const p of o.querySelectorAll("[data-practice]"))p.setAttribute("aria-pressed",String(p===e));const n=o.querySelector(".practice-result");n.textContent=i?"Верно. 18 − 2 = 16, а 16 ÷ 4 = 4.":"Сначала вычти 2 из обеих частей, затем раздели на 4."}"trial"in e.dataset&&g(),"plan"in e.dataset&&g({plan:e.dataset.plan}),"program"in e.dataset&&g({program:e.dataset.program,subject:e.dataset.subject})}});async function G(){({live:w,catalog:d}=await M()),window.addEventListener("hashchange",S),await S();const t=()=>{C(d.brand).key!==A&&m.querySelector(".hero")&&E()};window.setInterval(t,6e4),document.addEventListener("visibilitychange",t)}G();
