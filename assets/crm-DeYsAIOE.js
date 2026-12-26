import"./school-design-CVS1plL0.js";import{e as s,i as p,c as B,o as m,d as P,s as O,f as W,a as F,p as D,w as G,b as L,r as J,g as M,h as K,j as Q,m as X,k as E,l as Y}from"./public-catalog-CWGfB7Vg.js";const q=e=>e?W.format(new Date(e))+" мск":"—",Z=(e,a)=>e.teachers.find(t=>t.login===a)?.name||"—",R=(e,a)=>a.title||e.programs.find(t=>t.id===a.program)?.title||a.program,ee=e=>e.name+" · "+e.login;function x(e,a,t,l){return t.length?`<div class="crm-table-scroll" tabindex="0" role="region" aria-label="${e}"><table class="crm-table"><caption class="sr-only">${e}</caption>
    <thead><tr>${a.map(i=>`<th scope="col">${i}</th>`).join("")}</tr></thead><tbody>${t.join("")}</tbody></table></div>`:`<p class="empty">${l}</p>`}function U(e){return`<div class="stats">${e.map(([a,t,l])=>`<article><span>${p(l)} ${a}</span><strong>${t}</strong></article>`).join("")}</div>`}function te(e,a,t){const l=e.slots.filter(i=>i.kind==="trial"&&i.program===a.program&&(i.id===a.slot||!i.lead_id&&i.at>Date.now()));return`<form class="panel edit-form" data-save="lead" data-id="${s(a.id)}">
    <h2 class="wide">${s(a.subject)} · ${a.grade} класс · №${s(a.id)}</h2>
    ${t?`<p class="wide"><strong>Контакт семьи</strong> ${s(a.contact)}</p><label>Преподаватель<select name="teacher">${m("","Выбрать по времени",a.teacher)}${e.teachers.map(i=>m(i.login,i.name,a.teacher)).join("")}</select></label>
    <label>Пробный урок<select name="slot">${m("","Без времени",a.slot)}${l.map(i=>m(i.id,q(i.at)+" · "+i.teacher_name,a.slot)).join("")}</select></label>`:""}
    <label>Статус<select name="status">${Object.entries(O).filter(([i])=>t||["booked","attended",a.status].includes(i)).map(([i,r])=>m(i,r,a.status)).join("")}</select></label>
    <button class="button primary">Сохранить заявку</button>
  </form>`}function ae(e,a,t){const l=t.search.trim().toLowerCase(),i=e.leads.filter(n=>(!t.status||n.status===t.status)&&(!l||[n.id,n.subject,n.contact,n.program_title].some(u=>String(u??"").toLowerCase().includes(l)))),r=e.leads.find(n=>n.id===t.lead),$=i.map(n=>`<tr><th scope="row"><button class="button text-button" data-lead="${s(n.id)}">${s(n.subject)} · ${n.grade} кл.</button><small>№${s(n.id)}${n.source?" · "+s(P[n.source]):""}</small></th>
    ${a?`<td>${s(n.contact)}</td><td>${s(Z(e,n.teacher))}</td>`:""}
    <td>${s(q(e.slots.find(u=>u.id===n.slot)?.at))}</td><td><span class="crm-tag" data-state="${s(n.status)}">${s(O[n.status])}</span></td></tr>`);return`<div class="office-title"><div><h1>${a?"Заявки школы":"Мои ученики"}</h1><p>Назначения, время и статус занятий</p></div></div>
    ${U([["Заявки",e.leads.length,"users"],["Пробный назначен",e.leads.filter(n=>n.status==="booked").length,"calendar-days"],[a?"Оплачено":"Пробный проведён",e.leads.filter(n=>n.status===(a?"paid":"attended")).length,"check"]])}
    ${r?te(e,r,a):""}
    <form class="crm-filters" data-lead-filter><label>Поиск<input name="search" value="${s(t.search)}" placeholder="Предмет или номер"></label><label>Статус<select name="status">${m("","Все заявки",t.status)}${Object.entries(O).map(([n,u])=>m(n,u,t.status)).join("")}</select></label><button class="button outline">Найти</button></form>
    ${x("Заявки на пробный",["Предмет",...a?["Контакт","Преподаватель"]:[],"Пробный","Статус"],$,"Заявок пока нет.")}`}function z(e,a){return a.map(t=>{const l=t.kind==="lesson",i=l?t.lesson_status==="done"?"Проведён":"Урок":t.lead_id?"Пробный назначен":"Свободное окно",r=t.lead_id||t.student_lead;return`<tr><th scope="row">${s(q(t.at))}<small>${t.minutes} мин</small></th><td><strong>${s(R(e,t))}</strong><small>${s(t.teacher_name)}</small></td>
      <td><span class="crm-tag" data-state="${l?t.lesson_status==="done"?"attended":"booked":t.lead_id?"booked":"new"}">${i}</span>
      ${r?`<button class="button text-button" data-lead="${s(r)}">№${s(r)}</button>`:""}</td>
      <td><button class="button outline" data-lesson="${t.id}">Открыть</button></td></tr>`})}function le(e,a){return`<form class="panel edit-form" data-save="lesson" data-id="${a.id}">
    <h2 class="wide">${s(R(e,a))}</h2><p class="wide">${s(q(a.at))} · ${s(a.teacher_name)} · ${a.minutes} мин</p>
    ${a.lesson_status!=="done"?`<label>Время (мск)<input type="datetime-local" name="at" value="${new Date(a.at+108e5).toISOString().slice(0,16)}" required></label>`:""}
    <label>Ссылка на урок<input name="meeting" type="url" maxlength="500" value="${s(a.meeting)}" placeholder="https://…"></label>
    ${a.meeting?`<a class="button outline" href="${s(a.meeting)}" target="_blank" rel="noopener noreferrer">Открыть урок ${p("arrow-up-right")}</a>`:""}
    ${a.kind==="lesson"&&a.lesson_status!=="done"?'<label class="line"><input type="checkbox" name="completed"> Отметить проведённым</label>':""}
    <button class="button primary">Сохранить урок</button>
    ${a.lead_id?"":`<button type="button" class="button outline" data-remove="${a.id}">Убрать из расписания</button>`}
  </form>`}function se(e,a,t){return`<form class="panel edit-form" data-save="slot">
    <h2>Добавить в расписание</h2>
    ${a?`<label>Преподаватель<select name="teacher" required>${m("","Выберите",t.teacher)}${e.teachers.map(l=>m(l.login,ee(l),t.teacher)).join("")}</select></label>`:""}
    <label>Программа<select name="program" required>${e.programs.filter(l=>l.active).map(l=>m(l.id,l.title)).join("")}</select></label>
    <label>Дата и время (мск)<input type="datetime-local" name="at" required></label>
    <label>Тип<select name="kind" data-lesson-kind>${m("trial","Свободное окно для пробного")}${m("lesson","Учебный урок")}</select></label>
    <div class="wide crm-extra" data-lesson-fields hidden>
      <label>Тема урока<input name="title" maxlength="100"></label>
      <label>Длительность<select name="minutes">${[30,45,60,90].map(l=>m(l,l+" мин",60)).join("")}</select></label>
      <label>Ученик<select name="student">${m("","Без назначения")}${e.leads.filter(l=>l.teacher&&l.status!=="closed").map(l=>`<option value="${s(l.id)}" data-student-teacher="${s(l.teacher)}" data-student-program="${s(l.program)}">${s(l.subject)} · №${s(l.id)}</option>`).join("")}</select></label>
    </div>
    <label>Ссылка на урок<input type="url" name="meeting" maxlength="500" placeholder="https://…"></label>
    <button class="button primary">${p("plus")} Добавить</button>
  </form>`}function ne(e,a,t){const l=e.slots.find(r=>r.id===t.lesson),i=[...e.slots].filter(r=>(!t.teacher||r.teacher===t.teacher)&&(t.day?B.format(r.at)===t.day:t.period==="all"||(t.period==="past"?r.at<Date.now():r.at>=Date.now()))).sort((r,$)=>r.at-$.at);return`<div class="office-title"><div><h1>Расписание</h1><p>Пробные, учебные уроки и свободные окна</p></div></div>
    ${l?le(e,l):""}
    <form class="crm-filters" data-schedule-filter>
      ${a?`<label>Преподаватель<select name="teacher">${m("","Все преподаватели",t.teacher)}${e.teachers.map(r=>m(r.login,r.name,t.teacher)).join("")}</select></label>`:""}
      <label>Период<select name="period">${m("upcoming","Предстоящие",t.period)}${m("past","Прошедшие",t.period)}${m("all","Все даты",t.period)}</select></label>
      <label>Конкретная дата (мск)<input name="day" type="date" value="${s(t.day)}"></label>
      <button class="button outline">Показать</button>
    </form>
    ${x("Расписание занятий",["Время","Занятие","Статус","Действие"],z(e,i),"В расписании на этот период пока нет занятий.")}
    ${se(e,a,t)}`}function V(e={}){return`<form class="edit-form" data-save="teacher">
    <label>Имя<input name="name" required maxlength="120" value="${s(e.name)}"></label>
    <label>Логин<input name="login" spellcheck="false" required maxlength="32" pattern="[a-z0-9\\-]{1,32}" value="${s(e.login)}" ${e.login?"readonly":""}></label>
    <label>Telegram ID<input name="telegramId" inputmode="numeric" pattern="[0-9]{1,16}" value="${s(e.telegram_id)}" placeholder="Команда /id у бота"></label>
    <label>${e.login?"Новый пароль (по желанию)":"Пароль от 12 символов"}<input name="password" type="password" minlength="12" maxlength="200" autocomplete="new-password" ${e.login?"":"required"}></label>
    <label class="wide">Предметы<input name="subjects" maxlength="250" value="${s(e.subjects)}"></label>
    <label class="wide">О преподавателе<textarea name="bio" maxlength="600" rows="2">${s(e.bio)}</textarea></label>
    ${e.login?"":'<input type="hidden" name="create" value="true">'}
    <button class="button primary">${e.login?"Сохранить преподавателя":"Добавить преподавателя"}</button>
  </form>`}function ie(e,a,t){const l=e.teachers.find(n=>n.login===t.profile),i=e.slots.filter(n=>n.teacher===l?.login&&n.at>=Date.now()).sort((n,u)=>n.at-u.at),r=n=>{const u=e.leads.filter(h=>h.teacher===n&&h.status!=="closed").length,f=e.slots.filter(h=>h.teacher===n&&h.at>=Date.now()&&(h.lead_id||h.kind==="lesson")).length;return[u,f]},$=e.teachers.map(n=>{const[u,f]=r(n.login);return`<tr><th scope="row"><button class="button text-button" data-teacher="${s(n.login)}">${s(n.name)}</button><small>${s(n.login)}</small></th><td>${s(n.subjects||"—")}</td><td>${u}</td><td>${f}</td></tr>`});return`<div class="office-title"><div><h1>Преподаватели</h1><p>Профили, ученики и уроки</p></div></div>
    <details class="panel crm-add"><summary>${p("plus")} Добавить преподавателя</summary>${V()}</details>
    ${x("Преподаватели школы",["Преподаватель","Предметы","Ученики","Будущие уроки"],$,"Добавьте первого преподавателя, чтобы назначать занятия.")}
    ${l?`<section class="panel crm-profile"><div class="office-title"><div><h2>${s(l.name)}</h2><p>${s(l.bio||l.subjects||"Профиль преподавателя")}</p></div><button class="button outline" data-teacher-schedule="${s(l.login)}">Расписание</button></div>
      ${U([["Ученики",r(l.login)[0],"users"],["Будущие уроки",r(l.login)[1],"calendar-days"],["Пробные проведены",e.leads.filter(n=>n.teacher===l.login&&["attended","paid"].includes(n.status)).length,"check"]])}
      ${x("Ближайшие занятия преподавателя",["Время","Занятие","Статус","Действие"],z(e,i.slice(0,8)),"Предстоящих занятий пока нет.")}
      <details class="panel"><summary>Редактировать профиль и доступ</summary>${V(l)}</details>
    </section>`:""}`}const re={admin:"Администратор школы",teacher:"Преподаватель"},j={leads:["Заявки","clipboard",ae],slots:["Расписание","calendar-days",ne],teachers:["Преподаватели","users",ie],catalog:["Услуги и цены","book-open",oe],promotions:["Акции","sparkles",ce],brand:["Оформление","settings-2",de]};function _(e){return`<div class="learning-head"><header class="site-header wrap office-header">${G(e.brand,L("./"))}<a class="button header-button" href="${L("./")}">${p("chevron-left")} На витрину</a>${e.actor?'<button class="button header-button" data-logout>Выйти</button>':""}</header></div>`}function C(e){return`<main class="wrap crm-entrance"><section class="crm-welcome" aria-labelledby="team-title">
    <div><p class="crm-welcome-tag">${p("graduation-cap")} Для команды школы</p><h1 id="team-title">Кабинет школы</h1><p>Заявки, преподаватели и расписание в одном месте.</p></div>
    <img src="${L("tiger-hero.webp")}" alt="" width="900" height="900" fetchpriority="high">
  </section>${e}</main>`}function A(e,a=!0){return`<form class="edit-form" data-save="program" data-id="${s(e.id)}">
    <label>Название<input name="title" value="${s(e.title)}" maxlength="120" required></label>
    <label>Подпись класса<input name="level" value="${s(e.level)}" maxlength="50" required placeholder="8–9 класс"></label>
    <label>Классы через запятую<input name="grades" value="${s(e.grades?.join(", "))}" required placeholder="8, 9"></label>
    <label>Предметы через запятую<input name="subjects" value="${s(e.subjects?.join(", "))}" required></label>
    <label class="wide">Описание<textarea name="description" rows="2" maxlength="250" required>${s(e.description)}</textarea></label>
    ${a?`<label class="line"><input type="checkbox" name="active" ${E(e.active)}> Показывать на витрине и в боте</label>`:""}
    <button class="button primary">${a?"Сохранить программу":"Сохранить черновик"}</button>
  </form>`}function oe(e,a){const t=a?e.programs:e.programs.filter(l=>l.owner===e.actor.login);return`<div class="office-title"><div><h1>${a?"Услуги и цены":"Мои услуги"}</h1><p>${a?"Программы и цены для сайта и бота.":"Добавьте черновик услуги для публикации администратором."}</p></div></div>
    <div class="edit-list">
      <details class="panel"><summary>${p("plus")} Добавить услугу</summary>${A({active:!0},a)}</details>
      ${t.map(l=>!a&&l.active?`<p class="panel">${s(l.title)} · Опубликована</p>`:`<details class="panel"><summary>${s(l.title)} · ${l.active?s(l.level):"Черновик"}</summary>${A(l,a)}</details>`).join("")}
    </div>
    ${a?`<h2 class="office-subtitle">Тарифы</h2><div class="edit-list">${e.plans.map(l=>`<details class="panel"><summary>${s(l.name)} · ${X.format(l.price)} ₽</summary>
    <form class="edit-form" data-save="plan" data-id="${s(l.id)}">
      <label>Название<input name="name" value="${s(l.name)}" maxlength="40" required></label>
      <label>Цена в месяц, ₽<input type="number" min="1" max="1000000" name="price" value="${l.price}" required></label>
      <label class="wide">Описание<input name="description" value="${s(l.description)}" maxlength="120" required></label>
      <fieldset class="wide"><legend>Что входит</legend>${M.map((i,r)=>`<label class="line"><input type="checkbox" name="feature-${r}" ${E(l.features[r])}> ${s(i)}</label>`).join("")}</fieldset>
      <button class="button primary">Сохранить тариф</button>
    </form></details>`).join("")}</div>`:""}`}function ce(e){const a=t=>`<form class="edit-form" data-save="promotion" data-id="${s(t.id)}">
    <label class="wide">Название акции<input name="title" maxlength="80" value="${s(t.title)}" required></label>
    <label class="wide">Условия<textarea name="description" maxlength="250" rows="2" required>${s(t.description)}</textarea></label>
    <label>Начало (мск)<input name="start" type="date" value="${s(t.start)}"></label>
    <label>Окончание (мск)<input name="end" type="date" value="${s(t.end)}"></label>
    <label>Тариф<select name="plan">${m("","Информационная акция",t.plan)}${e.plans.map(l=>m(l.id,l.name,t.plan)).join("")}</select></label>
    <label>Скидка для тарифа, %<input name="discount" type="number" min="0" max="90" value="${s(t.discount??0)}"></label>
    <label class="line"><input type="checkbox" name="active" ${E(t.active)}> Показывать в период действия</label>
    <button class="button primary">Сохранить акцию</button>
  </form>`;return`<div class="office-title"><div><h1>Акции</h1><p>Даты, условия и скидки на тарифы</p></div></div><div class="edit-list">
    <details class="panel"><summary>${p("plus")} Добавить акцию</summary>${a({active:!0})}</details>
    ${e.promotions.map(t=>`<details class="panel"><summary>${s(t.title)}${t.active?"":" · Скрыта"}</summary>${a(t)}</details>`).join("")}
  </div>`}function de(e){const a=e.brand;return`<div class="office-title"><div><h1>Оформление</h1><p>Название, тексты и цветовая тема школы</p></div></div>
  <form class="panel edit-form" data-save="brand">
    <label>Название школы<input name="name" maxlength="100" value="${s(a.name)}" required></label>
    <label>Имя маскота<input name="mascot" maxlength="100" value="${s(a.mascot)}" required></label>
    <label class="wide">Заголовок<input name="headline" maxlength="100" value="${s(a.headline)}" required></label>
    <label class="wide">Текст первого экрана<textarea name="tagline" rows="3" maxlength="250" required>${s(a.tagline)}</textarea></label>
    <label>Сезон<select name="season">${Object.entries(K).map(([t,l])=>m(t,l,a.season)).join("")}</select></label>
    <label>Палитра<select name="palette">${Object.entries(Q).map(([t,l])=>m(t,l,a.palette||"auto")).join("")}</select></label>
    <label>Цвет акцента (необязательно)<input name="accent" pattern="#[a-fA-F0-9]{6}" value="${s(a.accent)}" placeholder="#f6cf70"></label>
    <button class="button primary">Сохранить оформление</button>
  </form>`}function ue(e){const a=new FormData(e),t=Object.fromEntries(a),l=e.dataset.save;return e.dataset.id&&(t.id=e.dataset.id),l==="slot"&&(t.at=Date.parse(t.at+"+03:00"),t.kind==="trial"&&(t.student="")),l==="program"&&(t.grades=t.grades.split(",").map(i=>Number(i.trim())),t.subjects=t.subjects.split(",").map(i=>i.trim()).filter(Boolean)),["program","promotion"].includes(l)&&(t.active=a.has("active")),l==="plan"&&(t.features=M.map((i,r)=>a.has("feature-"+r))),l==="teacher"&&(t.create=a.has("create")),l==="lesson"&&(t.completed=a.has("completed"),t.at&&(t.at=Date.parse(t.at+"+03:00"))),t}async function me(e,{live:a,catalog:t,telegram:l}){let i,r,$="",n="leads";const u={status:"",search:"",teacher:"",period:"upcoming",day:""};if(F(t.brand),!a){e.innerHTML=_(t)+C(`<section class="panel crm-login-card"><h2>Вход через Telegram</h2><p>Откройте бота и отправьте /admin.</p>${t.botName?`<a class="button primary" href="https://t.me/${s(t.botName)}">${p("send")} Открыть Telegram</a>`:""}</section>`),D();return}const f=(d,c)=>J(d,c,r),h=async()=>{i=await f("office")};function v(d=""){r=void 0,e.innerHTML=_(t)+C(`<form class="panel edit-form crm-login-card" data-login>
      <h2 class="wide">${p("lock-keyhole")} Войти в кабинет</h2>
      <label class="wide">${l?"Логин для отдельной учётной записи":"Логин"}<input name="login" ${l?'placeholder="Для владельца можно оставить пустым"':"required"} autocomplete="username"></label>
      <label class="wide">Пароль<input type="password" name="password" required autocomplete="current-password"></label>
      <p class="wide error" role="alert">${s(d)}</p><button class="button primary">Войти ${p("arrow-right")}</button></form>`),D();const c=e.querySelector("[data-login]");c.onsubmit=async o=>{o.preventDefault(),o.submitter.disabled=!0;try{const b=Object.fromEntries(new FormData(c));l?r=(await f("telegram-login",{...b,initData:l.initData})).accessToken:await f("login",b),await h(),n=i.actor.role==="teacher"?"slots":"leads",g()}catch(b){c.querySelector('[role="alert"]').textContent=b.message,o.submitter.disabled=!1}}}function g(){const d=i.actor.role==="admin",c=d?Object.keys(j):["slots","leads","catalog"];c.includes(n)||(n=c[0]),F(i.brand),e.innerHTML=`${_(i)}<main class="wrap office">
      <aside class="office-sidebar">
        <div class="staff"><span>${p("graduation-cap")}</span><div><strong>${s(i.actor.name)}</strong><small>${re[i.actor.role]}</small></div></div>
        <nav aria-label="Разделы кабинета">${c.map(o=>`<button class="button ${o===n?"active":""}" ${o===n?'aria-current="page"':""} data-tab="${o}">${p(j[o][1])} ${!d&&o==="catalog"?"Мои услуги":j[o][0]}</button>`).join("")}</nav>
      </aside>
      <div class="office-content"><p class="notice crm-message" role="status">${s($)}</p>
        ${j[n][2](i,d,u)}</div>
      </main>`,D()}function k(d){if(d.status===401){v(d.message);return}const c=e.querySelector(".crm-message");c&&(c.className="error crm-message",c.setAttribute("role","alert"),c.textContent=d.message)}async function N(d,c,o){o.disabled=!0;try{await f(d,c),d==="slot/remove"&&(u.lesson=null),d==="teacher"&&(u.profile=c.login);try{await h()}catch(b){k(b);return}$="Изменения сохранены.",g()}catch(b){k(b),o.disabled=!1}}if(e.addEventListener("click",async d=>{const c=d.target.closest("button");if(!c)return;const o=c.dataset;try{if("logout"in o){await f("logout",{}),v();return}if(o.tab)await h(),n=o.tab,u.lead=null,u.lesson=null;else if(o.lead)u.lead=o.lead,n="leads";else if(o.lesson)u.lesson=Number(o.lesson),n="slots";else if(o.teacher)u.profile=o.teacher;else if(o.teacherSchedule)u.teacher=o.teacherSchedule,n="slots",u.lesson=null;else if(o.remove){window.confirm("Убрать это время из расписания?")&&await N("slot/remove",{id:Number(o.remove)},c);return}else return;$="",g(),o.tab&&e.querySelector('[data-tab="'+n+'"]')?.focus()}catch(b){k(b)}}),e.addEventListener("submit",d=>{const c=d.target;c.dataset.save?(d.preventDefault(),N(c.dataset.save,ue(c),d.submitter)):c.matches("[data-lead-filter],[data-schedule-filter]")&&(d.preventDefault(),Object.assign(u,Object.fromEntries(new FormData(c))),g())}),e.addEventListener("change",d=>{const c=d.target.form;if(d.target.matches("[data-lesson-kind]")){const o=d.target.value==="lesson",b=e.querySelector("[data-lesson-fields]");b.hidden=!o,b.querySelector('[name="title"]').required=o}if(c?.dataset.save==="slot"){const o=c.elements.teacher?.value??i.actor.login,b=c.elements.program.value,w=c.elements.student;for(const y of w.querySelectorAll("[data-student-teacher]"))y.disabled=y.hidden=y.dataset.studentTeacher!==o||y.dataset.studentProgram!==b;w.selectedOptions[0]?.disabled&&(w.value="")}}),l)v();else try{await h(),i.actor.role==="teacher"&&(n="slots"),g()}catch(d){v(d.status===401?"":d.message)}}const T=window.Telegram?.WebApp,I=new URLSearchParams(location.search).get("from")==="telegram",{live:H,catalog:S}=await Y();T?.initData&&T.ready();!H&&S.backend&&!I?location.replace(new URL("/crm.html",S.backend).href):await me(document.querySelector("#crm"),{live:H,catalog:S,telegram:I?{initData:T?.initData??""}:null});
