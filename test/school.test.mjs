import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { seasonFor } from '../shared/catalog.mjs';
import { changeJourney,newJourney,renderJourney } from '../shared/journey.mjs';
import { openStore } from '../server/store.mjs';
import { createBot } from '../server/telegram.mjs';

const admin = {login:'owner',role:'admin',name:'Администратор'};
const teacher = {login:'tutor',role:'teacher',name:'Преподаватель'};
const adult = {role:'parent',grade:9,program:'oge',subject:'Математика',contact:'+7 000 000-00-00',consent:true,source:'december'};

test('seasonal changes use Moscow midnight and repeat across school years', () => {
  for (const year of [2026,2027,2028,2029,2030]) {
    assert.equal(seasonFor(new Date(year+'-11-30T20:59:59Z')).key,'autumn');
    assert.deepEqual(seasonFor(new Date(year+'-11-30T21:00:00Z')), {key:'holiday',title:'Новогодняя тема',cohort:year+1,emoji:'✦'});
    assert.equal(seasonFor(new Date(year+'-01-08T21:00:00Z')).key,'winter');
    assert.equal(seasonFor(new Date(year+'-02-28T21:00:00Z')).key,year===2028?'winter':'spring');
    assert.equal(seasonFor(new Date(year+'-06-02')).key,'summer');
    assert.equal(seasonFor(new Date(year+'-09-02')).key,'autumn');
    assert.equal(seasonFor(new Date(year+'-12-10'),'spring').key,'spring');
  }
});

test('a grade picked in the app opens its programs after role selection', () => {
  const store = openStore(':memory:');
  const resources={catalog:store.catalog(),slots:[],requestId:randomUUID()};
  const state=changeJourney({ step:'role',source:'app',hintGrade:10 },'parent',resources);
  assert.equal(state.grade,10);
  assert.equal(state.step,'program');
  assert.equal(state.source,'app');
  assert.deepEqual(renderJourney(state,resources).buttons.map(button=>button.action),['program:ege','home']);
  store.close();
});

test('minor chooses a subject and passes it to a parent without entering contact', () => {
  const store = openStore(':memory:');
  const resources={catalog:store.catalog(),slots:[],botName:'sample_school_bot',requestId:randomUUID()};
  let state=newJourney('december',resources.catalog);
  for (const action of ['trial','student','grade:9','program:oge','subject:0']) state=changeJourney(state,action,resources);
  assert.equal(state.step,'share');
  assert.equal(changeJourney(state,'agree',resources),state);
  const {shareUrl}=renderJourney(state,resources);
  state=newJourney(new URL(shareUrl).searchParams.get('start'),resources.catalog);
  assert.deepEqual([state.step,state.subject,state.source],['handoff','Математика','december']);
  for (const action of ['parent','slot:later','agree']) state=changeJourney(state,action,resources);
  assert.equal(state.step,'contact');
  assert.throws(()=>store.submit({...adult,role:'student',requestKey:randomUUID()}),/согласие/);
  store.close();
});

test('slot reservation and lead creation are atomic and retryable', () => {
  const store=openStore(':memory:');
  store.setUser({...teacher,password:'local-test-password'});
  const at=Date.now()+86400000;
  store.saveSlot(admin,{teacher:teacher.login,program:'oge',at});
  assert.throws(()=>store.saveSlot(teacher,{program:'ege',at:at+10*60000}),/пересекающееся/);
  const [slot]=store.availableSlots('oge');
  const body={...adult,slot:slot.id,requestKey:randomUUID()};
  const result=store.submit(body,'telegram',{notify:true});
  assert.equal(store.submit(body).id,result.id);
  assert.equal(store.availableSlots('oge').length,0);
  assert.throws(()=>store.submit({...body,requestKey:randomUUID()}),{status:409});
  assert.equal(store.notifications()[0].id,result.id);
  assert.equal(store.office(admin).leads[0].contact,'+70000000000');
  assert.equal(store.office(teacher).leads[0].contact,undefined);
  assert.throws(()=>store.removeSlot(teacher,slot.id),{status:409});
  assert.throws(()=>store.setLead(teacher,result.id,{status:'paid'}),/Недоступный статус/);
  store.setLead(admin,result.id,{status:'closed'});
  assert.equal(store.availableSlots('oge').length,1);
  store.close();
});

