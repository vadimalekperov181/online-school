import { schoolDate,slotDate } from '../shared/catalog.mjs';
import { demoName,demoPhone,familyPhone,fullName,preferredTime } from '../shared/trial.mjs';
import { asset,esc,icon,option,paintIcons,request } from './ui.js';
import { receiptStorageKey } from './booking.js';

const when=at=>slotDate.format(at)+' мск';
const validKey=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function choices(catalog,grade) {
  return catalog.programs.filter(program=>program.grades.includes(Number(grade))).flatMap(program=>
    program.subjects.map((subject,index)=>({program:program.id,subject,key:program.id+':'+index}))
  );
}

function packedWindows(value) {
  try {
    const data=JSON.parse(value ?? '[]');
    return Array.isArray(data) ? data.filter(row=>Array.isArray(row) && /^[a-z0-9-]{1,32}$/.test(row[0]) &&
      Number.isSafeInteger(row[1]) && row[1]>0 && Number.isSafeInteger(row[2]) && row[2]>Date.now()).slice(0,24) : [];
  } catch { return []; }
}

export function attachTrialForm(container,catalog,{query,telegram,live,onProgress}) {
  const formKey=query.get('form');
  const demo=query.get('show')==='1';
  const inTelegram=validKey.test(formKey ?? '') && telegram?.platform!=='unknown' && typeof telegram?.sendData==='function';
  const minDate=schoolDate.format(Date.now());
  const maxDate=schoolDate.format(Date.now()+(demo?6:60)*86400000);
  const windows=packedWindows(query.get('windows'));
  const grades=[...new Set(catalog.programs.flatMap(program=>program.grades))].sort((a,b)=>a-b);
  const demoGrade=grades.includes(9)?9:grades[0];
  const defaultGrade=grades.includes(Number(query.get('grade'))) ? Number(query.get('grade')) : demo ? demoGrade : '';
  const defaultChoice=choices(catalog,defaultGrade).find(item=>item.key===query.get('program')+':'+query.get('subject')) ??
    (demo?choices(catalog,defaultGrade)[0]:null);
  const initialDate=schoolDate.format(Date.now()+86400000);
  let draft={role:'parent',grade:defaultGrade,subjectKey:defaultChoice?.key ?? '',slot:'',date:demo?initialDate:'',time:demo?'18:00':'',name:demo?demoName:'',phone:demo?demoPhone:'',consent:false};
  let record;
  let busy=false;
  let available=windows;
  let loadId=0;
  const requestKey=formKey || crypto.randomUUID();

  function draw() {
    container.innerHTML=`<form class="trial-form">
      ${demo?'<p class="trial-demo-note">Режим показа. Данные в анкете учебные.</p>':''}
      <label>Кто оформляет запись<select name="role">${option('parent','Родитель или законный представитель',draft.role)}${option('adult','Совершеннолетний ученик',draft.role)}</select></label>
      <div class="trial-grid"><label>Класс<select name="grade" required>${option('','Выберите класс',draft.grade)}${grades.map(grade=>option(grade,grade+' класс',draft.grade)).join('')}</select></label>
      <label>Предмет<select name="subjectKey" required></select></label></div>
      <label data-open-slots hidden>Свободные окна (мск)<select name="slot"></select></label>
      <div class="trial-grid" data-preferred><label>Желаемая дата<input name="date" type="date" min="${minDate}" max="${maxDate}" value="${esc(draft.date)}"></label><label>Время (мск)<input name="time" type="time" value="${esc(draft.time)}"></label></div>
      <p class="trial-help" data-date-help>Школа подтвердит время после заявки.</p>
      <label>ФИО ученика<input name="name" autocomplete="off" maxlength="120" value="${esc(draft.name)}" ${demo?'readonly':''} required placeholder="Фамилия, имя, отчество"></label>
      <label>Телефон для связи<input name="phone" type="tel" autocomplete="tel" maxlength="32" value="${esc(draft.phone)}" ${demo?'readonly':''} required placeholder="+7 900 000-00-00"></label>
      <label class="trial-consent"><input type="checkbox" name="consent" ${draft.consent?'checked':''} required><span>Согласен на обработку данных для записи. <a href="${asset('privacy.html')}" target="_blank" rel="noopener">Как используются данные</a></span></label>
      <p class="error" role="alert"></p>
      <button class="button primary">Проверить заявку ${icon('arrow-right')}</button>
    </form>`;
    updateSubjects();
    paintIcons();
  }

  function updateSubjects() {
    const select=container.querySelector('[name="subjectKey"]');
    if (!select) return;
    const subjects=choices(catalog,container.querySelector('[name="grade"]').value);
    select.innerHTML=option('','Выберите предмет','')+subjects.map(item=>option(item.key,item.subject,draft.subjectKey)).join('');
    void updateWindows();
  }

  async function updateWindows() {
    const sequence=++loadId;
    const key=container.querySelector('[name="subjectKey"]').value;
    const program=key.split(':')[0];
    if (live && program && !demo) {
      let found=[];
      try { found=await request('slots?program='+encodeURIComponent(program),undefined,undefined,catalog.backend); }
      catch { /* The family can request a time instead. */ }
      if (sequence!==loadId) return;
      available=found.map(item=>[program,item.id,item.at]);
    }
    if (sequence!==loadId || !container.querySelector('[name="slot"]')) return;
    const select=container.querySelector('[name="slot"]');
    const matching=available.filter(row=>row[0]===program);
    container.querySelector('[data-open-slots]').hidden=!matching.length;
    select.innerHTML=option('','Запросить своё время',draft.slot)+matching.map(([,id,at])=>option(id,when(at),draft.slot)).join('');
    showPreferred();
  }

  function showPreferred() {
    const own=!container.querySelector('[name="slot"]').value;
    container.querySelector('[data-preferred]').hidden=!own;
    container.querySelector('[data-date-help]').hidden=!own;
    for (const name of ['date','time']) container.querySelector('[name="'+name+'"]').required=own;
    onProgress?.(container.querySelector('[name="subjectKey"]').value?'slot':container.querySelector('[name="grade"]').value?'subject':'grade');
  }

  function review() {
    onProgress?.('contact');
    container.innerHTML=`<form class="trial-form trial-review">
      <h3 tabindex="-1">Проверьте заявку</h3>
      <dl class="booking-receipt">
        <div><dt>Ученик</dt><dd>${esc(record.fullName)}</dd></div><div><dt>Телефон</dt><dd>${esc(record.contact)}</dd></div>
        <div><dt>Предмет</dt><dd>${esc(record.subject)} · ${record.grade} класс</dd></div>
        <div><dt>${record.slot?'Свободное окно':'Желаемое время'}</dt><dd>${when(record.at)}</dd></div>
      </dl>
      ${!record.slot?'<p>Школа подтвердит время в Telegram.</p>':''}
      <p class="error" role="alert"></p><div class="trial-form-actions"><button class="button primary">Отправить ${demo?'учебную ':''}заявку ${icon('send')}</button><button type="button" class="button outline" data-edit>Изменить</button></div>
    </form>`;
    paintIcons();
    container.querySelector('h3').focus();
  }

  container.onchange=event=>{
    const {name,value}=event.target;
    if (name==='grade') {
      draft.grade=value; draft.subjectKey=''; draft.slot='';
      updateSubjects();
    } else if (name==='subjectKey') {
      draft.subjectKey=value; draft.slot='';
      void updateWindows();
    } else if (name==='slot') {
      draft.slot=value;
      showPreferred();
    }
  };
  container.onclick=event=>{
    if (event.target.closest('[data-edit]')) {
      record=null;
      draw();
      container.querySelector('[name="name"]').focus();
    }
  };
  container.onsubmit=async event=>{
    event.preventDefault();
    if (busy) return;
    const alert=container.querySelector('[role="alert"]');
    if (!record) {
      draft=Object.fromEntries(new FormData(event.target));
      draft.consent=draft.consent==='on';
      const name=fullName(draft.name),phone=familyPhone(draft.phone);
      if (!name || !phone) {
        alert.textContent=!name?'Укажите фамилию и имя ученика.':'Укажите телефон с кодом страны.';
        return;
      }
      const choice=choices(catalog,draft.grade).find(item=>item.key===draft.subjectKey);
      if (!choice) { alert.textContent='Выберите класс и предмет.';return; }
      const slot=draft.slot ? Number(draft.slot) : null;
      const at=slot ? available.find(row=>row[0]===choice.program && row[1]===slot)?.[2] : preferredTime(draft.date,draft.time);
      if (!at || at<=Date.now()) { alert.textContent='Выберите будущую дату и время по Москве.';return; }
      record={kind:'trial',requestKey,source:'app',role:draft.role,grade:Number(draft.grade),program:choice.program,subject:choice.subject,
        fullName:name,contact:phone,consent:draft.consent,slot,requestedAt:slot?null:at,at};
      review();
      return;
    }
    busy=true;
    event.submitter.disabled=true;
    try {
      if (inTelegram) telegram.sendData(JSON.stringify(record));
      else if (live) {
        const answer=await request('trial',{...record,form:true},undefined,catalog.backend);
        try { localStorage.setItem(receiptStorageKey,requestKey); } catch { /* The current receipt remains visible. */ }
        onProgress?.('done');
        container.innerHTML=`<p class="trial-success">Заявка №${esc(answer.id)} принята. ${answer.booking?'Время подтверждено.':'Школа свяжется с вами для подтверждения.'}</p>`;
      } else throw new Error('Откройте эту форму кнопкой в чате Telegram.');
    } catch (error) {
      alert.textContent=error.message==='WebAppDataInvalid'?'Откройте форму кнопкой в чате Telegram.':error.message;
      busy=false;
      event.submitter.disabled=false;
    }
  };
  draw();
  return {select(selection={}) {
    record=null;
    const grade=Number(selection.grade);
    if (grades.includes(grade)) draft.grade=grade;
    draft.subjectKey=choices(catalog,draft.grade).find(item=>item.key===selection.program+':'+selection.subject)?.key ?? '';
    draft.slot='';
    draw();
  }};
}

