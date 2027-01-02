import { currentPromotions,features,money,offerDate,planOffer,trialPlanOffer,yearUnit } from '../shared/catalog.mjs';
import { asset,esc,icon,paintIcons } from './ui.js';

const exercises=[
  {label:'Математика',prompt:'Какое число подходит вместо x?',equation:'3(x − 2) = 15',
    options:['3','5','7'],correct:2,hint:'Раздели обе части на 3. Получится x − 2 = 5. Как найти x?',
    explanation:'Верно! После деления на 3 получаем x − 2 = 5. Прибавляем 2 к обеим частям и получаем 7.'},
  {label:'Русский язык',prompt:'В какой фразе нужна запятая?',options:['На улице шёл снег','Я заметил что пошёл снег','Снег тихо падал на крыши'],
    correct:1,hint:'Найди фразу с двумя грамматическими основами. Где начинается вторая часть?',
    explanation:'Верно! «Я заметил, что пошёл снег». Запятая отделяет часть «что пошёл снег».'},
  {label:'Логика',prompt:'Какое число продолжает ряд?',equation:'2 · 6 · 12 · 20 · ?',
    options:['26','28','30'],correct:2,hint:'Посмотри, на сколько увеличивается каждое следующее число. Первые три прибавления — 4, 6 и 8.',
    explanation:'Верно! Прибавляем по очереди 4, 6, 8 и 10. Последнее число в ряду — 30.'}
];

const faq=[
  ['Сколько стоит пробный урок?','Пробный урок бесплатный и длится 30 минут. На нём преподаватель разберёт с учеником задачу и предложит план занятий.'],
  ['Что делать, если ребёнок отстаёт по предмету?','При записи выберите предмет. На пробном преподаватель поможет найти тему, с которой начались трудности, и подскажет, что повторить в первую очередь.'],
  ['С какого класса можно записаться?','Актуальные классы и предметы перечислены в разделе «Программы подготовки». Начинать можно с одной темы или с подготовки к экзамену.'],
  ['Можно ли записаться самостоятельно?','Ученик до 18 лет может выбрать предмет и отправить ссылку родителю. Запись оформляет родитель или совершеннолетний ученик.'],
  ['Где узнать время и имя преподавателя?','После выбора окна данные появятся в подтверждении. Если заявка отправлена через бота, её статус также доступен через кнопку «Моя запись» и команду /my.'],
  ['Что делать, если свободное время не подходит?','Выберите вариант «Подберите время для меня» при записи. Школа свяжется с вами и предложит другое время. Расписание указано по Москве.'],
  ['Как сравнить форматы занятий?','В разделе «Тарифы» указаны цены за месяц и состав каждого формата. Подходящий вариант можно обсудить на пробном.']
];

