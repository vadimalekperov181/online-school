import"./school-design-CVS1plL0.js";import{e as l,i as h,h as X,j as $,s as Z,k as D,a as G,x as j,m as q,l as J,u as P,c as F,w as ee,b as A,r as te,f as W,z as ae,A as le,n as se}from"./student-labels-BHO2lMur.js";const ne={hard:"совсем тяжело",gaps:"есть пробелы",grow:"хочу лучше",exam:"готовлюсь к экзамену"},ie={morning:"утром",after:"после школы",evening:"вечером",weekend:"в выходные"},re={telegram:"Telegram",friends:"Рекомендация",search:"Поиск",social:"Соцсети",video:"Видеокружок",other:"Другое",skip:"Не указано"},x=a=>a?G.format(new Date(a))+" мск":"—",oe=(a,t)=>a.teachers.find(e=>e.login===t)?.name||"—",Y=(a,t)=>t.title||t.subject||a.leads.find(e=>e.id===t.lead_id)?.subject||a.programs.find(e=>e.id===t.program)?.title||t.program,ce=a=>a.name+" · "+a.login,E=a=>{const t=JSON.parse(a.qualification||"{}");return[ne[t.level],ie[t.time],re[t.channel]].filter(Boolean).join(" · ")};function S(a,t,e,s){return e.length?`<div class="crm-table-scroll" tabindex="0" role="region" aria-label="${a}"><table class="crm-table"><caption class="sr-only">${a}</caption>
    <thead><tr>${t.map(i=>`<th scope="col">${i}</th>`).join("")}</tr></thead><tbody>${e.join("")}</tbody></table></div>`:`<p class="empty">${s}</p>`}function K(a){return`<div class="stats">${a.map(([t,e,s])=>`<article><span>${h(s)} ${t}</span><strong>${e}</strong></article>`).join("")}</div>`}function de(a,t,e){const s=a.slots.filter(i=>i.kind==="trial"&&i.program===t.program&&(!i.subject||i.subject===t.subject)&&(i.id===t.slot||!i.lead_id&&i.at>Date.now()));return`<form class="panel edit-form" data-save="lead" data-id="${l(t.id)}">
    <h2 class="wide">${l(t.full_name||t.subject)} · №${l(t.id)}</h2><p class="wide">${l(t.subject)} · ${t.grade} класс${e&&t.requested_at?" · Запрошено "+l(x(t.requested_at)):""}</p>
    ${e&&E(t)?`<p class="wide">${l(E(t))}</p>`:""}
    ${e&&t.plan?`<p class="wide"><strong>${t.plan_requested_at?"Запрос тарифа":"Предпочтительный тариф"}</strong> ${l(a.plans.find(i=>i.id===t.plan)?.name??t.plan)}</p>`:""}
    ${e?`<p class="wide"><strong>Контакт семьи</strong> ${l(t.contact)}</p><label>Преподаватель<select name="teacher">${$("","Выбрать по времени",t.teacher)}${a.teachers.map(i=>$(i.login,i.name,t.teacher)).join("")}</select></label>
    <label>Пробный урок<select name="slot">${$("","Без времени",t.slot)}${s.map(i=>$(i.id,x(i.at)+" · "+i.teacher_name,t.slot)).join("")}</select></label>`:""}
    <label>Статус<select name="status">${Object.entries(D).filter(([i])=>e||["booked","attended",t.status].includes(i)).map(([i,o])=>$(i,o,t.status)).join("")}</select></label>
    <button class="button primary">Сохранить заявку</button>
  </form>`}function ue(a,t,e){const s=e.search.trim().toLowerCase(),i=a.leads.filter(n=>(!e.status||n.status===e.status)&&(!s||[n.id,n.full_name,n.subject,n.contact,n.program_title,E(n)].some(d=>String(d??"").toLowerCase().includes(s)))),o=a.leads.find(n=>n.id===e.lead),p=i.map(n=>`<tr><th scope="row"><button class="button text-button" data-lead="${l(n.id)}">${l(n.full_name||"Заявка №"+n.id)}</button><small>№${l(n.id)}${n.source?" · "+l(Z[n.source]):""}</small></th><td>${l(n.subject)}<small>${n.grade} класс</small></td>
    ${t?`<td>${l(n.contact)}</td><td>${l(oe(a,n.teacher))}</td>`:""}
    <td>${n.slot?l(x(a.slots.find(d=>d.id===n.slot)?.at)):t&&n.requested_at?`<small>Желаемое время</small>${l(x(n.requested_at))}`:"—"}</td><td><span class="crm-tag" data-state="${l(n.status)}">${l(D[n.status])}</span></td></tr>`);return`<div class="office-title"><div><h1>${t?"Заявки школы":"Мои ученики"}</h1><p>Назначения, время и статус занятий</p></div></div>
    ${K([["Заявки",a.leads.length,"users"],["Пробный назначен",a.leads.filter(n=>n.status==="booked").length,"calendar-days"],[t?"Оплачено":"Пробный проведён",a.leads.filter(n=>n.status===(t?"paid":"attended")).length,"check"]])}
    ${o?de(a,o,t):""}
    <form class="crm-filters" data-lead-filter><label>Поиск<input name="search" value="${l(e.search)}" placeholder="Ученик, предмет или номер"></label><label>Статус<select name="status">${$("","Все заявки",e.status)}${Object.entries(D).map(([n,d])=>$(n,d,e.status)).join("")}</select></label><button class="button outline">Найти</button></form>
    ${S("Заявки на пробный",["Ученик","Предмет",...t?["Телефон","Преподаватель"]:[],"Дата и время","Статус"],p,"Заявок пока нет.")}`}function Q(a,t,e=!0){return t.map(s=>{const i=s.kind==="lesson",o=i?s.lesson_status==="done"?"Проведён":"Урок":s.lead_id?"Пробный назначен":"Свободное окно",p=s.lead_id||s.student_lead,n=a.leads.find(d=>d.id===p);return`<tr><th scope="row">${l(x(s.at))}<small>${s.minutes} мин</small></th><td><strong>${l(Y(a,s))}</strong><small>${l(e?s.teacher_name:s.subject)}</small></td>
      <td><span class="crm-tag" data-state="${i?s.lesson_status==="done"?"attended":"booked":s.lead_id?"booked":"new"}">${o}</span>
      ${p?e?`<button class="button text-button" data-lead="${l(p)}">${l(n?.full_name||"№"+p)}</button>`:`<small>${l(n?.full_name||"№"+p)}</small>`:""}
      ${s.attendance_response?`<small>${s.attendance_response==="no"?"Просит связаться":"Подтвердил участие"}</small>`:""}</td>
      <td>${e?`<button class="button outline" data-lesson="${s.id}">Открыть</button>`:s.meeting?`<a class="button outline" href="${l(s.meeting)}" target="_blank" rel="noopener noreferrer">Открыть урок</a>`:"—"}</td></tr>`})}function me(a,t){return`<form class="panel edit-form" data-save="lesson" data-id="${t.id}">
    <h2 class="wide">${l(Y(a,t))}</h2><p class="wide">${l(x(t.at))} · ${l(t.teacher_name)} · ${t.minutes} мин</p>
    ${t.lesson_status!=="done"?`<label>Время (мск)<input type="datetime-local" name="at" value="${new Date(t.at+108e5).toISOString().slice(0,16)}" required></label>`:""}
    <label>Ссылка на урок<input name="meeting" type="url" maxlength="500" value="${l(t.meeting)}" placeholder="https://…"></label>
    ${t.meeting?`<a class="button outline" href="${l(t.meeting)}" target="_blank" rel="noopener noreferrer">Открыть урок ${h("arrow-up-right")}</a>`:""}
    ${t.kind==="lesson"&&t.lesson_status!=="done"?'<label class="line"><input type="checkbox" name="completed"> Отметить проведённым</label>':""}
    <button class="button primary">Сохранить урок</button>
    ${t.at>Date.now()&&t.lesson_status!=="done"?`<button type="button" class="button outline" data-remove="${t.id}">Убрать из расписания</button>`:""}
  </form>`}function pe(a,t){return`<form class="panel edit-form" data-save="slot">
    <h2>Добавить в расписание</h2>
    <label>Преподаватель<select name="teacher" required>${$("","Выберите",t.teacher)}${a.teachers.map(e=>$(e.login,ce(e),t.teacher)).join("")}</select></label>
    <label>Программа<select name="program" required>${a.programs.filter(e=>e.active).map(e=>$(e.id,e.title)).join("")}</select></label>
    <label>Предмет<select name="subject" required></select></label>
    <label>Дата и время (мск)<input type="datetime-local" name="at" required></label>
    <label>Тип<select name="kind" data-lesson-kind>${$("trial","Свободное окно для пробного")}${$("lesson","Учебный урок")}</select></label>
    <div class="wide crm-extra" data-lesson-fields hidden>
      <label>Тема урока<input name="title" maxlength="100"></label>
      <label>Длительность<select name="minutes">${[30,45,60,90].map(e=>$(e,e+" мин",60)).join("")}</select></label>
      <label>Ученик<select name="student">${$("","Без назначения")}${a.leads.filter(e=>e.teacher&&e.status!=="closed").map(e=>`<option value="${l(e.id)}" data-student-teacher="${l(e.teacher)}" data-student-program="${l(e.program)}" data-student-subject="${l(e.subject)}">${l(e.full_name||e.subject)} · №${l(e.id)}</option>`).join("")}</select></label>
    </div>
    <label>Ссылка на урок<input type="url" name="meeting" maxlength="500" placeholder="https://…"></label>
    <button class="button primary">${h("plus")} Добавить</button>
  </form>`}function be(a,t,e){const s=t&&a.slots.find(o=>o.id===e.lesson),i=[...a.slots].filter(o=>(!e.teacher||o.teacher===e.teacher)&&(e.day?X.format(o.at)===e.day:e.period==="all"||(e.period==="past"?o.at<Date.now():o.at>=Date.now()))).sort((o,p)=>o.at-p.at);return`<div class="office-title"><div><h1>${t?"Расписание":"Мои уроки"}</h1><p>${t?"Пробные, учебные уроки и свободные окна":"Назначенные занятия и ссылки на уроки"}</p></div></div>
    ${s?me(a,s):""}
    <form class="crm-filters" data-schedule-filter>
      ${t?`<label>Преподаватель<select name="teacher">${$("","Все преподаватели",e.teacher)}${a.teachers.map(o=>$(o.login,o.name,e.teacher)).join("")}</select></label>`:""}
      <label>Период<select name="period">${$("upcoming","Предстоящие",e.period)}${$("past","Прошедшие",e.period)}${$("all","Все даты",e.period)}</select></label>
      <label>Конкретная дата (мск)<input name="day" type="date" value="${l(e.day)}"></label>
      <button class="button outline">Показать</button>
    </form>
    ${S("Расписание занятий",["Время","Занятие","Статус",t?"Действие":"Ссылка"],Q(a,i,t),"В расписании на этот период пока нет занятий.")}
    ${t?pe(a,e):""}`}function H(a={}){return`<form class="edit-form" data-save="teacher">
    <label>Имя<input name="name" required maxlength="120" value="${l(a.name)}"></label>
    <label>Логин<input name="login" spellcheck="false" required maxlength="32" pattern="[a-z0-9\\-]{1,32}" value="${l(a.login)}" ${a.login?"readonly":""}></label>
    <label>Telegram ID<input name="telegramId" inputmode="numeric" pattern="[0-9]{1,16}" value="${l(a.telegram_id)}" placeholder="Команда /id у бота"></label>
    <label>${a.login?"Новый пароль (по желанию)":"Пароль от 12 символов"}<input name="password" type="password" minlength="12" maxlength="200" autocomplete="new-password" ${a.login?"":"required"}></label>
    <label class="wide">Предметы<input name="subjects" maxlength="250" value="${l(a.subjects)}"></label>
    <label class="wide">О преподавателе<textarea name="bio" maxlength="600" rows="2">${l(a.bio)}</textarea></label>
    <label>Опыт преподавания, лет<input name="experienceYears" type="number" min="0" max="70" value="${l(a.experience_years)}"></label>
    <label class="line"><input type="checkbox" name="publicProfile" ${a.public_profile?"checked":""}> Публиковать имя, предметы, описание и опыт</label>
    ${a.login?"":'<input type="hidden" name="create" value="true">'}
    <button class="button primary">${a.login?"Сохранить преподавателя":"Добавить преподавателя"}</button>
  </form>`}function $e(a,t,e){const s=a.teachers.find(n=>n.login===e.profile),i=a.slots.filter(n=>n.teacher===s?.login&&n.at>=Date.now()).sort((n,d)=>n.at-d.at),o=n=>{const d=a.leads.filter(f=>f.teacher===n&&f.status!=="closed").length,g=a.slots.filter(f=>f.teacher===n&&f.at>=Date.now()&&(f.lead_id||f.kind==="lesson")).length;return[d,g]},p=a.teachers.map(n=>{const[d,g]=o(n.login);return`<tr><th scope="row"><button class="button text-button" data-teacher="${l(n.login)}">${l(n.name)}</button><small>${l(n.login)}</small></th><td>${l(n.subjects||"—")}</td><td>${d}</td><td>${g}</td></tr>`});return`<div class="office-title"><div><h1>Преподаватели</h1><p>Профили, ученики и уроки</p></div></div>
    <details class="panel crm-add"><summary>${h("plus")} Добавить преподавателя</summary>${H()}</details>
    ${S("Преподаватели школы",["Преподаватель","Предметы","Ученики","Будущие уроки"],p,"Добавьте первого преподавателя, чтобы назначать занятия.")}
    ${s?`<section class="panel crm-profile"><div class="office-title"><div><h2>${l(s.name)}</h2><p>${l(s.bio||s.subjects||"Профиль преподавателя")}</p></div><button class="button outline" data-teacher-schedule="${l(s.login)}">Расписание</button></div>
      ${K([["Ученики",o(s.login)[0],"users"],["Будущие уроки",o(s.login)[1],"calendar-days"],["Пробные проведены",a.leads.filter(n=>n.teacher===s.login&&["attended","paid"].includes(n.status)).length,"check"]])}
      ${S("Ближайшие занятия преподавателя",["Время","Занятие","Статус","Действие"],Q(a,i.slice(0,8)),"Предстоящих занятий пока нет.")}
      <details class="panel"><summary>Редактировать профиль и доступ</summary>${H(s)}</details>
    </section>`:""}`}function fe(a){const{draft:t,subscribers:e,history:s}=a.campaign,i=s[0];return`<div class="office-title"><div><h1>Рассылка акций</h1><p>Получатели с подпиской в Telegram</p></div></div>
  <div class="stats"><article><span>${h("users")} Подписчики</span><strong>${e}</strong></article>
    <article><span>${h("calendar-days")} Ежедневно</span><strong>${t.enabled?l(t.sendAt)+" мск":"Пауза"}</strong></article>
    ${i?`<article><span>${h("send")} Последняя отправка</span><strong>${i.sent} / ${i.total}</strong><small>В очереди ${i.pending} · Ошибок ${i.failed} · Пропущено ${i.skipped}</small></article>`:""}</div>
  <form class="panel edit-form" data-save="campaign">
    <label class="wide">Текст сообщения<textarea name="message" maxlength="480" rows="4" required>${l(t.message)}</textarea></label>
    <label class="wide">Фото<input name="photo" value="${l(t.photo)}" maxlength="500" placeholder="HTTPS-ссылка или фото из Telegram">
      <small>Фото также можно прикрепить в Telegram через «Рассылка» → «Текст или фото».</small></label>
    <label>Время (мск)<input type="time" name="sendAt" required value="${l(t.sendAt)}"></label>
    <label>Последний день рассылки<input type="date" name="end" value="${l(t.end)}"></label>
    <label class="wide line"><input type="checkbox" name="includeOffers" ${j(t.includeOffers)}> Добавлять действующие цены из каталога</label>
    <button class="button primary">Сохранить черновик</button>
  </form>
  <section class="panel"><div class="crm-campaign-actions">
    <button class="button outline" data-campaign="preview">Предпросмотр</button>
    <button class="button outline" data-campaign="send" ${!t.message||!e?"disabled":""}>Отправить сегодня</button>
    <button class="button outline" data-campaign="${t.enabled?"pause":"enable"}" ${!t.enabled&&(!t.message||!t.end)?"disabled":""}>${t.enabled?"Приостановить":"Включить ежедневно"}</button>
  </div><div class="crm-campaign-preview" aria-live="polite"></div></section>`}function he(a,t){const e=URL.parse(t.photo||"");a.innerHTML=`${e?.protocol==="https:"?`<img src="${l(e.href)}" alt="Фото для рассылки" loading="lazy">`:t.photo?"<p>Фото прикреплено в Telegram.</p>":""}<p>${l(t.text)}</p><span class="button outline">Записаться на пробный</span>`}const _=a=>G.format(a)+" мск",ge=a=>a.stage||(a.status==="paid"?"active":a.status==="closed"?"closed":"trial"),z={yes:"Будет",no:"Просит связаться",attended:"Посетил",missed:"Пропустил"};function ve(a,t,e){const{student:s,report:i}=a,o=(e.learningSearch??"").toLocaleLowerCase("ru").trim(),p=a.leads.filter(n=>!o||[n.full_name,n.subject,n.id].some(d=>String(d??"").toLocaleLowerCase("ru").includes(o)));return`<div class="office-title"><div><h1>Ученики</h1><p>Обучение, посещения и зафиксированные оплаты</p></div></div>
  <div class="stats">${[["Заявки за 7 дней",i.leads],["Пробных проведено",i.attended],["Оплатили",i.paid.n],["Учатся сейчас",i.active],["Вернулись",i.returns],["Учтено оплат",q.format(i.paid.amount||0)+" ₽"]].map(([n,d])=>`<article><span>${n}</span><strong>${d}</strong></article>`).join("")}</div>
  <form class="crm-filters" data-learning-filter><label>Поиск<input name="learningSearch" value="${l(e.learningSearch)}" placeholder="Ученик или предмет"></label><button class="button outline">Найти</button></form>
  ${p.length?`<div class="crm-table-scroll" tabindex="0" role="region" aria-label="Ученики"><table class="crm-table"><thead><tr><th>Ученик</th><th>Предмет</th><th>Этап</th><th>Тема</th><th>Абонемент</th></tr></thead><tbody>
    ${p.map(n=>`<tr><th scope="row"><button class="button text-button" data-pupil="${l(n.id)}">${l(n.full_name||"Заявка №"+n.id)}</button></th><td>${l(n.subject)}</td><td>${l(J[ge(n)])}${n.plan_requested_at&&n.status==="attended"?" <small>Выбран тариф</small>":""}</td><td>${l(n.topic||"—")}</td><td>${l(n.remaining??"—")}</td></tr>`).join("")}</tbody></table></div>`:'<p class="empty">Ученики появятся после первой заявки.</p>'}
  ${s?we(s,a.plans):""}`}function we(a,t){const{lead:e,info:s,stage:i,payments:o,lessons:p,planRequest:n,trialAt:d,risk:g,next:f}=a,w=t.find(b=>b.id===e.plan);return`<section class="panel crm-profile"><h2>${l(e.full_name||e.subject)}</h2><p>${l(e.subject)} · ${e.grade} класс</p>
    <dl><dt>Статус заявки</dt><dd>${l(D[e.status])}</dd><dt>Контакт семьи</dt><dd>${l(e.contact)}</dd>
      <dt>Пробный урок</dt><dd>${d?l(_(d)):"Время ещё не назначено"}</dd>
      <dt>Получено оплат</dt><dd>${q.format(o.reduce((b,y)=>b+y.amount,0))} ₽</dd>
      ${w?`<dt>Выбранный тариф</dt><dd>${l(w.name)}${n?` · ${q.format(n.price)} ₽ ${n.first_month?"за первый месяц":"в месяц"}`:""}</dd>`:""}
      ${g?`<dt>Риск ухода</dt><dd>${l(g)}</dd>`:""}
      ${f?`<dt>Следующий шаг</dt><dd>${l(f.label)} · ${l(_(f.at))}</dd>`:""}
    </dl>
    <button class="button outline" data-lead="${l(e.id)}">Открыть заявку и расписание</button>
    <form class="edit-form" data-save="pupil" data-id="${l(e.id)}">
      <label>Этап<select name="stage">${Object.entries(J).map(([b,y])=>$(b,y,i)).join("")}</select></label>
      <label>Текущая тема<input name="topic" maxlength="100" value="${l(s?.topic)}"></label>
      <label>Пройдено тем<input type="number" name="completed" min="0" max="1000" value="${s?.completed??0}"></label>
      <label>Всего тем<input type="number" name="total" min="0" max="1000" value="${s?.total??0}"></label>
      <label class="wide">Домашнее задание<textarea name="homework" maxlength="650" rows="3">${l(s?.homework)}</textarea></label>
      <label class="wide">Ссылка на продление<input name="renew" type="url" maxlength="500" value="${l(s?.renew)}" placeholder="https://…"></label>
      <button class="button primary">Сохранить прогресс</button>
    </form>
    <details class="panel"><summary>Учесть оплату</summary>
      <form class="edit-form" data-save="pupil/payment" data-id="${l(e.id)}">
        <input type="hidden" name="key" value="${crypto.randomUUID()}">
        <label>Получено, ₽<input type="number" name="amount" min="1" required></label>
        <label>Занятий в пакете<input type="number" name="credits" min="1" max="300" required></label>
        <label>Действует по<input type="date" name="until" required></label>
        <button class="button primary">Записать полученную оплату</button>
      </form>
      ${o.length?`<ul>${o.map(b=>`<li>${_(b.at)} · ${q.format(b.amount)} ₽ · ${b.credits} занятий · до ${l(b.until_day)}</li>`).join("")}</ul>`:""}
    </details>
    <details class="panel"><summary>Посещения и ответы на напоминания</summary>
      ${p.length?p.slice(0,20).map(b=>`<div class="crm-lesson-attendance"><p>${_(b.at)} · ${l(b.title||b.subject||e.subject)} · ${l(z[b.result]||z[b.response]||"Ожидает отметки")}</p>
        ${b.at<=Date.now()?`<form class="edit-form" data-save="pupil/attendance" data-id="${l(e.id)}"><input type="hidden" name="slot" value="${b.id}">
          <label>Посещение<select name="result">${$("attended","Посетил",b.result)}${$("missed","Пропустил",b.result)}</select></label><button class="button outline">Сохранить</button></form>`:""}</div>`).join(""):"<p>Занятий пока нет.</p>"}
    </details>
  </section>`}function ye(a){const t=a.automation,e=(s,i,o)=>`<fieldset class="wide"><legend>${i}</legend>${o.map((p,n)=>`<label>Через сколько дней<input type="number" min="1" max="90" required name="${s}Days-${n}" value="${p}"></label><label>Сообщение<textarea name="${s}Texts-${n}" rows="2" maxlength="500">${l(t[s+"Texts"][n])}</textarea></label>`).join("")}</fieldset>`;return`<div class="office-title"><div><h1>Напоминания и серии</h1><p>Управление сообщениями ученикам и отчётами</p></div></div>
  <form class="panel edit-form" data-save="automation">
    ${[["reminders","Напоминания об уроках и абонементе"],["summary","Сводка прогресса раз в две недели"],["report","Отчёт по понедельникам"],["trial","Серия после пробного для подписчиков акций"],["return","Серия возврата для подписчиков акций"]].map(([s,i])=>`<label class="wide line"><input type="checkbox" name="${s}" ${j(t[s])}> ${i}</label>`).join("")}
    <label class="wide">Скидка на первый месяц после пробного, %<input type="number" name="trialDiscount" min="0" max="90" required value="${t.trialDiscount??0}"></label>
    ${e("trial","После пробного",t.trialDays??[1,3,7])}
    ${e("return","После паузы",t.returnDays??[3,7,14])}
    <p class="wide">В тексте после пробного можно использовать {преподаватель}, {предмет} и {скидка}. Пустое сообщение пропускается. Серия останавливается после ответа или оплаты.</p>
    <button class="button primary">${h("check")} Сохранить настройки</button>
  </form>`}const je={admin:"Администратор школы",teacher:"Преподаватель"},k={leads:["Заявки","clipboard",ue],pupils:["Ученики","graduation-cap",ve],slots:["Расписание","calendar-days",be],teachers:["Преподаватели","users",$e],catalog:["Услуги и цены","book-open",xe],promotions:["Акции","sparkles",qe],campaign:["Рассылка","send",fe],automation:["Серии","clock",ye],brand:["Оформление","settings-2",_e]};function M(a){return`<div class="learning-head"><header class="site-header wrap office-header">${ee(a.brand,A("app.html"))}<a class="button header-button" href="${A("app.html")}">${h("chevron-left")} Приложение</a>${a.actor?'<button class="button header-button" data-logout>Выйти</button>':""}</header></div>`}function I(a){return`<main class="wrap crm-entrance"><section class="crm-welcome" aria-labelledby="team-title">
    <div><p class="crm-welcome-tag">${h("graduation-cap")} Для команды школы</p><h1 id="team-title">Кабинет школы</h1><p>Заявки, преподаватели и расписание в одном месте.</p></div>
    <img src="${A("tiger-hero.webp")}" alt="" width="900" height="900" fetchpriority="high">
  </section>${a}</main>`}function R(a,t=!0){return`<form class="edit-form" data-save="program" data-id="${l(a.id)}">
    <label>Название<input name="title" value="${l(a.title)}" maxlength="120" required></label>
    <label>Подпись класса<input name="level" value="${l(a.level)}" maxlength="50" required placeholder="8–9 класс"></label>
    <label>Классы через запятую<input name="grades" value="${l(a.grades?.join(", "))}" required placeholder="8, 9"></label>
    <label>Предметы через запятую<input name="subjects" value="${l(a.subjects?.join(", "))}" required></label>
    <label class="wide">Описание<textarea name="description" rows="2" maxlength="250" required>${l(a.description)}</textarea></label>
    ${t?`<label class="line"><input type="checkbox" name="active" ${j(a.active)}> Показывать на витрине и в боте</label>`:""}
    <button class="button primary">${t?"Сохранить программу":"Сохранить черновик"}</button>
  </form>`}function xe(a,t){const e=t?a.programs:a.programs.filter(s=>s.owner===a.actor.login);return`<div class="office-title"><div><h1>${t?"Услуги и цены":"Мои услуги"}</h1><p>${t?"Программы и цены для сайта и бота.":"Добавьте черновик услуги для публикации администратором."}</p></div></div>
    <div class="edit-list">
      <details class="panel"><summary>${h("plus")} Добавить услугу</summary>${R({active:!0},t)}</details>
      ${e.map(s=>!t&&s.active?`<p class="panel">${l(s.title)} · Опубликована</p>`:`<details class="panel"><summary>${l(s.title)} · ${s.active?l(s.level):"Черновик"}</summary>${R(s,t)}</details>`).join("")}
    </div>
    ${t?`<h2 class="office-subtitle">Тарифы</h2><div class="edit-list">${a.plans.map(s=>`<details class="panel"><summary>${l(s.name)} · ${q.format(s.price)} ₽</summary>
    <form class="edit-form" data-save="plan" data-id="${l(s.id)}">
      <label>Название<input name="name" value="${l(s.name)}" maxlength="40" required></label>
      <label>Цена в месяц, ₽<input type="number" min="1" max="1000000" name="price" value="${s.price}" required></label>
      <label class="wide">Описание<input name="description" value="${l(s.description)}" maxlength="120" required></label>
      <fieldset class="wide"><legend>Что входит</legend>${W.map((i,o)=>`<label class="line"><input type="checkbox" name="feature-${o}" ${j(s.features[o])}> ${l(i)}</label>`).join("")}</fieldset>
      <button class="button primary">Сохранить тариф</button>
    </form></details>`).join("")}</div>`:""}`}function qe(a){const t=e=>`<form class="edit-form" data-save="promotion" data-id="${l(e.id)}">
    <label class="wide">Название акции<input name="title" maxlength="80" value="${l(e.title)}" required></label>
    <label class="wide">Условия<textarea name="description" maxlength="250" rows="2" required>${l(e.description)}</textarea></label>
    <label>Начало (мск)<input name="start" type="date" value="${l(e.start)}"></label>
    <label>Окончание (мск)<input name="end" type="date" value="${l(e.end)}"></label>
    <label>Тариф<select name="plan">${$("","Информационная акция",e.plan)}${a.plans.map(s=>$(s.id,s.name,e.plan)).join("")}</select></label>
    <label>Скидка для тарифа, %<input name="discount" type="number" min="0" max="90" value="${l(e.discount??0)}"></label>
    <label class="line"><input type="checkbox" name="firstMonth" ${j(e.firstMonth)}> Скидка на первый месяц</label>
    <label class="line"><input type="checkbox" name="active" ${j(e.active)}> Показывать в период действия</label>
    <button class="button primary">Сохранить акцию</button>
  </form>`;return`<div class="office-title"><div><h1>Акции</h1><p>Даты, условия и скидки на тарифы</p></div></div><div class="edit-list">
    <details class="panel"><summary>${h("plus")} Добавить акцию</summary>${t({active:!0})}</details>
    ${a.promotions.map(e=>`<details class="panel"><summary>${l(e.title)}${e.active?"":" · Скрыта"}</summary>${t(e)}</details>`).join("")}
  </div>`}function _e(a){const t=a.brand;return`<div class="office-title"><div><h1>Оформление</h1><p>Название, тексты и цветовая тема школы</p></div></div>
  <form class="panel edit-form" data-save="brand">
    <label>Название школы<input name="name" maxlength="100" value="${l(t.name)}" required></label>
    <label>Имя маскота<input name="mascot" maxlength="100" value="${l(t.mascot)}" required></label>
    <label class="wide">Заголовок<input name="headline" maxlength="100" value="${l(t.headline)}" required></label>
    <label class="wide">Текст первого экрана<textarea name="tagline" rows="3" maxlength="250" required>${l(t.tagline)}</textarea></label>
    <label>Сезон<select name="season">${Object.entries(ae).map(([e,s])=>$(e,s,t.season)).join("")}</select></label>
    <label>Палитра<select name="palette">${Object.entries(le).map(([e,s])=>$(e,s,t.palette||"auto")).join("")}</select></label>
    <label>Цвет акцента (необязательно)<input name="accent" pattern="#[a-fA-F0-9]{6}" value="${l(t.accent)}" placeholder="#f6cf70"></label>
    <label class="wide">Ссылка на фрагмент занятия<input name="lessonMedia" type="url" maxlength="500" value="${l(t.lessonMedia)}" placeholder="https://…"></label>
    <button class="button primary">Сохранить оформление</button>
  </form>`}function ke(a){const t=new FormData(a),e=Object.fromEntries(t),s=a.dataset.save;if(a.dataset.id&&(e.id=a.dataset.id),s==="slot"&&(e.at=Date.parse(e.at+"+03:00"),e.kind==="trial"&&(e.student="")),s==="program"&&(e.grades=e.grades.split(",").map(i=>Number(i.trim())),e.subjects=e.subjects.split(",").map(i=>i.trim()).filter(Boolean)),["program","promotion"].includes(s)&&(e.active=t.has("active")),s==="promotion"&&(e.firstMonth=t.has("firstMonth")),s==="campaign"&&(e.includeOffers=t.has("includeOffers")),s==="automation"){for(const i of["reminders","summary","report","trial","return"])e[i]=t.has(i);for(const i of["trialTexts","returnTexts","trialDays","returnDays"])e[i]=Array.from({length:3},(o,p)=>t.get(i+"-"+p))}return s==="plan"&&(e.features=W.map((i,o)=>t.has("feature-"+o))),s==="teacher"&&(e.create=t.has("create"),e.publicProfile=t.has("publicProfile")),s==="lesson"&&(e.completed=t.has("completed"),e.at&&(e.at=Date.parse(e.at+"+03:00"))),e}async function De(a,{live:t,catalog:e,telegram:s}){let i,o,p="",n="leads";const d={status:"",search:"",teacher:"",period:"upcoming",day:""};if(P(e.brand),!t){a.innerHTML=M(e)+I(`<section class="panel crm-login-card"><h2>Вход через Telegram</h2><p>Откройте бота и отправьте /admin.</p>${e.botName?`<a class="button primary" href="https://t.me/${l(e.botName)}">${h("send")} Открыть Telegram</a>`:""}</section>`),F();return}const g=(c,r)=>te(c,r,o),f=async()=>{if(i=await g("office"),i.actor.role==="admin"){const c=new Map(i.roster.map(r=>[r.id,r]));i.leads=i.leads.map(r=>({...r,...c.get(r.id)})),d.pupil&&(i.student=await g("pupil/read",{id:d.pupil}))}};function w(c=""){o=void 0,a.innerHTML=M(e)+I(`<form class="panel edit-form crm-login-card" data-login>
      <h2 class="wide">${h("lock-keyhole")} Войти в кабинет</h2>
      <label class="wide">${s?"Логин для отдельной учётной записи":"Логин"}<input name="login" ${s?'placeholder="Для владельца можно оставить пустым"':"required"} autocomplete="username"></label>
      <label class="wide">Пароль<input type="password" name="password" required autocomplete="current-password"></label>
      <p class="wide error" role="alert">${l(c)}</p><button class="button primary">Войти ${h("arrow-right")}</button></form>`),F();const r=a.querySelector("[data-login]");r.onsubmit=async u=>{u.preventDefault(),u.submitter.disabled=!0;try{const m=Object.fromEntries(new FormData(r));s?o=(await g("telegram-login",{...m,initData:s.initData})).accessToken:await g("login",m),await f(),n=i.actor.role==="teacher"?"slots":"leads",b()}catch(m){r.querySelector('[role="alert"]').textContent=m.message,u.submitter.disabled=!1}}}function b(){const c=i.actor.role==="admin",r=c?Object.keys(k):["slots"];r.includes(n)||(n=r[0]),P(i.brand),a.innerHTML=`${M(i)}<main class="wrap office">
      <aside class="office-sidebar">
        <div class="staff"><span>${h("graduation-cap")}</span><div><strong>${l(i.actor.name)}</strong><small>${je[i.actor.role]}</small></div></div>
        <nav aria-label="Разделы кабинета">${r.map(m=>`<button class="button ${m===n?"active":""}" ${m===n?'aria-current="page"':""} data-tab="${m}">${h(k[m][1])} ${k[m][0]}</button>`).join("")}</nav>
      </aside>
      <div class="office-content"><p class="notice crm-message" role="status">${l(p)}</p>
        ${i.canPublish&&["teachers","catalog","promotions","brand"].includes(n)?`<button class="button outline" data-publish>${h("arrow-up-right")} Опубликовать в приложении</button>`:""}
        ${k[n][2](i,c,d)}</div>
      </main>`,F();const u=a.querySelector('[data-save="slot"]');u&&y(u)}function y(c){const r=c.elements.teacher.value,u=i.programs.find(v=>v.id===c.elements.program.value),m=c.elements.subject,L=m.value;m.innerHTML=$("","Выберите предмет","")+(u?.subjects??[]).map(v=>$(v,v,L)).join("");const O=c.elements.student;for(const v of O.querySelectorAll("[data-student-teacher]"))v.disabled=v.hidden=v.dataset.studentTeacher!==r||v.dataset.studentProgram!==u?.id||m.value&&v.dataset.studentSubject!==m.value;O.selectedOptions[0]?.disabled&&(O.value="")}function T(c){if(c.status===401){w(c.message);return}const r=a.querySelector(".crm-message");r&&(r.className="error crm-message",r.setAttribute("role","alert"),r.textContent=c.message)}async function V(c,r,u){u.disabled=!0;try{await g(c,r),c==="slot/remove"&&(d.lesson=null),c==="teacher"&&(d.profile=r.login);try{await f()}catch(m){T(m);return}p="Изменения сохранены.",b()}catch(m){T(m),u.disabled=!1}}if(a.addEventListener("click",async c=>{const r=c.target.closest("button");if(!r)return;const u=r.dataset;try{if("logout"in u){await g("logout",{}),w();return}if("publish"in u){r.disabled=!0;try{p=(await g("publish",{})).changed?"Витрина поставлена на обновление в GitHub Pages.":"Витрина уже показывает актуальный каталог.",b()}finally{r.disabled=!1}return}if(u.campaign){const m=u.campaign;if(m==="preview"){he(a.querySelector(".crm-campaign-preview"),await g("campaign/preview",{}));return}if(m==="send"&&!window.confirm("Поставить сообщение в очередь для подписчиков?")||m==="enable"&&!window.confirm("Включить ежедневную отправку до выбранной даты?"))return;r.disabled=!0;try{m==="send"?p="В очереди получателей: "+(await g("campaign/send",{})).count+".":(await g("campaign/daily",{enabled:m==="enable"}),p=m==="enable"?"Расписание включено.":"Расписание приостановлено."),await f(),b()}finally{r.disabled=!1}return}if(u.tab)await f(),n=u.tab,d.lead=null,d.lesson=null;else if(u.pupil)d.pupil=u.pupil,n="pupils",await f();else if(u.lead)d.lead=u.lead,n="leads";else if(u.lesson)d.lesson=Number(u.lesson),n="slots";else if(u.teacher)d.profile=u.teacher;else if(u.teacherSchedule)d.teacher=u.teacherSchedule,n="slots",d.lesson=null;else if(u.remove){window.confirm("Убрать занятие? Связанная заявка сохранится.")&&await V("slot/remove",{id:Number(u.remove),cancel:!0},r);return}else return;p="",b(),u.tab&&a.querySelector('[data-tab="'+n+'"]')?.focus()}catch(m){T(m)}}),a.addEventListener("submit",c=>{const r=c.target;r.dataset.save?(c.preventDefault(),V(r.dataset.save,ke(r),c.submitter)):r.matches("[data-lead-filter],[data-schedule-filter],[data-learning-filter]")&&(c.preventDefault(),Object.assign(d,Object.fromEntries(new FormData(r))),b())}),a.addEventListener("change",c=>{const r=c.target.form;if(c.target.matches("[data-lesson-kind]")){const u=c.target.value==="lesson",m=a.querySelector("[data-lesson-fields]");m.hidden=!u,m.querySelector('[name="title"]').required=u}r?.dataset.save==="slot"&&["teacher","program","subject"].includes(c.target.name)&&y(r)}),s)w();else try{await f(),i.actor.role==="teacher"&&(n="slots"),b()}catch(c){w(c.status===401?"":c.message)}}const C=window.Telegram?.WebApp,U=new URLSearchParams(location.search).get("from")==="telegram",{live:B,catalog:N}=await se();C?.initData&&C.ready();!B&&N.backend&&!U?location.replace(new URL("/crm.html",N.backend).href):await De(document.querySelector("#crm"),{live:B,catalog:N,telegram:U?{initData:C?.initData??""}:null});
