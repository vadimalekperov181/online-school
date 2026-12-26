import"./school-design-CVS1plL0.js";import{l as y,a as w,w as $,b as c,i as d,e as g,p as v,r as k,s as S}from"./public-catalog-ByTO4sge.js";import{r as q,b as j,o as T}from"./booking-CLn0TUpW.js";const n=document.querySelector("#school-app"),t=new URLSearchParams(location.search),{live:u,catalog:i}=await y(),{brand:p,programs:x,accepting:A,botName:b}=i,h=[8,9,10,11].filter(e=>x.some(a=>a.grades.includes(e)));let l=h.includes(Number(t.get("grade")))?Number(t.get("grade")):null;w(p);document.title="Приложение · "+p.name;n.innerHTML=`<div class="learning-head"><header class="wrap site-header">${$(p,c("./"))}<a class="button header-button" href="${c("./")}">${d("chevron-left")} На сайт</a></header></div>
  <div class="learning-layout wrap">
    <div class="learning-intro">
      <div class="learning-poster"><h1>Твой первый урок</h1><p>Выбери класс, предмет и удобное время.</p><img src="${c("tiger-hero.webp")}" alt="" width="900" height="900"></div>
      <section class="practice" aria-labelledby="practice-title">
        <h2 id="practice-title">Разминка по математике</h2><p>Какое число подходит вместо x?</p><p class="equation" aria-label="Три умножить на икс минус два равно пятнадцати">3(x − 2) = 15</p>
        <div class="practice-choices">${[3,5,7].map(e=>`<button class="button" data-answer="${e}" aria-pressed="false">${e}</button>`).join("")}</div>
        <p class="practice-result" role="status"></p>
      </section>
    </div>
    <section class="learning-booking" aria-labelledby="booking-title">
      <h2 id="booking-title">Подбери программу</h2>
      <div class="learning-grades" role="group" aria-label="Класс">${h.map(e=>`<button class="button" data-grade="${e}" aria-pressed="${e===l}">${e} класс</button>`).join("")}</div>
      <div id="app-wizard"></div>
      <button class="button outline open-in-telegram" data-my-booking>${d("calendar-days")} Моя запись</button>
      ${b?`<a class="button outline open-in-telegram" href="https://t.me/${g(b)}?start=app">${d("send")} Открыть чат в Telegram</a>`:""}
      <div class="my-booking" role="status"></div>
    </section>
  </div>`;v();const L=document.querySelector("#app-wizard");function f(){if(!u&&i.backend){const e=new URL("/app.html",i.backend);e.search=t.toString(),window.location.replace(e.href);return}T(L,i,{embedded:!0,live:u&&A,grade:l,program:t.get("program"),subject:t.has("subject")?t.get("subject"):void 0,plan:t.get("plan"),handoff:t.get("parent")})}f();const m=window.Telegram?.WebApp;m?.initData&&m.ready();n.addEventListener("click",async e=>{const a=e.target.closest("button");if(a){if(a.dataset.grade){l=Number(a.dataset.grade),t.set("grade",l),t.delete("program"),t.delete("subject"),t.delete("parent"),history.replaceState(null,"","?"+t.toString());for(const r of n.querySelectorAll("[data-grade]"))r.setAttribute("aria-pressed",String(r===a));f()}if(a.dataset.answer){const r=a.dataset.answer==="7";for(const o of n.querySelectorAll("[data-answer]"))o.setAttribute("aria-pressed",String(o===a));const s=n.querySelector(".practice-result");s.textContent=r?"Да! Делим 15 на 3 и прибавляем 2. Получается 7.":"Попробуй ещё. Для начала раздели обе части на 3.",s.dataset.correct=String(r)}if("myBooking"in a.dataset){const r=n.querySelector(".my-booking");a.disabled=!0;try{const s=localStorage.getItem(q);if(!s){r.textContent="На этом устройстве пока нет записей. Если записывались в боте, проверьте /my.";return}const o=await k("booking/status",{key:s});r.innerHTML=`<p><strong>№${g(o.id)} · ${g(S[o.status])}</strong></p>${j(o.booking,o.subject)}`}catch(s){r.textContent=s.message}finally{a.disabled=!1}}}});
