import './fonts.js';
import './style.css';
import './school-design.css';
import './mini-design.css';
import './season-design.css';
import './mini-content.css';
import './trial-form.css';
import { applyTheme,asset,esc,icon,paintIcons,request,wordmark } from './ui.js';
import { loadCatalog } from './public-catalog.js';
import { bookingTable,openBooking,receiptStorageKey } from './booking.js';
import { defaultBrand,seasonScenes,statuses } from '../shared/catalog.mjs';
import { openAssistant } from './assistant-chat.js';
import { miniContent,setupPractice } from './mini-content.js';
import { attachTrialForm } from './trial-form.js';
import { studentView } from './student-app.js';

const root = document.querySelector('#school-app');
const query = new URLSearchParams(location.search);
if (query.has('show')) {
  for (const key of ['show','form','windows','grade','program','subject','time']) query.delete(key);
  const search=query.toString();
  history.replaceState(null,'',location.pathname+(search?'?'+search:'')+location.hash);
}
const { live,catalog } = await loadCatalog();
const { brand,programs,accepting,botName } = catalog;
const telegram = window.Telegram?.WebApp;
const liveBooking=Boolean((live || catalog.backend) && accepting);
const fullForm=query.has('form') || liveBooking;
const grades = [8,9,10,11].filter(grade=>programs.some(program=>program.grades.includes(grade)));
let grade = grades.includes(Number(query.get('grade'))) ? Number(query.get('grade')) : null;
const stops=[['Класс','graduation-cap'],['Предмет','book-open'],['Время','clock'],['Запись','clipboard-check']];
const stepIndex={home:0,role:0,grade:0,program:1,subject:1,share:1,handoff:2,slot:2,consent:3,contact:3,done:4};
const scene=seasonScenes[applyTheme(brand).key];
const headline=brand.headline===defaultBrand.headline?'ОГЭ, ЕГЭ<span>и школьные предметы</span>':esc(brand.headline);
const heroMessage=look=>brand.tagline===defaultBrand.tagline?look.mini:brand.tagline;
document.title = 'Приложение · ' + brand.name;

root.innerHTML = `<div class="learning-head" id="school-top"><header class="wrap site-header">${wordmark(brand,'#school-top')}<div class="mini-top-actions"><button class="button header-button" data-my-booking>${icon('calendar-days')} Моё обучение</button></div></header></div>
  <div class="learning-layout mini-layout wrap">
    <div class="learning-intro">
      <div class="mini-hero"><div class="mini-hero-copy"><p class="mini-trial-chip">${icon('graduation-cap')} 8–11 классы</p><h1>${headline}</h1><p data-season-message>${esc(heroMessage(scene))}</p><div class="mini-app-help"><a class="button button-lime" href="#booking">Записаться ${icon('arrow-right')}</a><button class="button mini-ask" data-assistant>${icon('message-circle')} Спросить Штриха</button></div></div>
        <div class="mini-art"><span aria-hidden="true">✷</span><img src="${asset('tiger-hero.webp')}" alt="" width="900" height="900" fetchpriority="high"></div></div>
    </div>
    <section class="learning-booking mini-journey" id="booking" aria-labelledby="booking-title">
      <div class="mini-booking-head"><h2 id="booking-title" tabindex="-1">Пробный урок</h2><p>Бесплатно · 30 минут онлайн</p></div>
      <div class="mini-map">
        <div class="mini-track" aria-hidden="true"></div>
        <ol aria-label="Этапы записи">${stops.map(([label,glyph])=>`<li data-route-stop><span class="mini-node">${icon(glyph)}</span><span>${label}</span></li>`).join('')}</ol>
      </div>
      ${fullForm?'':`<div class="learning-grades" role="group" aria-label="Класс">${grades.map(value=>`<button class="button" data-grade="${value}" aria-pressed="${value === grade}"><strong>${value}</strong><span>класс</span></button>`).join('')}</div>`}
      <div id="app-wizard"></div>
      ${!fullForm && botName?`<a class="button outline mini-chat-book" data-open-bot href="https://t.me/${esc(botName)}?start=enroll">${icon('message-circle')} Записаться в чате</a>`:''}
    </section>
  </div>
  <nav class="mini-jump wrap" aria-label="Разделы мини-приложения"><a href="#practice">Разминка</a><a href="#results">Результаты</a>${programs.length?'<a href="#programs">Программы</a>':''}${catalog.plans.length?'<a href="#plans">Тарифы</a>':''}<a href="#questions">Вопросы</a></nav>
  ${miniContent(catalog)}
  <dialog class="question-dialog" aria-labelledby="helper-title"></dialog>
  <dialog class="mini-receipt" aria-labelledby="receipt-title"><div class="chat"><header class="chat-header"><div><h2 id="receipt-title">Моё обучение</h2></div><button class="icon-button" data-close-receipt aria-label="Закрыть">${icon('x')}</button></header><div class="chat-body my-booking"></div></div></dialog>`;