export function miniContent(catalog) {
  const {brand,programs,plans,teachers=[]}=catalog;
  const promos=currentPromotions(catalog.promotions);
  return `<div class="wrap mini-story">
    <section class="mini-section practice-workshop" id="practice" aria-labelledby="practice-title">
      <header class="mini-section-title"><div><h2 id="practice-title">Разминка со Штрихом</h2><p>Выбери тему, проверь ответ и посмотри, как решается задача.</p></div><p class="practice-count" data-practice-count>Решено 0 из 3</p></header>
      <div class="practice-tabs" role="group" aria-label="Тема разминки">${exercises.map((item,index)=>`<button class="button" type="button" data-practice-topic="${index}" aria-pressed="${index===0}">${item.label}</button>`).join('')}</div>
      <div class="practice-exercise"></div><p class="practice-result" role="status" aria-live="polite"></p>
    </section>

    <section class="mini-section shtrikh-panel" aria-labelledby="shtrikh-title">
      <div class="shtrikh-notes" aria-hidden="true"><span class="shtrikh-star">✦</span><span class="shtrikh-formula">x = 7</span><span class="shtrikh-check">✓</span><img src="${asset('tiger-hero.webp')}" alt="" width="900" height="900" loading="lazy"></div>
      <div class="shtrikh-copy"><h2 id="shtrikh-title">${esc(brand.mascot)} объясняет по шагам</h2><blockquote>Если задача не поддаётся, найди место, где стало непонятно. С него и начнём.</blockquote><p>Напишите, для какого класса и предмета вы ищете занятия. ${esc(brand.mascot)} предложит программу и ответит на вопросы о пробном уроке, ценах и расписании.</p><button class="button button-lime" data-assistant>${icon('message-circle')} Задать вопрос</button></div>
    </section>

    <section class="mini-section progress-panel" id="results" aria-labelledby="mini-results-title">
      <header class="mini-section-title"><div><h2 id="mini-results-title">Как увидеть результат</h2><p>Оцениваем прогресс по тому, какие задания ученик уже может решить самостоятельно.</p></div></header>
      <ol class="mini-progress-list">
        <li><span aria-hidden="true">${icon('target')}</span><div><h3>На пробном</h3><p>Определяем, какие темы уже понятны. Разбираем одну ошибку и выбираем, что повторить первым.</p></div></li>
        <li><span aria-hidden="true">${icon('book-open')}</span><div><h3>Во время занятий</h3><p>Возвращаемся к похожим задачам и проверяем, получается ли решать их без подсказок.</p></div></li>
        <li><span aria-hidden="true">${icon('clipboard-check')}</span><div><h3>Перед экзаменом</h3><p>Сравниваем пробные варианты и смотрим, какие типы заданий ещё стоит повторить.</p></div></li>
      </ol>
    </section>

    ${programs.length?`<section class="mini-section mini-programs" id="programs" aria-labelledby="mini-programs-title">
      <header class="mini-section-title"><div><h2 id="mini-programs-title">Программы подготовки</h2><p>Выберите направление. На пробном начнём с одной темы по вашему предмету.</p></div></header>
      <div class="mini-card-grid">${programs.map((program,index)=>`<article class="mini-card mini-program-card mini-tone-${index%3}">
        <div class="mini-card-top"><span>${esc(program.level)}</span>${icon(program.icon)}</div><h3>${esc(program.title)}</h3><p>${esc(program.description)}</p>
        <ul class="mini-subjects" aria-label="Предметы">${program.subjects.map((subject,number)=>`<li><button class="button" data-start-program="${esc(program.id)}" data-start-subject="${number}" aria-label="${esc(subject)}, ${esc(program.level)}">${esc(subject)}</button></li>`).join('')}</ul>
      </article>`).join('')}</div>
    </section>`:''}

    <section class="mini-section mini-teachers" aria-labelledby="mini-teachers-title">
      <header class="mini-section-title"><div><h2 id="mini-teachers-title">Преподаватели</h2><p>На пробном занятии узнайте, как преподаватель объясняет сложные темы и какой темп предлагает ученику.</p></div></header>
      ${teachers.length?`<div class="mini-card-grid">${teachers.map(teacher=>`<article class="mini-card mini-teacher-card">${icon('graduation-cap')}<div><h3>${esc(teacher.name)}</h3><p>${esc(teacher.subjects)}${teacher.experienceYears==null?'':` · Стаж ${teacher.experienceYears} ${yearUnit(teacher.experienceYears)}`}</p>${teacher.bio?`<p>${esc(teacher.bio)}</p>`:''}</div></article>`).join('')}</div>`:
        `<div class="mini-teacher-note">${icon('graduation-cap')}<div><h3>Знакомство на первом уроке</h3><p>Имя преподавателя видно при выборе свободного времени. На уроке можно спросить об опыте подготовки и обсудить, как будут проверять прогресс.</p></div></div>`}
    </section>

    ${plans.length?`<section class="mini-section mini-plans" id="plans" aria-labelledby="mini-plans-title">
      <header class="mini-section-title"><div><h2 id="mini-plans-title">Тарифы</h2><p>Сравните, сколько поддержки получит ученик. Пробный урок бесплатный при любом формате.</p></div></header>
      ${promos.length?`<ul class="mini-promotions" aria-label="Действующие акции">${promos.map(promo=>`<li><strong>${esc(promo.title)}</strong><p>${esc(promo.description)}${promo.end?' До '+offerDate(promo.end)+' включительно.':''}</p></li>`).join('')}</ul>`:''}
      <div class="mini-card-grid">${plans.map((plan,index)=>{
        const {promo,price}=planOffer(plan,promos);
        const trial=trialPlanOffer(plan,promos,catalog.trialDiscount ?? 0);
        const botName=/^[A-Za-z0-9_]{5,32}$/.test(catalog.botName ?? '') ? catalog.botName : '';
        return `<article class="mini-card mini-plan-card mini-tone-${index%3}"><h3>${esc(plan.name)}</h3><p>${esc(plan.description)}</p><p class="mini-price"><strong>${money.format(price)} ₽</strong> ${promo?.firstMonth?'за первый месяц':'/ месяц'} ${price<plan.price?`<del>${money.format(plan.price)} ₽</del>`:''}</p>
          ${promo?.firstMonth?`<p>Далее ${money.format(plan.price)} ₽ в месяц</p>`:''}
          ${trial.promo?.trial && trial.price<price?`<p>После пробного ${money.format(trial.price)} ₽ за первый месяц</p>`:''}
          <ul>${features.filter((_,position)=>plan.features[position]).map(feature=>`<li>${icon('check')}${esc(feature)}</li>`).join('')}</ul>
          ${botName?`<a class="button outline" data-open-bot href="https://t.me/${botName}?start=prices_${encodeURIComponent(plan.id)}">Выбрать в Telegram ${icon('arrow-right')}</a>`:''}</article>`;
      }).join('')}</div>
    </section>`:''}

    <section class="mini-section mini-faq" id="questions" aria-labelledby="mini-faq-title"><header class="mini-section-title"><h2 id="mini-faq-title">Частые вопросы</h2></header>
      <div>${faq.map(([question,answer],index)=>`<details><summary>${question} ${icon('chevron-down')}</summary><p>${answer}${index===0 && brand.lessonMedia?` <a href="${esc(brand.lessonMedia)}" target="_blank" rel="noopener noreferrer">Посмотреть фрагмент урока</a>`:''}</p></details>`).join('')}</div>
    </section>
    <section class="mini-end" aria-labelledby="mini-end-title"><img src="${asset('tiger-mark.webp')}" alt="" width="72" height="72" loading="lazy"><div><h2 id="mini-end-title">С чего начнём?</h2><p>Выберите занятие или задайте Штриху вопрос о подготовке.</p></div><div class="mini-end-actions"><a class="button button-lime" href="#booking">Записаться ${icon('arrow-right')}</a><button class="button outline" data-assistant>Спросить помощника</button></div></section>
    <footer class="mini-footer"><a href="${asset('privacy.html')}">Как используются контакты</a><a href="#school-top">Наверх ↑</a></footer>
  </div>`;
}

