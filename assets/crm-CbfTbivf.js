import"./school-design-CVS1plL0.js";import{e as l,i as h,c as z,o as m,d as B,s as O,f as P,a as N,p as D,w as W,b as F,r as G,g as H,h as J,j as K,m as Q,k as T,l as X}from"./public-catalog-ByTO4sge.js";const q=e=>e?P.format(new Date(e))+" мск":"—",Y=(e,a)=>e.teachers.find(t=>t.login===a)?.name||"—",M=(e,a)=>a.title||e.programs.find(t=>t.id===a.program)?.title||a.program,Z=e=>e.name+" · "+e.login;function x(e,a,t,s){return t.length?`<div class="crm-table-scroll" tabindex="0" role="region" aria-label="${e}"><table class="crm-table"><caption class="sr-only">${e}</caption>
    <thead><tr>${a.map(i=>`<th scope="col">${i}</th>`).join("")}</tr></thead><tbody>${t.join("")}</tbody></table></div>`:`<p class="empty">${s}</p>`}function R(e){return`<div class="stats">${e.map(([a,t,s])=>`<article><span>${h(s)} ${a}</span><strong>${t}</strong></article>`).join("")}</div>`}function ee(e,a,t){const s=e.slots.filter(i=>i.kind==="trial"&&i.program===a.program&&(i.id===a.slot||!i.lead_id&&i.at>Date.now()));return`<form class="panel edit-form" data-save="lead" data-id="${l(a.id)}">
    <h2 class="wide">${l(a.subject)} · ${a.grade} класс · №${l(a.id)}</h2>
    ${t?`<p class="wide"><strong>Контакт семьи</strong> ${l(a.contact)}</p><label>Преподаватель<select name="teacher">${m("","Выбрать по времени",a.teacher)}${e.teachers.map(i=>m(i.login,i.name,a.teacher)).join("")}</select></label>
    <label>Пробный урок<select name="slot">${m("","Без времени",a.slot)}${s.map(i=>m(i.id,q(i.at)+" · "+i.teacher_name,a.slot)).join("")}</select></label>`:""}
    <label>Статус<select name="status">${Object.entries(O).filter(([i])=>t||["booked","attended",a.status].includes(i)).map(([i,r])=>m(i,r,a.status)).join("")}</select></label>
    <button class="button primary">Сохранить заявку</button>
  </form>`}function te(e,a,t){const s=t.search.trim().toLowerCase(),i=e.leads.filter(n=>(!t.status||n.status===t.status)&&(!s||[n.id,n.subject,n.contact,n.program_title].some(u=>String(u??"").toLowerCase().includes(s)))),r=e.leads.find(n=>n.id===t.lead),f=i.map(n=>`<tr><th scope="row"><button class="button text-button" data-lead="${l(n.id)}">${l(n.subject)} · ${n.grade} кл.</button><small>№${l(n.id)}${n.source?" · "+l(B[n.source]):""}</small></th>
    ${a?`<td>${l(n.contact)}</td><td>${l(Y(e,n.teacher))}</td>`:""}
    <td>${l(q(e.slots.find(u=>u.id===n.slot)?.at))}</td><td><span class="crm-tag" data-state="${l(n.status)}">${l(O[n.status])}</span></td></tr>`);return`<div class="office-title"><div><h1>${a?"Заявки школы":"Мои ученики"}</h1><p>Назначения, время и статус занятий</p></div></div>
    ${R([["Заявки",e.leads.length,"users"],["Пробный назначен",e.leads.filter(n=>n.status==="booked").length,"calendar-days"],[a?"Оплачено":"Пробный проведён",e.leads.filter(n=>n.status===(a?"paid":"attended")).length,"check"]])}
    ${r?ee(e,r,a):""}
    <form class="crm-filters" data-lead-filter><label>Поиск<input name="search" value="${l(t.search)}" placeholder="Предмет или номер"></label><label>Статус<select name="status">${m("","Все заявки",t.status)}${Object.entries(O).map(([n,u])=>m(n,u,t.status)).join("")}</select></label><button class="button outline">Найти</button></form>
    ${x("Заявки на пробный",["Предмет",...a?["Контакт","Преподаватель"]:[],"Пробный","Статус"],f,"Заявок пока нет.")}`}function U(e,a){return a.map(t=>{const s=t.kind==="lesson",i=s?t.lesson_status==="done"?"Проведён":"Урок":t.lead_id?"Пробный назначен":"Свободное окно",r=t.lead_id||t.student_lead;return`<tr><th scope="row">${l(q(t.at))}<small>${t.minutes} мин</small></th><td><strong>${l(M(e,t))}</strong><small>${l(t.teacher_name)}</small></td>
      <td><span class="crm-tag" data-state="${s?t.lesson_status==="done"?"attended":"booked":t.lead_id?"booked":"new"}">${i}</span>
      ${r?`<button class="button text-button" data-lead="${l(r)}">№${l(r)}</button>`:""}</td>
      <td><button class="button outline" data-lesson="${t.id}">Открыть</button></td></tr>`})}function ae(e,a){return`<form class="panel edit-form" data-save="lesson" data-id="${a.id}">
    <h2 class="wide">${l(M(e,a))}</h2><p class="wide">${l(q(a.at))} · ${l(a.teacher_name)} · ${a.minutes} мин</p>
    ${a.lesson_status!=="done"?`<label>Время (мск)<input type="datetime-local" name="at" value="${new Date(a.at+108e5).toISOString().slice(0,16)}" required></label>`:""}
    <label>Ссылка на урок<input name="meeting" type="url" maxlength="500" value="${l(a.meeting)}" placeholder="https://…"></label>
    ${a.meeting?`<a class="button outline" href="${l(a.meeting)}" target="_blank" rel="noopener noreferrer">Открыть урок ${h("arrow-up-right")}</a>`:""}
    ${a.kind==="lesson"&&a.lesson_status!=="done"?'<label class="line"><input type="checkbox" name="completed"> Отметить проведённым</label>':""}
    <button class="button primary">Сохранить урок</button>
    ${a.lead_id?"":`<button type="button" class="button outline" data-remove="${a.id}">Убрать из расписания</button>`}
  </form>`}function se(e,a,t){return`<form class="panel edit-form" data-save="slot">
    <h2>Добавить в расписание</h2>
    ${a?`<label>Преподаватель<select name="teacher" required>${m("","Выберите",t.teacher)}${e.teachers.map(s=>m(s.login,Z(s),t.teacher)).join("")}</select></label>`:""}
    <label>Программа<select name="program" required>${e.programs.filter(s=>s.active).map(s=>m(s.id,s.title)).join("")}</select></label>
    <label>Дата и время (мск)<input type="datetime-local" name="at" required></label>
    <label>Тип<select name="kind" data-lesson-kind>${m("trial","Свободное окно для пробного")}${m("lesson","Учебный урок")}</select></label>
    <div class="wide crm-extra" data-lesson-fields hidden>
      <label>Тема урока<input name="title" maxlength="100"></label>
      <label>Длительность<select name="minutes">${[30,45,60,90].map(s=>m(s,s+" мин",60)).join("")}</select></label>
      <label>Ученик<select name="student">${m("","Без назначения")}${e.leads.filter(s=>s.teacher&&s.status!=="closed").map(s=>`<option value="${l(s.id)}" data-student-teacher="${l(s.teacher)}" data-student-program="${l(s.program)}">${l(s.subject)} · №${l(s.id)}</option>`).join("")}</select></label>
    </div>
    <label>Ссылка на урок<input type="url" name="meeting" maxlength="500" placeholder="https://…"></label>
    <button class="button primary">${h("plus")} Добавить</button>
  </form>`}function le(e,a,t){const s=e.slots.find(r=>r.id===t.lesson),i=[...e.slots].filter(r=>(!t.teacher||r.teacher===t.teacher)&&(t.day?z.format(r.at)===t.day:t.period==="all"||(t.period==="past"?r.at<Date.now():r.at>=Date.now()))).sort((r,f)=>r.at-f.at);return`<div class="office-title"><div><h1>Расписание</h1><p>Пробные, учебные уроки и свободные окна</p></div></div>
    ${s?ae(e,s):""}
    <form class="crm-filters" data-schedule-filter>
      ${a?`<label>Преподаватель<select name="teacher">${m("","Все преподаватели",t.teacher)}${e.teachers.map(r=>m(r.login,r.name,t.teacher)).join("")}</select></label>`:""}
      <label>Период<select name="period">${m("upcoming","Предстоящие",t.period)}${m("past","Прошедшие",t.period)}${m("all","Все даты",t.period)}</select></label>
      <label>Конкретная дата (мск)<input name="day" type="date" value="${l(t.day)}"></label>
      <button class="button outline">Показать</button>
    </form>
    ${x("Расписание занятий",["Время","Занятие","Статус","Действие"],U(e,i),"В расписании на этот период пока нет занятий.")}
    ${se(e,a,t)}`}function V(e={}){return`<form class="edit-form" data-save="teacher">
    <label>Имя<input name="name" required maxlength="120" value="${l(e.name)}"></label>
    <label>Логин<input name="login" spellcheck="false" required maxlength="32" pattern="[a-z0-9\\-]{1,32}" value="${l(e.login)}" ${e.login?"readonly":""}></label>
    <label>Telegram ID<input name="telegramId" inputmode="numeric" pattern="[0-9]{1,16}" value="${l(e.telegram_id)}" placeholder="Команда /id у бота"></label>
    <label>${e.login?"Новый пароль (по желанию)":"Пароль от 12 символов"}<input name="password" type="password" minlength="12" maxlength="200" autocomplete="new-password" ${e.login?"":"required"}></label>
    <label class="wide">Предметы<input name="subjects" maxlength="250" value="${l(e.subjects)}"></label>
    <label class="wide">О преподавателе<textarea name="bio" maxlength="600" rows="2">${l(e.bio)}</textarea></label>
    ${e.login?"":'<input type="hidden" name="create" value="true">'}
    <button class="button primary">${e.login?"Сохранить преподавателя":"Добавить преподавателя"}</button>
  </form>`}function ne(e,a,t){const s=e.teachers.find(n=>n.login===t.profile),i=e.slots.filter(n=>n.teacher===s?.login&&n.at>=Date.now()).sort((n,u)=>n.at-u.at),r=n=>{const u=e.leads.filter(p=>p.teacher===n&&p.status!=="closed").length,$=e.slots.filter(p=>p.teacher===n&&p.at>=Date.now()&&(p.lead_id||p.kind==="lesson")).length;return[u,$]},f=e.teachers.map(n=>{const[u,$]=r(n.login);return`<tr><th scope="row"><button class="button text-button" data-teacher="${l(n.login)}">${l(n.name)}</button><small>${l(n.login)}</small></th><td>${l(n.subjects||"—")}</td><td>${u}</td><td>${$}</td></tr>`});return`<div class="office-title"><div><h1>Преподаватели</h1><p>Профили, ученики и уроки</p></div></div>
    <details class="panel crm-add"><summary>${h("plus")} Добавить преподавателя</summary>${V()}</details>
    ${x("Преподаватели школы",["Преподаватель","Предметы","Ученики","Будущие уроки"],f,"Добавьте первого преподавателя, чтобы назначать занятия.")}
    ${s?`<section class="panel crm-profile"><div class="office-title"><div><h2>${l(s.name)}</h2><p>${l(s.bio||s.subjects||"Профиль преподавателя")}</p></div><button class="button outline" data-teacher-schedule="${l(s.login)}">Расписание</button></div>
      ${R([["Ученики",r(s.login)[0],"users"],["Будущие уроки",r(s.login)[1],"calendar-days"],["Пробные проведены",e.leads.filter(n=>n.teacher===s.login&&["attended","paid"].includes(n.status)).length,"check"]])}
      ${x("Ближайшие занятия преподавателя",["Время","Занятие","Статус","Действие"],U(e,i.slice(0,8)),"Предстоящих занятий пока нет.")}
      <details class="panel"><summary>Редактировать профиль и доступ</summary>${V(s)}</details>
    </section>`:""}`}const ie={admin:"Администратор школы",teacher:"Преподаватель"},j={leads:["Заявки","clipboard",te],slots:["Расписание","calendar-days",le],teachers:["Преподаватели","users",ne],catalog:["Услуги и цены","book-open",re],promotions:["Акции","sparkles",oe],brand:["Оформление","settings-2",ce]};function _(e){return`<div class="learning-head"><header class="site-header wrap office-header">${W(e.brand,F("./"))}<a class="button header-button" href="${F("./")}">${h("chevron-left")} На витрину</a>${e.actor?'<button class="button header-button" data-logout>Выйти</button>':""}</header></div>`}function C(e,a=!0){return`<form class="edit-form" data-save="program" data-id="${l(e.id)}">
    <label>Название<input name="title" value="${l(e.title)}" maxlength="120" required></label>
    <label>Подпись класса<input name="level" value="${l(e.level)}" maxlength="50" required placeholder="8–9 класс"></label>
    <label>Классы через запятую<input name="grades" value="${l(e.grades?.join(", "))}" required placeholder="8, 9"></label>
    <label>Предметы через запятую<input name="subjects" value="${l(e.subjects?.join(", "))}" required></label>
    <label class="wide">Описание<textarea name="description" rows="2" maxlength="250" required>${l(e.description)}</textarea></label>
    ${a?`<label class="line"><input type="checkbox" name="active" ${T(e.active)}> Показывать на витрине и в боте</label>`:""}
    <button class="button primary">${a?"Сохранить программу":"Сохранить черновик"}</button>
  </form>`}function re(e,a){const t=a?e.programs:e.programs.filter(s=>s.owner===e.actor.login);return`<div class="office-title"><div><h1>${a?"Услуги и цены":"Мои услуги"}</h1><p>${a?"Программы и цены для сайта и бота.":"Добавьте черновик услуги для публикации администратором."}</p></div></div>
    <div class="edit-list">
      <details class="panel"><summary>${h("plus")} Добавить услугу</summary>${C({active:!0},a)}</details>
      ${t.map(s=>!a&&s.active?`<p class="panel">${l(s.title)} · Опубликована</p>`:`<details class="panel"><summary>${l(s.title)} · ${s.active?l(s.level):"Черновик"}</summary>${C(s,a)}</details>`).join("")}
    </div>
    ${a?`<h2 class="office-subtitle">Тарифы</h2><div class="edit-list">${e.plans.map(s=>`<details class="panel"><summary>${l(s.name)} · ${Q.format(s.price)} ₽</summary>
    <form class="edit-form" data-save="plan" data-id="${l(s.id)}">
      <label>Название<input name="name" value="${l(s.name)}" maxlength="40" required></label>
      <label>Цена в месяц, ₽<input type="number" min="1" max="1000000" name="price" value="${s.price}" required></label>
      <label class="wide">Описание<input name="description" value="${l(s.description)}" maxlength="120" required></label>
      <fieldset class="wide"><legend>Что входит</legend>${H.map((i,r)=>`<label class="line"><input type="checkbox" name="feature-${r}" ${T(s.features[r])}> ${l(i)}</label>`).join("")}</fieldset>
      <button class="button primary">Сохранить тариф</button>
    </form></details>`).join("")}</div>`:""}`}function oe(e){const a=t=>`<form class="edit-form" data-save="promotion" data-id="${l(t.id)}">
    <label class="wide">Название акции<input name="title" maxlength="80" value="${l(t.title)}" required></label>
    <label class="wide">Условия<textarea name="description" maxlength="250" rows="2" required>${l(t.description)}</textarea></label>
    <label>Начало (мск)<input name="start" type="date" value="${l(t.start)}"></label>
    <label>Окончание (мск)<input name="end" type="date" value="${l(t.end)}"></label>
    <label>Тариф<select name="plan">${m("","Информационная акция",t.plan)}${e.plans.map(s=>m(s.id,s.name,t.plan)).join("")}</select></label>
    <label>Скидка для тарифа, %<input name="discount" type="number" min="0" max="90" value="${l(t.discount??0)}"></label>
    <label class="line"><input type="checkbox" name="active" ${T(t.active)}> Показывать в период действия</label>
    <button class="button primary">Сохранить акцию</button>
  </form>`;return`<div class="office-title"><div><h1>Акции</h1><p>Даты, условия и скидки на тарифы</p></div></div><div class="edit-list">
    <details class="panel"><summary>${h("plus")} Добавить акцию</summary>${a({active:!0})}</details>
    ${e.promotions.map(t=>`<details class="panel"><summary>${l(t.title)}${t.active?"":" · Скрыта"}</summary>${a(t)}</details>`).join("")}
  </div>`}function ce(e){const a=e.brand;return`<div class="office-title"><div><h1>Оформление</h1><p>Название, тексты и цветовая тема школы</p></div></div>
  <form class="panel edit-form" data-save="brand">
    <label>Название школы<input name="name" maxlength="100" value="${l(a.name)}" required></label>
    <label>Имя маскота<input name="mascot" maxlength="100" value="${l(a.mascot)}" required></label>
    <label class="wide">Заголовок<input name="headline" maxlength="100" value="${l(a.headline)}" required></label>
    <label class="wide">Текст первого экрана<textarea name="tagline" rows="3" maxlength="250" required>${l(a.tagline)}</textarea></label>
    <label>Сезон<select name="season">${Object.entries(J).map(([t,s])=>m(t,s,a.season)).join("")}</select></label>
    <label>Палитра<select name="palette">${Object.entries(K).map(([t,s])=>m(t,s,a.palette||"auto")).join("")}</select></label>
    <label>Цвет акцента (необязательно)<input name="accent" pattern="#[a-fA-F0-9]{6}" value="${l(a.accent)}" placeholder="#f6cf70"></label>
    <button class="button primary">Сохранить оформление</button>
  </form>`}function de(e){const a=new FormData(e),t=Object.fromEntries(a),s=e.dataset.save;return e.dataset.id&&(t.id=e.dataset.id),s==="slot"&&(t.at=Date.parse(t.at+"+03:00"),t.kind==="trial"&&(t.student="")),s==="program"&&(t.grades=t.grades.split(",").map(i=>Number(i.trim())),t.subjects=t.subjects.split(",").map(i=>i.trim()).filter(Boolean)),["program","promotion"].includes(s)&&(t.active=a.has("active")),s==="plan"&&(t.features=H.map((i,r)=>a.has("feature-"+r))),s==="teacher"&&(t.create=a.has("create")),s==="lesson"&&(t.completed=a.has("completed"),t.at&&(t.at=Date.parse(t.at+"+03:00"))),t}async function ue(e,{live:a,catalog:t,telegram:s}){let i,r,f="",n="leads";const u={status:"",search:"",teacher:"",period:"upcoming",day:""};if(N(t.brand),!a){e.innerHTML=`${_(t)}<main class="wrap login"><div class="panel"><h1>Кабинет школы</h1><p>Войдите через команду /admin в Telegram.</p>${t.botName?`<a class="button primary" href="https://t.me/${l(t.botName)}">Открыть Telegram</a>`:""}</div></main>`,D();return}const $=(d,c)=>G(d,c,r),p=async()=>{i=await $("office")};function v(d=""){r=void 0,e.innerHTML=`${_(t)}<main class="wrap login"><form class="panel edit-form" data-login>
      <h1 class="wide">Кабинет школы</h1><p class="wide">Заявки, преподаватели и расписание</p>
      <label class="wide">${s?"Логин для отдельной учётной записи":"Логин"}<input name="login" ${s?'placeholder="Для владельца можно оставить пустым"':"required"} autocomplete="username"></label>
      <label class="wide">Пароль<input type="password" name="password" required autocomplete="current-password"></label>
      <p class="wide error" role="alert">${l(d)}</p><button class="button primary">Войти</button></form></main>`,D();const c=e.querySelector("[data-login]");c.onsubmit=async o=>{o.preventDefault(),o.submitter.disabled=!0;try{const b=Object.fromEntries(new FormData(c));s?r=(await $("telegram-login",{...b,initData:s.initData})).accessToken:await $("login",b),await p(),n=i.actor.role==="teacher"?"slots":"leads",g()}catch(b){c.querySelector('[role="alert"]').textContent=b.message,o.submitter.disabled=!1}}}function g(){const d=i.actor.role==="admin",c=d?Object.keys(j):["slots","leads","catalog"];c.includes(n)||(n=c[0]),N(i.brand),e.innerHTML=`${_(i)}<main class="wrap office">
      <aside class="office-sidebar">
        <div class="staff"><span>${h("graduation-cap")}</span><div><strong>${l(i.actor.name)}</strong><small>${ie[i.actor.role]}</small></div></div>
        <nav aria-label="Разделы кабинета">${c.map(o=>`<button class="button ${o===n?"active":""}" ${o===n?'aria-current="page"':""} data-tab="${o}">${h(j[o][1])} ${!d&&o==="catalog"?"Мои услуги":j[o][0]}</button>`).join("")}</nav>
      </aside>
      <div class="office-content"><p class="notice crm-message" role="status">${l(f)}</p>
        ${j[n][2](i,d,u)}</div>
      </main>`,D()}function k(d){if(d.status===401){v(d.message);return}const c=e.querySelector(".crm-message");c&&(c.className="error crm-message",c.setAttribute("role","alert"),c.textContent=d.message)}async function E(d,c,o){o.disabled=!0;try{await $(d,c),d==="slot/remove"&&(u.lesson=null),d==="teacher"&&(u.profile=c.login);try{await p()}catch(b){k(b);return}f="Изменения сохранены.",g()}catch(b){k(b),o.disabled=!1}}if(e.addEventListener("click",async d=>{const c=d.target.closest("button");if(!c)return;const o=c.dataset;try{if("logout"in o){await $("logout",{}),v();return}if(o.tab)await p(),n=o.tab,u.lead=null,u.lesson=null;else if(o.lead)u.lead=o.lead,n="leads";else if(o.lesson)u.lesson=Number(o.lesson),n="slots";else if(o.teacher)u.profile=o.teacher;else if(o.teacherSchedule)u.teacher=o.teacherSchedule,n="slots",u.lesson=null;else if(o.remove){window.confirm("Убрать это время из расписания?")&&await E("slot/remove",{id:Number(o.remove)},c);return}else return;f="",g(),o.tab&&e.querySelector('[data-tab="'+n+'"]')?.focus()}catch(b){k(b)}}),e.addEventListener("submit",d=>{const c=d.target;c.dataset.save?(d.preventDefault(),E(c.dataset.save,de(c),d.submitter)):c.matches("[data-lead-filter],[data-schedule-filter]")&&(d.preventDefault(),Object.assign(u,Object.fromEntries(new FormData(c))),g())}),e.addEventListener("change",d=>{const c=d.target.form;if(d.target.matches("[data-lesson-kind]")){const o=d.target.value==="lesson",b=e.querySelector("[data-lesson-fields]");b.hidden=!o,b.querySelector('[name="title"]').required=o}if(c?.dataset.save==="slot"){const o=c.elements.teacher?.value??i.actor.login,b=c.elements.program.value,w=c.elements.student;for(const y of w.querySelectorAll("[data-student-teacher]"))y.disabled=y.hidden=y.dataset.studentTeacher!==o||y.dataset.studentProgram!==b;w.selectedOptions[0]?.disabled&&(w.value="")}}),s)v();else try{await p(),i.actor.role==="teacher"&&(n="slots"),g()}catch(d){v(d.status===401?"":d.message)}}const L=window.Telegram?.WebApp,A=new URLSearchParams(location.search).get("from")==="telegram",{live:I,catalog:S}=await X();L?.initData&&L.ready();!I&&S.backend&&!A?location.replace(new URL("/crm.html",S.backend).href):await ue(document.querySelector("#crm"),{live:I,catalog:S,telegram:A?{initData:L?.initData??""}:null});
