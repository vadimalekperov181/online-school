import{r as k,a as S,i as o,e as l,c as $,p as N,f as A,w as B,s as Z,m as G,d as J,g as H,h as ee,j as ae,o as te,l as se,k as ie,n as le,b as K}from"./preview-Cyihdcur.js";const x=[{login:"elena",name:"Елена Орлова"},{login:"mikhail",name:"Михаил Ким"}],U={admin:"Администратор",teacher:"Преподаватель"},T={leads:["Заявки","clipboard"],slots:["Расписание","calendar-days"],catalog:["Программы и тарифы","book-open"],brand:["Оформление","settings-2"]},P=e=>ae.format(new Date(e));let I="admin",d;function re(e){const t=Date.now();return{...structuredClone(e),teachers:x,leads:[{id:"DEMO-01",created:t,source:"december",grade:9,program_title:"Подготовка к ОГЭ",subject:"Математика",status:"booked",teacher:"elena",contact:"Тестовый контакт",slot:1},{id:"DEMO-02",created:t,source:"website",grade:11,program_title:"Подготовка к ЕГЭ",subject:"Русский язык",status:"new",contact:"Тестовый контакт"},{id:"DEMO-03",created:t,source:"circle",grade:8,program_title:"Уверенная база",subject:"Математика",status:"paid",teacher:"mikhail",contact:"Тестовый контакт"}],slots:[{id:1,at:t+864e5,teacher:"elena",teacher_name:x[0].name,program:"oge",lead_id:"DEMO-01"},{id:2,at:t+2*864e5,teacher:"elena",teacher_name:x[0].name,program:"ege"}]}}function R(e,t){return`<header class="site-header wrap office-header">${B(e.brand)}<a class="button header-button" href="#home">${o("chevron-left")} На витрину</a>${t&&e.actor?'<button class="button outline" data-logout>Выйти</button>':""}</header>`}function ne(e,t,i){const s=e.leads.filter(a=>!i||a.status===i);return`<div class="office-title"><div><h1>Заявки на пробный</h1><p>От первого контакта до оплаты</p></div><label>Статус<select data-filter>${$("","Все заявки",i)}${Object.entries(H).map(([a,n])=>$(a,n,i)).join("")}</select></label></div>
  ${t?`<div class="stats">${[["Все заявки",e.leads.length,"users"],["Пробный назначен",e.leads.filter(a=>a.status==="booked").length,"calendar-days"],["Оплачено",e.leads.filter(a=>a.status==="paid").length,"check"]].map(([a,n,w])=>`<article><span>${o(w)} ${a}</span><strong>${n}</strong></article>`).join("")}</div>`:""}
  <div class="records">${s.length?s.map(a=>`<form class="record" data-save="lead" data-id="${l(a.id)}">
      <div class="record-main"><h3>${l(a.subject)} · ${a.grade} класс</h3><p>${l(a.program_title)} ${a.source?"· "+l(ee[a.source]):""}</p>
        ${t?`<p><strong>${l(a.contact)}</strong> · №${l(a.id)}</p>`:""}
        ${a.slot?`<p>${o("calendar-days")} ${e.slots.find(n=>n.id===a.slot)?P(e.slots.find(n=>n.id===a.slot).at)+" мск":"Время назначено"}</p>`:""}
      </div>
      ${t?`<label>Преподаватель<select name="teacher">${$("","Не назначен",a.teacher)}${e.teachers.map(n=>$(n.login,n.name,a.teacher)).join("")}</select></label>`:""}
      <label>Статус<select name="status">${Object.entries(H).filter(([n])=>t||["booked","attended",a.status].includes(n)).map(([n,w])=>$(n,w,a.status)).join("")}</select></label>
      <button class="button outline">Сохранить</button>
    </form>`).join(""):'<p class="empty">Заявок с таким статусом пока нет.</p>'}</div>`}function oe(e,t){const i=[...e.slots].sort((s,a)=>s.at-a.at);return`<div class="office-title"><div><h1>Расписание</h1><p>Пробные уроки по 30 минут. Московское время.</p></div></div>
  <form class="panel edit-form" data-save="slot">
    <h2>Добавить окно</h2>
    ${t?`<label>Преподаватель<select name="teacher" required>${$("","Выберите",null)}${e.teachers.map(s=>$(s.login,s.name)).join("")}</select></label>`:""}
    <label>Программа<select name="program" required>${e.programs.filter(s=>s.active).map(s=>$(s.id,s.title)).join("")}</select></label>
    <label>Дата и время (мск)<input type="datetime-local" name="at" required></label>
    <button class="button primary">${o("plus")} Добавить</button>
  </form>
  <div class="records">${i.length?i.map(s=>`<article class="record">
    <div class="record-main"><h3>${P(s.at)} мск</h3><p>${l(e.programs.find(a=>a.id===s.program)?.title||s.program)} · ${l(s.teacher_name)}</p></div>
    <span class="slot-status">${s.lead_id?"Занято · №"+l(s.lead_id):s.at>Date.now()?"Свободно":"Прошло"}</span>
    ${s.lead_id?"":`<button class="button outline" data-remove="${s.id}">Убрать окно</button>`}
  </article>`).join(""):'<p class="empty">Расписание пока пустое.</p>'}</div>`}function C(e,t=!0){return`<form class="edit-form" data-save="program" data-id="${l(e.id)}">
    <label>Название<input name="title" value="${l(e.title)}" maxlength="120" required></label>
    <label>Подпись класса<input name="level" value="${l(e.level)}" maxlength="50" required placeholder="8–9 класс"></label>
    <label class="wide">Классы через запятую<input name="grades" value="${l(e.grades?.join(", "))}" required placeholder="8, 9"></label>
    <label class="wide">Предметы через запятую<input name="subjects" value="${l(e.subjects?.join(", "))}" required></label>
    <label class="wide">Описание<textarea name="description" rows="2" maxlength="250" required>${l(e.description)}</textarea></label>
    ${t?`<label class="line"><input type="checkbox" name="active" ${J(e.active)}> Показывать на витрине и в боте</label>`:""}
    <button class="button primary">${t?"Сохранить программу":"Сохранить черновик"}</button>
  </form>`}function ce(e,t){if(!t){const i=e.programs.filter(s=>s.owner===e.actor.login);return`<div class="office-title"><div><h1>Мои услуги</h1><p>Добавьте черновик. Администратор проверит его и опубликует.</p></div></div>
    <div class="edit-list"><details class="panel"><summary>${o("plus")} Добавить услугу</summary>${C({},!1)}</details>
    ${i.map(s=>s.active?`<p class="panel">${l(s.title)} · Опубликована</p>`:`<details class="panel"><summary>${l(s.title)} · Черновик</summary>${C(s,!1)}</details>`).join("")}</div>`}return`<div class="office-title"><div><h1>Программы и тарифы</h1><p>Изменения видны на витрине и в Telegram-боте.</p></div></div>
  <div class="edit-list">
    <details class="panel"><summary>${o("plus")} Добавить программу</summary>${C({active:!0})}</details>
    ${e.programs.map(i=>`<details class="panel"><summary>${l(i.title)} · ${i.active?l(i.level):"Черновик"}</summary>${C(i)}</details>`).join("")}
  </div>
  <h2 class="office-subtitle">Тарифы</h2><div class="edit-list">${e.plans.map(i=>`<details class="panel"><summary>${l(i.name)} · ${G.format(i.price)} ₽</summary>
    <form class="edit-form" data-save="plan" data-id="${l(i.id)}">
      <label>Название<input name="name" value="${l(i.name)}" maxlength="40" required></label>
      <label>Цена в месяц, ₽<input type="number" min="1" max="1000000" name="price" value="${i.price}" required></label>
      <label class="wide">Описание<input name="description" value="${l(i.description)}" maxlength="120" required></label>
      <fieldset class="wide"><legend>Что входит</legend>${A.map((s,a)=>`<label class="line"><input type="checkbox" name="feature-${a}" ${J(i.features[a])}> ${l(s)}</label>`).join("")}</fieldset>
      <button class="button primary">Сохранить тариф</button>
    </form></details>`).join("")}</div>`}function de(e){return`<div class="office-title"><div><h1>Оформление</h1><p>Настройте витрину и приветствие бота для своей школы.</p></div></div>
  <form class="panel edit-form" data-save="brand">
    <label>Название школы<input name="name" maxlength="100" value="${l(e.brand.name)}" required></label>
    <label>Имя маскота<input name="mascot" maxlength="100" value="${l(e.brand.mascot)}" required></label>
    <label class="wide">Заголовок<input name="headline" maxlength="100" value="${l(e.brand.headline)}" required></label>
    <label class="wide">Текст первого экрана<textarea name="tagline" rows="3" maxlength="250" required>${l(e.brand.tagline)}</textarea></label>
    <label>Оформление по сезону<select name="season">${Object.entries(Z).map(([t,i])=>$(t,i,e.brand.season)).join("")}</select></label>
    <label>Цвет акцента (необязательно)<input name="accent" pattern="#[a-fA-F0-9]{6}" value="${l(e.brand.accent)}" placeholder="#f6cf70"></label>
    <button class="button primary">Сохранить оформление</button>
  </form>`}function ue(e,t,i){if(t==="lead"){const s=d.leads.find(a=>a.id===i.id);if(s.slot&&Object.hasOwn(i,"teacher")&&s.teacher!==i.teacher&&i.status!=="closed")throw new Error("Сначала отмените запись, чтобы сменить преподавателя.");if(Object.assign(s,i),i.status==="closed"){const a=d.slots.find(n=>n.id===s.slot);a&&delete a.lead_id,s.slot=null}}if(t==="slot"){if(i.at<=Date.now())throw new Error("Выберите будущую дату.");const s=x.find(a=>a.login===(i.teacher||e.login));if(d.slots.some(a=>a.teacher===s.login&&Math.abs(a.at-i.at)<18e5))throw new Error("У преподавателя уже есть пересекающееся занятие.");d.slots.push({...i,id:Math.max(0,...d.slots.map(a=>a.id))+1,teacher:s.login,teacher_name:s.name})}if(t==="slot/remove"&&(d.slots=d.slots.filter(s=>s.id!==i.id)),t==="brand"&&(d.brand=i),t==="plan"&&Object.assign(d.plans.find(s=>s.id===i.id),i),t==="program"){if(!i.grades.length||i.grades.some(a=>![8,9,10,11].includes(a))||!i.subjects.length)throw new Error("Укажите классы от 8 до 11 и добавьте предметы.");const s=d.programs.find(a=>a.id===i.id);s?Object.assign(s,i):d.programs.push({...i,id:crypto.randomUUID().slice(0,8),icon:"book-open",...e.role==="teacher"?{owner:e.login,active:!1}:{}})}}async function pe(e,{live:t,catalog:i,onCatalog:s}){let a,n="leads",w="",m="",b=!1;const y=()=>location.hash==="#office";async function q(){if(t){a=await k("office");return}d??=re(i);const c=I==="admin"?{login:"demo",name:"Администратор",role:"admin"}:{...x[0],role:"teacher"};a={...d,actor:c},c.role==="teacher"&&(a.leads=a.leads.filter(u=>u.teacher===c.login),a.slots=a.slots.filter(u=>u.teacher===c.login))}function D(c=""){e.innerHTML=`${R(i,t)}<main class="wrap login"><form class="panel edit-form" data-login>
      <h1 class="wide">Вход в кабинет</h1><label class="wide">Логин<input name="login" required autocomplete="username"></label>
      <label class="wide">Пароль<input type="password" name="password" required autocomplete="current-password"></label>
      <p class="wide error" role="alert">${l(c)}</p><button class="button primary">Войти</button></form></main>`,N();const u=e.querySelector("[data-login]");u.onsubmit=async h=>{h.preventDefault(),h.submitter.disabled=!0;try{await k("login",Object.fromEntries(new FormData(u))),await q(),j()}catch(r){u.querySelector('[role="alert"]').textContent=r.message,h.submitter.disabled=!1}}}function j(){if(!y())return;const c=a.actor.role==="admin",u=c?Object.keys(T):["slots","leads","catalog"];u.includes(n)||(n=u[0]),S(a.brand),e.innerHTML=`${R(a,t)}<main class="wrap office">
      <aside class="office-sidebar">
        <div class="staff"><span>${o("graduation-cap")}</span><div><strong>${l(a.actor.name)}</strong><small>${U[a.actor.role]}</small></div></div>
        ${t?"":`<label>Демо-роль<select data-role>${Object.entries(U).map(([r,p])=>$(r,p,a.actor.role)).join("")}</select></label>`}
        <nav aria-label="Разделы кабинета">${u.map(r=>`<button class="button ${r===n?"active":""}" ${r===n?'aria-current="page"':""} data-tab="${r}">${o(T[r][1])} ${!c&&r==="catalog"?"Мои услуги":T[r][0]}</button>`).join("")}</nav>
      </aside>
      <div class="office-content">
        ${m?`<p class="${b?"error":"notice"}" role="${b?"alert":"status"}">${l(m)}</p>`:""}
        ${{leads:ne,slots:oe,catalog:ce,brand:de}[n](a,c,w)}
      </div></main>`,N(),e.querySelector("[data-role]")?.addEventListener("change",async r=>{I=r.target.value,n=I==="teacher"?"slots":"leads",w="",m="",await q(),j()}),e.querySelector("[data-filter]")?.addEventListener("change",r=>{w=r.target.value,j(),e.querySelector("[data-filter]")?.focus()});for(const r of e.querySelectorAll("[data-tab]"))r.onclick=async()=>{const p=r.dataset.tab;if(n=p,m="",t)try{await q()}catch(f){if(!y())return;if(f.status===401){D(f.message);return}b=!0,m=f.message}j(),y()&&n===p&&e.querySelector('[data-tab="'+n+'"]')?.focus()};for(const r of e.querySelectorAll("[data-remove]"))r.onclick=()=>F("slot/remove",{id:Number(r.dataset.remove)},r);const h=e.querySelector("[data-logout]");h&&(h.onclick=async()=>{await k("logout",{}),y()&&D()});for(const r of e.querySelectorAll("[data-save]"))r.onsubmit=p=>{p.preventDefault();const f=new FormData(r),v=Object.fromEntries(f),_=r.dataset.save;r.dataset.id&&(v.id=r.dataset.id),_==="slot"&&(v.at=Date.parse(v.at+"+03:00")),_==="program"&&(v.grades=v.grades.split(",").map(L=>Number(L.trim())),v.subjects=v.subjects.split(",").map(L=>L.trim()).filter(Boolean),v.active=f.has("active")),_==="plan"&&(v.features=A.map((L,Y)=>f.has("feature-"+Y))),F(_,v,p.submitter)}}async function F(c,u,h){h&&(h.disabled=!0);try{if(t?await k(c,u):ue(a.actor,c,u),await q(),["plan","program","brand"].includes(c)){const r=t?await k("public"):{brand:d.brand,plans:d.plans,programs:d.programs.filter(p=>p.active)};s(r)}b=!1,m="Изменения сохранены.",j()}catch(r){if(!y())return;if(r.status===401){D(r.message);return}b=!0,m=r.message;const p=e.querySelector('.office-content > [role="alert"],.office-content > [role="status"]');if(p)p.textContent=m,p.className="error",p.setAttribute("role","alert");else{const f=document.createElement("p");f.className="error",f.setAttribute("role","alert"),f.textContent=m,e.querySelector(".office-content").prepend(f)}h&&(h.disabled=!1)}}try{await q(),j()}catch(c){y()&&D(c.status===401?"":c.message)}}const E=document.querySelector("#app"),me=document.querySelector("#dialog");let g=ie(),O=!1,Q="";const W=(e="Бесплатный пробный урок",t="button-lime")=>`<button class="button ${t}" data-trial>${e} ${o("arrow-right")}</button>`,V=e=>{const t=new URLSearchParams(location.search);e&&t.set("grade",e);const i=t.toString();return l(K("app.html")+(i?"?"+i:""))};function fe(){return`<a class="skip" href="#main-content">К содержанию</a><header class="site-header wrap">
    ${B(g.brand)}
    <nav aria-label="Основное меню"><a href="#programs">Программы</a><a href="#trial">Пробный урок</a><a href="#plans">Тарифы</a></nav>
    <a class="button header-button" href="${V()}">${o("layout-dashboard")} Приложение</a>
  </header>`}function he(e,t){return`<article class="program card-tone-${t%3}">
    <div class="program-top"><span class="level">${l(e.level)}</span><span class="program-icon">${o(e.icon)}</span></div>
    <h3>${l(e.title)}</h3><p>${l(e.description)}</p>
    <div class="subject-list">${e.subjects.map((i,s)=>`<button data-program="${l(e.id)}" data-subject="${s}">${l(i)}</button>`).join("")}</div>
    <button class="button text-button" data-program="${l(e.id)}">На пробный ${o("arrow-right")}</button>
  </article>`}function be(e,t){return`<article class="plan plan-tone-${t}">
    <h3>${l(e.name)}</h3><p>${l(e.description)}</p><p class="price"><strong>${G.format(e.price)} ₽</strong> <span>/ месяц</span></p>
    <ul>${A.map((i,s)=>`<li class="${e.features[s]?"":"excluded"}">${o(e.features[s]?"check":"x")}<span>${l(i)}</span><span class="sr-only">${e.features[s]?" включено":" отсутствует"}</span></li>`).join("")}</ul>
    <button class="button outline" data-plan="${l(e.id)}">Попробовать ${o("arrow-right")}</button>
  </article>`}function X(){const{brand:e,programs:t,plans:i,botName:s,accepting:a}=g,n=S(e);Q=n.key,document.title=e.name+" — ОГЭ, ЕГЭ и школьные предметы";const w=e.headline===le.headline?"Сложное станет <span>понятным.</span>":l(e.headline),m=[8,9,10,11].filter(b=>t.some(y=>y.grades.includes(b)));E.innerHTML=`<div class="school-top">${fe()}
    <main id="main-content" tabindex="-1">
      <section class="hero wrap" aria-labelledby="hero-title">
        <div class="hero-content">
          <p class="school-level">${o("target")} ОГЭ, ЕГЭ и школьные предметы</p>
          <h1 id="hero-title">${w}</h1>
          <p class="hero-copy">${l(e.tagline)}</p>
          <div class="hero-actions">${W()}<button class="button hero-secondary" data-preview>${o("message-circle")} Попробовать бота</button></div>
        </div>
        <div class="hero-art">
          <div class="hero-disc" aria-hidden="true"></div>
          <span class="hero-mark hero-mark-top" aria-hidden="true">${n.emoji}</span>
          <span class="hero-mark hero-mark-bottom" aria-hidden="true">✷</span>
          <img class="mascots" src="${K("tiger-hero.webp")}" alt="Тигр Штрих и геккон летят на большом карандаше" width="900" height="900" fetchpriority="high">
          <button type="button" class="mascot-label" data-preview aria-label="Открыть демо-бота ${l(e.mascot)}">Зови меня ${l(e.mascot)}!</button>
        </div>
      </section>
      ${m.length?`<div class="grade-dock wrap"><h2>В каком ты классе?</h2><nav aria-label="Выбрать класс">${m.map(b=>`<a href="${V(b)}">${b} класс ${o("arrow-up-right")}</a>`).join("")}</nav></div>`:""}
  <div class="school-content">
    <section class="section wrap" id="programs" aria-labelledby="program-title">
      <div class="section-head"><div><h2 id="program-title">Что будем учить?</h2><p>Выбери класс и предмет. Начнём со сложной темы.</p></div></div>
      ${t.length?`<div class="program-grid">${t.map(he).join("")}</div>`:"<p>Школа обновляет список программ.</p>"}
    </section>
    <section class="section wrap" id="trial" aria-labelledby="trial-title">
      <div class="trial-scene">
        <div class="trial-intro"><p class="trial-time">${o("clock")} 30 минут онлайн</p><h2 id="trial-title">Что будет на пробном?</h2><p>Поработаем над одной темой и покажем, в каком порядке готовиться дальше.</p>${W("Выбрать предмет","button-ink")}</div>
        <ol class="trial-route">
          <li><span>1</span><div><strong>Вспомним, что уже знаешь</strong><p>Решим короткую задачу вместе.</p></div></li>
          <li><span>2</span><div><strong>Разберём трудный момент</strong><p>Преподаватель объяснит его на примере.</p></div></li>
          <li><span>3</span><div><strong>Соберём план</strong><p>Запишем, с чего начать и что повторить.</p></div></li>
        </ol>
      </div>
    </section>
    <section class="section wrap" id="plans" aria-labelledby="plans-title">
      <div class="section-head"><div><h2 id="plans-title">Поддержка на выбор</h2><p>После пробного выбери удобный формат занятий.</p></div>${O?"":'<p class="price-note">Пример цен для демо</p>'}</div>
      <div class="plan-grid">${i.map(be).join("")}</div>
    </section>
    <section class="section wrap faq" id="questions" aria-labelledby="questions-title">
      <h2 id="questions-title">Частые вопросы</h2>
      <div><details><summary>Как проходит пробный урок? ${o("chevron-down")}</summary><p>Онлайн, 30 минут. Преподаватель разберёт с учеником тему и предложит план занятий.</p></details>
      <details><summary>Можно выбрать другой предмет? ${o("chevron-down")}</summary><p>Да. Выбери нужный предмет на сайте, в боте или в приложении.</p></details>
      <details><summary>Как записаться школьнику? ${o("chevron-down")}</summary><p>Выбери предмет в боте и отправь ссылку родителю. Запись оформляет родитель или совершеннолетний ученик.</p></details></div>
    </section>
  </div></main></div>
  <footer class="school-footer"><div class="wrap footer">${B(e)}<span>${!O||!a?"Демонстрационная витрина":"8–11 классы"}</span><div>
    <a href="${V()}">Приложение</a><a href="#office">Кабинет школы</a>
    ${s?`<a href="https://t.me/${l(s)}?start=website">Telegram ${o("arrow-up-right")}</a>`:""}</div></div></footer>`,N()}function M(e={}){te(me,g,{...e,live:O&&g.accepting&&!e.preview})}async function z(){const e=location.hash.slice(1);if(e==="office"){S(g.brand),await pe(E,{live:O,catalog:g,onCatalog:t=>{Object.assign(g,t),S(g.brand)}});return}E.querySelector(".hero")||X(),e&&e!=="home"&&document.getElementById(e)?.scrollIntoView(),e==="main-content"&&document.getElementById(e)?.focus({preventScroll:!0}),e==="home"&&window.scrollTo(0,0)}E.addEventListener("click",e=>{const t=e.target.closest("button");t&&("preview"in t.dataset&&M({preview:!0}),"trial"in t.dataset&&M(),"plan"in t.dataset&&M({plan:t.dataset.plan}),"program"in t.dataset&&M({program:t.dataset.program,subject:t.dataset.subject}))});async function ve(){({live:O,catalog:g}=await se()),window.addEventListener("hashchange",z),await z();const e=()=>{S(g.brand).key!==Q&&E.querySelector(".hero")&&X()};window.setInterval(e,6e4),document.addEventListener("visibilitychange",e)}ve();