test('admin can publish changes to the common catalog while teacher cannot', () => {
  const store=openStore(':memory:');
  const { brand,programs,plans }=store.catalog();
  assert.throws(()=>store.saveBrand(teacher,brand),{status:403});
  store.saveBrand(admin,{...brand,name:'Тестовая школа',season:'summer'});
  store.saveProgram(admin,{...programs[0],active:false});
  store.saveProgram(admin,{title:'Новая услуга',level:'8 класс',grades:[8],subjects:['Геометрия'],description:'Практика',active:true});
  store.savePlan(admin,{...plans[0],price:4200});
  const next=store.catalog();
  assert.equal(next.brand.name,'Тестовая школа');
  assert.equal(next.programs.some(program=>program.id==='base'),false);
  assert.equal(next.programs.at(-1).title,'Новая услуга');
  assert.equal(next.plans[0].price,4200);
  store.saveProgram(teacher,{title:'Черновик',level:'9 класс',grades:[9],subjects:['Геометрия'],description:'Практика',active:true});
  const draft=store.office(teacher).programs.find(program=>program.title==='Черновик');
  assert.equal(draft.owner,teacher.login);
  assert.equal(draft.active,false);
  assert.equal(store.catalog().programs.some(program=>program.id===draft.id),false);
  store.saveProgram(admin,{...draft,active:true});
  assert.equal(store.catalog().programs.find(program=>program.id===draft.id).owner,undefined);
  assert.throws(()=>store.saveProgram(teacher,{...draft,title:'Правка'}),{status:403});
  store.close();
});

test('Telegram handles start, callbacks, phone ownership and persistent lead', async () => {
  const store=openStore(':memory:');
  const sent=[];
  const api=async(method,body)=>{if(method==='sendMessage') sent.push(body);};
  const appUrl='https://example.test/app.html';
  const bot=createBot(store,api,{ enabled:true,botName:'sample_school_bot',privacyUrl:'https://example.test/privacy',adminChat:'777',appUrl });
  const message={chat:{type:'private',id:101},from:{id:101}};
  await bot.handle({message:{...message,text:'/start january'}});
  assert.equal(sent.at(-1).reply_markup.inline_keyboard.at(-1)[0].web_app.url,appUrl);
  assert.doesNotMatch(sent.at(-1).text,/январский набор/i);
  for (const label of ['Записаться на пробный','Я родитель','9 класс','Подготовка к ОГЭ','Математика','Подберите время для меня','Согласен, продолжить']) {
    const buttons=sent.at(-1).reply_markup.inline_keyboard.flat();
    const button=buttons.find(item=>item.text===label);
    assert.ok(button,label);
    await bot.handle({callback_query:{id:randomUUID(),data:button.callback_data,message}});
  }
  assert.equal(sent.at(-1).reply_markup.keyboard[0][0].request_contact,true);
  await bot.handle({message:{...message,contact:{phone_number:'+70000000000',user_id:102}}});
  assert.match(sent.at(-1).text,/своим контактом/);
  assert.equal(store.office(admin).leads.length,0);
  await bot.handle({message:{...message,contact:{phone_number:'+70000000000',user_id:101}}});
  assert.match(sent.at(-1).text,/Заявка №[a-f0-9]+ принята/);
  assert.equal(store.office(admin).leads[0].source,'january');
  await bot.notify();
  assert.equal(sent.at(-1).chat_id,'777');
  assert.equal(store.notifications().length,0);
  store.close();
});
