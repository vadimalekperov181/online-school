import{l as m,a as w,w as v,b as o,i as d,e as f,p as $,o as y}from"./preview-Cyihdcur.js";const r=document.querySelector("#school-app"),s=new URLSearchParams(location.search),{live:S,catalog:u}=await m(),{brand:n,programs:q,accepting:k,botName:p}=u,b=[8,9,10,11].filter(e=>q.some(t=>t.grades.includes(e)));let i=b.includes(Number(s.get("grade")))?Number(s.get("grade")):null;w(n);document.title="Приложение · "+n.name;r.innerHTML=`<div class="learning-head"><header class="wrap site-header">${v(n,o("./"))}<a class="button header-button" href="${o("./")}">${d("chevron-left")} На сайт</a></header></div>
  <div class="learning-layout wrap">
    <div class="learning-intro">
      <div class="learning-poster"><h1>Твой первый урок</h1><p>Выбери класс, предмет и удобное время.</p><img src="${o("tiger-hero.webp")}" alt="" width="900" height="900"></div>
      <section class="practice" aria-labelledby="practice-title">
        <h2 id="practice-title">Разминка по математике</h2><p>Какое число подходит вместо x?</p><p class="equation" aria-label="Три умножить на икс минус два равно пятнадцати">3(x − 2) = 15</p>
        <div class="practice-choices">${[3,5,7].map(e=>`<button class="button" data-answer="${e}" aria-pressed="false">${e}</button>`).join("")}</div>
        <p class="practice-result" role="status"></p>
      </section>
    </div>
    <section class="learning-booking" aria-labelledby="booking-title">
      <h2 id="booking-title">Подбери программу</h2>
      <div class="learning-grades" role="group" aria-label="Класс">${b.map(e=>`<button class="button" data-grade="${e}" aria-pressed="${e===i}">${e} класс</button>`).join("")}</div>
      <div id="app-wizard"></div>
      ${p?`<a class="button outline open-in-telegram" href="https://t.me/${f(p)}?start=app">${d("send")} Открыть чат в Telegram</a>`:""}
    </section>
  </div>`;$();const A=document.querySelector("#app-wizard"),h=()=>y(A,u,{embedded:!0,live:S&&k,grade:i});h();const g=window.Telegram?.WebApp;g?.initData&&g.ready();r.addEventListener("click",e=>{const t=e.target.closest("button");if(t){if(t.dataset.grade){i=Number(t.dataset.grade),s.set("grade",i),history.replaceState(null,"","?"+s.toString());for(const a of r.querySelectorAll("[data-grade]"))a.setAttribute("aria-pressed",String(a===t));h()}if(t.dataset.answer){const a=t.dataset.answer==="7";for(const l of r.querySelectorAll("[data-answer]"))l.setAttribute("aria-pressed",String(l===t));const c=r.querySelector(".practice-result");c.textContent=a?"Да! Делим 15 на 3 и прибавляем 2. Получается 7.":"Попробуй ещё. Для начала раздели обе части на 3.",c.dataset.correct=String(a)}}});