setupPractice(root.querySelector('#practice'));
const wizard = document.querySelector('#app-wizard');
const map = root.querySelector('.mini-map');
const nodes = [...map.querySelectorAll('[data-route-stop]')];
const receipt = root.querySelector('.mini-receipt');
const helper = root.querySelector('.question-dialog');
const bookingTitle = root.querySelector('#booking-title');
function refreshTheme() {
  const message=root.querySelector('[data-season-message]');
  if (message) message.textContent=heroMessage(seasonScenes[applyTheme(brand).key]);
}
window.setInterval(refreshTheme,60000);
document.addEventListener('visibilitychange',refreshTheme);

function showProgress(stage) {
  const index=stepIndex[stage] ?? 0;
  map.style.setProperty('--mini-progress',String(Math.min(index,3)/3));
  nodes.forEach((node,position)=>{
    node.dataset.state=position < index ? 'done' : position===index ? 'active' : '';
    if (position===index) node.setAttribute('aria-current','step');
    else node.removeAttribute('aria-current');
  });
}

const trialForm=fullForm ? attachTrialForm(wizard,catalog,{query,telegram,live:liveBooking,onProgress:showProgress}) : null;
function drawWizard() {
  openBooking(wizard,catalog,{embedded:true,live:liveBooking,grade,program:query.get('program'),subject:query.has('subject') ? query.get('subject') : undefined,plan:query.get('plan'),handoff:query.get('parent'),onProgress:showProgress});
}
if (!fullForm) drawWizard();
if (telegram?.platform && telegram.platform!=='unknown') {
  telegram.ready();
  telegram.expand?.();
}

function chooseTrial({grade:nextGrade,program,subject}={}) {
  if (grades.includes(nextGrade)) query.set('grade',nextGrade);
  else query.delete('grade');
  grade=grades.includes(nextGrade)?nextGrade:null;
  for (const key of ['parent','program','subject','plan']) query.delete(key);
  if (program) query.set('program',program);
  if (Number.isInteger(subject) && subject>=0) query.set('subject',subject);
  history.replaceState(null,'','?'+query.toString());
  for (const control of root.querySelectorAll('[data-grade]')) control.setAttribute('aria-pressed',String(Number(control.dataset.grade)===grade));
  if (trialForm) trialForm.select({grade,program,subject});
  else drawWizard();
}

function focusBooking() {
  bookingTitle.scrollIntoView({block:'start'});
  bookingTitle.focus({preventScroll:true});
}

root.addEventListener('click',async event => {
  const button = event.target.closest('button');
  if (event.target===receipt || button?.hasAttribute('data-close-receipt')) {receipt.close();return;}
  if (!button) return;
  if ('assistant' in button.dataset) openAssistant(helper,catalog,{site:'',onTrial:selection=>{
    if (grades.includes(selection.grade)) {
      chooseTrial(selection);
    }
    focusBooking();
  }});
  if (button.dataset.grade) chooseTrial({grade:Number(button.dataset.grade)});
  if (button.dataset.startProgram) {
    const program=programs.find(item=>item.id===button.dataset.startProgram);
    if (program) {
      const nextGrade=program.grades.includes(grade)?grade:program.grades.length===1?program.grades[0]:null;
      chooseTrial({grade:nextGrade,program:program.id,subject:Number(button.dataset.startSubject)});
      focusBooking();
    }
  }
  if ('myBooking' in button.dataset) {
    const card=root.querySelector('.my-booking');
    button.disabled=true;
    card.textContent='Загружаем обучение…';
    receipt.showModal();
    try {
      if (telegram?.initData && (live || catalog.backend)) {
        await showStudent();
        return;
      }
      const key=localStorage.getItem(receiptStorageKey);
      if (!key || !(live || catalog.backend)) {
        card.innerHTML=botName ? `<p>Откройте личный чат, чтобы посмотреть свои занятия, задания и оплаты.</p><a class="button primary" data-open-bot href="https://t.me/${esc(botName)}?start=study">Открыть моё обучение</a>` :
          '<p>На этом устройстве пока нет сохранённых заявок.</p>';
        return;
      }
      const result=await request('booking/status',{key},undefined,catalog.backend);
      card.innerHTML=`<p><strong>№${esc(result.id)} · ${esc(statuses[result.status])}</strong></p>${bookingTable(result.booking,result.subject)}`;
    } catch (problem) {card.textContent=problem.message;}
    finally {button.disabled=false;}
  }
});
async function showStudent(id) {
  const card=root.querySelector('.my-booking');
  const data=await request('student',{initData:telegram.initData,id},undefined,catalog.backend);
  card.innerHTML=studentView(data);
  paintIcons();
  if (id) card.querySelector('[data-student-id]')?.focus();
}
receipt.addEventListener('change',async event=>{
  if (!event.target.matches('[data-student-id]')) return;
  try {await showStudent(event.target.value);}
  catch (error) {root.querySelector('.my-booking').textContent=error.message;}
});
root.addEventListener('click',event=>{
  const link=event.target.closest('[data-open-bot]');
  if (link && telegram?.initData && telegram.openTelegramLink) {
    event.preventDefault();
    telegram.openTelegramLink(link.href);
  }
});