export function demoTables(catalog,query) {
  const grade=Number(query.get('grade'));
  const subject=choices(catalog,grade).find(item=>item.key===query.get('program')+':'+query.get('subject'))?.subject;
  const at=Number(query.get('time'));
  if (!subject || !Number.isSafeInteger(at) || at<=0 || at>Date.now()+7*86400000) return '<p>Откройте таблицы из учебного уведомления в Telegram.</p>';
  const row=[demoName,`${subject} · ${grade} класс`,when(at)];
  const table=(title,headers,values)=>`<section class="mini-section trial-demo-table"><h2>${title}</h2><div class="trial-table-scroll" role="region" aria-label="${title}"><table role="table"><thead role="rowgroup"><tr role="row">${headers.map(value=>`<th scope="col" role="columnheader">${value}</th>`).join('')}</tr></thead><tbody role="rowgroup"><tr role="row">${values.map((value,index)=>`<td role="cell"><span class="trial-mobile-label" aria-hidden="true">${headers[index]}</span><span>${esc(value)}</span></td>`).join('')}</tr></tbody></table></div></section>`;
  return `<div class="wrap mini-story trial-demo-tables"><h1>Пробный урок в таблицах</h1><p>Учебная заявка №П-001</p>
    ${table('Администратор',['Ученик','Предмет','Время','Телефон','Статус'],[...row,demoPhone,'Пробный назначен'])}
    ${table('Преподаватель',['Ученик','Предмет','Начало','Статус'],[...row,'Пробный назначен'])}</div>`;
}