export function setupPractice(section) {
  const attempts=new Map();
  const solved=new Set();
  const card=section.querySelector('.practice-exercise');
  const result=section.querySelector('.practice-result');
  const count=section.querySelector('[data-practice-count]');
  let topic=0;

  function showResult() {
    const item=exercises[topic];
    const answer=attempts.get(topic);
    result.textContent=answer===undefined?'':answer===item.correct?item.explanation:item.hint;
    result.dataset.correct=String(answer===item.correct);
    for (const button of card.querySelectorAll('[data-practice-answer]')) {
      button.setAttribute('aria-pressed',String(Number(button.dataset.practiceAnswer)===answer));
    }
    count.textContent=`Решено ${solved.size} из ${exercises.length}`;
  }
  function showExercise() {
    const item=exercises[topic];
    card.innerHTML=`<h3>${item.prompt}</h3>${item.equation?`<p class="mini-equation">${item.equation}</p>`:''}
      <div class="practice-choices" role="group" aria-label="Варианты ответа">${item.options.map((answer,index)=>`<button class="button" type="button" data-practice-answer="${index}">${answer}</button>`).join('')}</div>`;
    showResult();
  }
  showExercise();
  section.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if ('practiceTopic' in button.dataset) {
      topic=Number(button.dataset.practiceTopic);
      for (const tab of section.querySelectorAll('[data-practice-topic]')) tab.setAttribute('aria-pressed',String(tab===button));
      showExercise();
    } else if ('practiceAnswer' in button.dataset) {
      const answer=Number(button.dataset.practiceAnswer);
      attempts.set(topic,answer);
      if (answer===exercises[topic].correct) solved.add(topic);
      showResult();
    }
  });
  paintIcons();
}
