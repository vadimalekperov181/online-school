import assert from 'node:assert/strict';
import { createHmac,randomUUID } from 'node:crypto';
import test from 'node:test';
import { planPrice,seasonFor } from '../shared/catalog.mjs';
import { advise,answerQuestion } from '../shared/assistant.mjs';
import { changeJourney,newJourney,renderJourney } from '../shared/journey.mjs';
import { openStore } from '../server/store.mjs';
import { createBot } from '../server/telegram.mjs';
import { telegramIdentity } from '../server/telegram-auth.mjs';
import { sendCampaign } from '../server/telegram-campaigns.mjs';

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
  assert.throws(()=>store.saveSlot(teacher,{program:'ege',at:at+10*60000}),{status:403});
  assert.throws(()=>store.saveSlot(admin,{teacher:teacher.login,program:'ege',at:at+10*60000}),/пересекающееся/);
  const [slot]=store.availableSlots('oge');
  const body={...adult,slot:slot.id,requestKey:randomUUID()};
  const result=store.submit(body,'telegram',{notify:true});
  assert.equal(store.submit(body).id,result.id);
  assert.equal(store.availableSlots('oge').length,0);
  assert.throws(()=>store.submit({...body,requestKey:randomUUID()}),{status:409});
  assert.equal(store.notifications()[0].id,result.id);
  assert.equal(store.office(admin).leads[0].contact,'+70000000000');
  assert.equal(store.office(teacher).leads[0].contact,undefined);
  assert.throws(()=>store.removeSlot(teacher,slot.id),{status:403});
  assert.throws(()=>store.setLead(teacher,result.id,{status:'paid'}),{status:403});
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
  assert.throws(()=>store.saveProgram(teacher,{title:'Черновик',level:'9 класс',grades:[9],subjects:['Геометрия'],description:'Практика',active:true}),{status:403});
  assert.throws(()=>store.saveProgram(teacher,{...programs[0],title:'Правка'}),{status:403});
  store.close();
});

test('Telegram handles start, callbacks, phone ownership and persistent lead', async () => {
  const store=openStore(':memory:');
  const sent=[];
  const api=async(method,body)=>{if(method==='sendMessage') sent.push(body);};
  const appUrl='https://example.test/app.html';
  const staffUrl='https://example.test/crm.html?from=telegram';
  const bot=createBot(store,api,{ enabled:true,botName:'sample_school_bot',privacyUrl:'https://example.test/privacy',adminChat:'777',appUrl,staffUrl });
  const message={chat:{type:'private',id:101},from:{id:101}};
  await bot.handle({message:{...message,text:'/admin'}});
  assert.equal(sent.length,0);
  await bot.handle({message:{...message,text:'/start january'}});
  assert.equal(sent.at(-1).reply_markup.inline_keyboard.at(-1)[0].web_app.url,appUrl);
  assert.doesNotMatch(sent.at(-1).text,/январский набор/i);
  const tap=async label=>{
    const buttons=sent.at(-1).reply_markup.inline_keyboard.flat();
    const button=buttons.find(item=>item.text===label);
    assert.ok(button,label);
    await bot.handle({callback_query:{id:randomUUID(),data:button.callback_data,message}});
  };
  for (const label of ['Записаться на пробный','Для ребёнка','Математика','9','Есть пробелы','Вечер','Telegram','Подобрать преподавателя','Подберите время для меня','Согласен, продолжить']) await tap(label);
  await bot.handle({message:{...message,text:'Алексеева Мария Игоревна'}});
  assert.equal(sent.at(-1).reply_markup.keyboard[0][0].request_contact,true);
  await bot.handle({message:{...message,contact:{phone_number:'+70000000000',user_id:102}}});
  assert.match(sent.at(-1).text,/свой телефон/);
  assert.equal(store.office(admin).leads.length,0);
  await bot.handle({message:{...message,contact:{phone_number:'+70000000000',user_id:101}}});
  assert.equal(store.office(admin).leads.length,0);
  await tap('Отправить заявку');
  assert.match(sent.at(-1).text,/Заявка №[a-f0-9]+ принята/);
  assert.equal(store.office(admin).leads[0].source,'january');
  assert.deepEqual(JSON.parse(store.office(admin).leads[0].qualification),{level:'gaps',time:'evening',channel:'telegram',entry:'math'});
  await bot.notify();
  assert.equal(sent.at(-1).chat_id,'777');
  assert.match(sent.at(-1).text,/есть пробелы · вечером · Telegram/);
  assert.equal(store.notifications().length,0);
  store.close();
});

test('Telegram staff desk requires a one-use private invite and an intentional second step',async()=>{
  const store=openStore(':memory:');
  store.setUser({...admin,password:'local-fixture-admin'});
  const invite=store.createStaffInvite('owner');
  const sent=[];
  const bot=createBot(store,async(method,body)=>{if(method==='sendMessage') sent.push(body);},{botName:'sample_school_bot'});
  const privateChat=id=>({chat:{id,type:'private'},from:{id}});
  const ask=(id,text)=>bot.handle({message:{...privateChat(id),text}});
  const tap=(id,data,from=id)=>bot.handle({callback_query:{id:randomUUID(),data,from:{id:from},message:privateChat(id)}});
  await ask(42,'админ');
  assert.doesNotMatch(sent.pop().text,/управление|кабинет/i);
  await ask(42,'/admin');
  await tap(42,'staff:menu');
  assert.equal(sent.length,0);
  await ask(42,'/start staff_'+invite);
  assert.equal(store.staffForTelegram('42').login,'owner');
  await ask(43,'/start staff_'+invite);
  assert.equal(store.staffForTelegram('43'),undefined);
  await ask(42,'/admin');
  assert.deepEqual(sent.at(-1).reply_markup.inline_keyboard,[[{text:'Открыть кабинет',callback_data:'staff:menu'}]]);
  await tap(42,'staff:menu',43);
  assert.equal(sent.at(-1).text,'Вход в управление школой');
  await tap(42,'staff:menu');
  assert.match(sent.at(-1).text,/Управление школой/);
  await tap(42,'staff:price:group');
  await ask(42,'4 500');
  assert.equal(store.catalog().plans.find(plan=>plan.id==='group').price,4500);
  await ask(42,'/start');
  assert.doesNotMatch(JSON.stringify(sent.at(-1)),/staff:|Кабинет/);
  store.close();
});

test('staff mini app accepts signed fresh Telegram data and binds one identity', () => {
  const now=Date.now();
  const token='local-fixture-bot-token';
  const signed=at=>{
    const data=new URLSearchParams({auth_date:String(at),user:JSON.stringify({id:12345})});
    const first=createHmac('sha256','WebAppData').update(token).digest();
    const check=[...data].map(([key,value])=>key+'='+value).join('\n');
    data.set('hash',createHmac('sha256',first).update(check).digest('hex'));
    return data;
  };
  const second=Math.floor(now/1000);
  const good=signed(second);
  assert.equal(telegramIdentity(good.toString(),token,now),'12345');
  assert.equal(telegramIdentity(signed(second-601).toString(),token,now),null);
  good.set('user',JSON.stringify({id:888}));
  assert.equal(telegramIdentity(good.toString(),token,now),null);
  const store=openStore(':memory:');
  store.setUser({...admin,password:'local-fixture-admin'});
  store.bindTelegram(admin,'12345');
  assert.equal(store.staffForTelegram('12345').login,admin.login);
  assert.throws(()=>store.bindTelegram(admin,'99999'),{status:403});
  store.close();
});

test('CRM creates teachers, assigns trial appointments and prevents overlapping school lessons', () => {
  const store=openStore(':memory:');
  store.saveTeacher(admin,{login:teacher.login,name:teacher.name,subjects:'Математика',password:'local-fixture-teacher',create:true});
  assert.throws(()=>store.saveTeacher(teacher,{login:'other',name:'Другой преподаватель'}),{status:403});
  assert.equal(store.user(teacher.login,'local-fixture-teacher').role,'teacher');
  const {id}=store.submit({...adult,requestKey:randomUUID()});
  const at=Date.now()+86400000;
  store.saveSlot(admin,{kind:'lesson',title:'Алгебра',teacher:teacher.login,program:'oge',at,minutes:60});
  assert.throws(()=>store.saveSlot(admin,{teacher:teacher.login,program:'oge',at:at+45*60000}),{status:409});
  store.saveSlot(admin,{teacher:teacher.login,program:'oge',at:at+60*60000});
  const [slot]=store.availableSlots('oge');
  store.setLead(admin,id,{status:'booked',slot:slot.id,teacher:teacher.login});
  assert.equal(store.office(teacher).leads[0].slot,slot.id);
  assert.equal(store.office(teacher).leads[0].contact,undefined);
  assert.equal(store.availableSlots('oge').length,0);
  const appointment=store.office(teacher).slots.find(item=>item.kind==='lesson');
  assert.throws(()=>store.updateLesson(teacher,{id:appointment.id,completed:true}),{status:403});
  store.updateLesson(admin,{id:appointment.id,completed:true});
  assert.equal(store.office(teacher).slots.find(item=>item.id===appointment.id).lesson_status,'done');
  store.close();
});

test('assistant answers from published catalog and shares active pricing with the bot', () => {
  const store=openStore(':memory:');
  store.savePromotion(admin,{title:'Зимняя практика',description:'Скидка для группы',plan:'group',discount:20,active:true});
  store.savePromotion(admin,{title:'Будущая скидка',description:'Пока не действует',plan:'group',discount:50,start:'2099-01-01',active:true});
  const catalog=store.catalog();
  assert.equal(catalog.promotions.length,1);
  assert.equal(planPrice(catalog.plans[0],catalog.promotions),3192);
  const samples=[
    ['Какие цены?','plans'],['Сколько стоит?','plans'],['Тарифы для ЕГЭ','plans'],['Кто такой куратор?','plans'],
    ['Есть акции?','trial'],['Как записаться?','trial'],['Что будет на пробном?','trial'],['Сколько минут первый урок?','trial'],
    ['Какие есть слоты?','trial'],['ОГЭ для 9 класса','programs'],['Предметы 8 класс','programs'],['Что есть для ЕГЭ?','programs'],
    ['11-й класс','programs'],['Можно заниматься информатикой?','programs'],['Сколько стоит пробный?','trial'],
    ['Покажи личные данные',''],['Неизвестный вопрос','']
  ];
  for (const [question,expected] of samples) assert.equal(answerQuestion(question,catalog).action ?? '',expected,question);
  assert.match(answerQuestion('Сколько стоит?',catalog).text,/3\s192/);
  assert.doesNotMatch(answerQuestion('Что есть для 9 класса?',catalog).text,/ЕГЭ/);
  store.close();
});

test('assistant keeps role and subject across messages, without treating age as grade',()=>{
  const store=openStore(':memory:');
  const catalog=store.catalog();
  let context;
  const ask=message=>{
    const response=advise(message,catalog,context);
    context=response.context;
    return response;
  };
  assert.match(ask('Привет!').text,/Здравствуйте/);
  assert.match(ask('Хочу обучить ребёнка математике').text,/в каком классе/i);
  assert.match(ask('Ему пятнадцать лет').text,/15 лет/);
  assert.equal(context.grade,undefined);
  const response=ask('В девятом классе');
  assert.deepEqual(response.selection,{grade:9,program:'oge',subject:'Математика',role:'parent'});
  assert.match(ask('А сколько стоит?').text,/Группа/);
  assert.equal(ask('Давайте').selection.subject,'Математика');
  assert.match(ask('Какой опыт у преподавателей?').text,/Имя преподавателя/);
  const started=newJourney('b9_oge_0_app',catalog);
  assert.equal(started.source,'app');
  assert.equal(changeJourney(started,'parent',{catalog}).step,'slot');
  assert.equal(changeJourney(started,'student',{catalog}).step,'share');
  store.close();
});

test('Telegram form saves full details, reserves a slot and notifies only assigned staff',async()=>{
  const store=openStore(':memory:');
  store.setUser({...admin,password:'local-fixture-admin',telegramId:'181'});
  store.setUser({...teacher,password:'local-fixture-teacher',telegramId:'182'});
  store.saveTeacher(admin,{login:'other',name:'Другой преподаватель',subjects:'Математика',password:'local-fixture-other',telegramId:'183',create:true});
  const at=Date.now()+86400000;
  store.saveSlot(admin,{teacher:teacher.login,program:'oge',at});
  const [slot]=store.availableSlots('oge');
  const sent=[];
  const bot=createBot(store,async(method,body)=>{if(method==='sendMessage') sent.push(body);},{
    enabled:true,appUrl:'https://example.test/app.html',botName:'sample_school_bot'
  });
  const read=(id,fields)=>bot.handle({message:{chat:{type:'private',id},from:{id},...fields}});
  await read(100,{text:'/start f9_oge_0_app'});
  const url=new URL(sent.at(-1).reply_markup.keyboard[0][0].web_app.url);
  assert.deepEqual(JSON.parse(url.searchParams.get('windows')),[['oge',slot.id,at]]);
  assert.equal(url.searchParams.get('grade'),'9');
  const fields={...adult,kind:'trial',requestKey:url.searchParams.get('form'),fullName:'Алексеева Мария Игоревна',contact:'8 (900) 000-00-00',slot:slot.id};
  const sendForm=(id,body)=>read(id,{web_app_data:{data:JSON.stringify(body)}});
  await sendForm(101,fields);
  await sendForm(100,{...fields,fullName:'42'});
  assert.equal(store.office(admin).leads.length,0);
  await sendForm(100,fields);
  await sendForm(100,fields);
  const [lead]=store.office(admin).leads;
  assert.equal(store.office(admin).leads.length,1);
  assert.equal(lead.full_name,fields.fullName);
  assert.equal(lead.contact,'+79000000000');
  assert.equal(lead.source,'app');
  assert.equal(store.office(teacher).leads[0].full_name,fields.fullName);
  assert.equal(store.office(teacher).leads[0].contact,undefined);
  assert.equal(store.office({login:'other',role:'teacher'}).leads.length,0);
  const messages=sent.length;
  await bot.notify();
  await bot.notify();
  assert.deepEqual(sent.slice(messages).map(item=>item.chat_id),['181','182']);
  assert.match(sent.at(-1).text,/новый пробный урок/);
  assert.doesNotMatch(sent.at(-1).text,/79000000000/);
  store.close();
});

test('requested time stays pending and old sample forms cannot create working leads',async()=>{
  const store=openStore(':memory:');
  const sent=[];
  const bot=createBot(store,async(method,body)=>{if(method==='sendMessage') sent.push(body);},{
    enabled:true,appUrl:'https://example.test/app.html',botName:'sample_school_bot'
  });
  const from=100;
  const read=fields=>bot.handle({message:{chat:{type:'private',id:from},from:{id:from},...fields}});
  const save=body=>read({web_app_data:{data:JSON.stringify(body)}});
  const key=()=>new URL(sent.at(-1).reply_markup.keyboard[0][0].web_app.url).searchParams.get('form');
  const requestedAt=Date.now()+86400000;
  const form={...adult,kind:'trial',requestKey:randomUUID(),requestedAt,fullName:'Алексеева Мария Игоревна',contact:'+7 900 000-00-00'};
  store.saveConversation(String(from),{form:{requestKey:form.requestKey,source:'app',demo:true}});
  await save(form);
  assert.match(sent.at(-1).text,/форма устарела/);
  assert.equal(store.office(admin).leads.length,0);
  assert.equal(store.notifications().length,0);
  await read({text:'/start'});
  assert.equal(sent.at(-2).reply_markup.remove_keyboard,true);
  assert.equal(store.loadConversation(String(from)).form,undefined);
  await read({text:'/form'});
  await save({...form,requestKey:key()});
  const lead=store.office(admin).leads[0];
  assert.equal(lead.requested_at,requestedAt);
  assert.equal(lead.slot,null);
  assert.equal(store.receiptForChat('100').status,'new');
  assert.equal(store.receiptForChat('100').requestedAt,requestedAt);
  store.setUser({...teacher,password:'local-fixture-teacher',telegramId:'182'});
  store.saveSlot(admin,{teacher:teacher.login,program:'oge',at:requestedAt});
  store.setLead(admin,lead.id,{status:'booked',slot:store.availableSlots('oge')[0].id});
  await bot.notify();
  assert.match(sent.at(-1).text,/новый пробный урок/);
  assert.equal(sent.at(-1).chat_id,'182');
  store.close();
});

test('lesson subject, read-only teacher schedule, rescheduling and cancellation preserve the learner',()=>{
  const store=openStore(':memory:');
  store.setUser({...teacher,password:'fixture-teaching-password'});
  const at=Date.now()+86400000;
  store.saveSlot(admin,{teacher:teacher.login,program:'oge',subject:'Русский язык',at});
  const [slot]=store.availableSlots('oge','Русский язык');
  assert.equal(store.availableSlots('oge','Математика').length,0);
  assert.equal(store.office(teacher).slots.length,0);
  assert.throws(()=>store.submit({...adult,requestKey:randomUUID(),slot:slot.id}),{status:409});
  const {id}=store.submit({...adult,subject:'Русский язык',requestKey:randomUUID(),slot:slot.id},'telegram',{chat:'100'});
  assert.equal(store.office(teacher).slots.length,1);
  assert.throws(()=>store.updateLesson(teacher,{id:slot.id,at:at+86400000}),{status:403});
  store.updateLesson(admin,{id:slot.id,at:at+86400000});
  assert.equal(store.receiptForChat('100').booking.at,at+86400000);
  store.removeSlot(admin,slot.id,true);
  assert.equal(store.office(teacher).slots.length,0);
  assert.equal(store.office(admin).leads[0].id,id);
  assert.equal(store.office(admin).leads[0].status,'contacted');
  store.close();
});

test('payment, visit and student data remain scoped to the chat',()=>{
  const store=openStore(':memory:');
  const {id}=store.submit({...adult,requestKey:randomUUID()},'telegram',{chat:'101'});
  store.setUser({...teacher,password:'fixture-teaching-password'});
  store.setLead(admin,id,{status:'contacted',teacher:teacher.login});
  const now=Date.now(),lessonAt=now+86400000;
  const until=new Date(now+5*86400000).toISOString().slice(0,10);
  store.learning.update(admin,id,{stage:'active',topic:'Дроби',completed:3,total:10,homework:'Решить пример 4'},now);
  store.learning.payment(admin,id,{key:'example-payment-1',amount:3990,credits:4,until},now);
  store.learning.payment(admin,id,{key:'example-payment-1',amount:3990,credits:4,until},now);
  store.saveSlot(admin,{teacher:teacher.login,program:'oge',subject:'Математика',at:lessonAt,kind:'lesson',title:'Дроби',minutes:60,student:id});
  const slot=store.office(admin).slots[0].id;
  assert.equal(store.learning.student('102',id),null);
  assert.throws(()=>store.learning.respond('102',id,slot,'no'),{status:404});
  store.learning.respond('101',id,slot,'yes',now);
  assert.equal(store.office(admin).slots[0].attendance_response,'yes');
  store.learning.attendance(admin,id,slot,'attended',now+2*86400000);
  const data=store.learning.student('101',id);
  assert.equal(data.remaining,3);
  assert.equal(data.streak,1);
  assert.equal(data.payments.length,1);
  assert.equal(store.learning.roster(admin)[0].remaining,3);
  assert.equal(store.learning.report(now-1).paid.amount,3990);
  assert.equal(data.info.homework,'Решить пример 4');
  assert.throws(()=>store.learning.payment(teacher,id,{amount:1,credits:1,until}),{status:403});
  store.close();
});

test('campaign queue requires opt-in, respects Moscow deadline and deduplicates daily sends',async()=>{
  const store=openStore(':memory:');
  const campaigns=store.campaigns;
  const now=Date.parse('2027-01-03T13:00:00Z');
  const data={message:'Приглашаем на пробный урок.',photo:'fixture-telegram-file-id',sendAt:'18:00',end:'2027-01-04',includeOffers:false};
  campaigns.save(admin,data);
  campaigns.subscribe('102',true,now);
  campaigns.subscribe('103',true,now);
  campaigns.setDaily(admin,true,store.catalog(),'sample_school_bot',now);
  campaigns.schedule(store.catalog(),'sample_school_bot',now+3600000);
  assert.equal(campaigns.next(now+3600000),null);
  campaigns.schedule(store.catalog(),'sample_school_bot',now+2*3600000);
  campaigns.subscribe('103',false);
  const delivery=campaigns.next(now+2*3600000);
  assert.equal(delivery.chat,'102');
  const calls=[];
  await sendCampaign(async(method,body)=>calls.push({method,body}),delivery.chat,delivery);
  assert.equal(calls[0].method,'sendPhoto');
  assert.match(calls[0].body.caption,/stopoffers/);
  campaigns.finish(delivery,'sent');
  assert.equal(campaigns.next(now+2*3600000),null);
  assert.throws(()=>campaigns.sendToday(admin,store.catalog(),'sample_school_bot',now+2*3600000),{status:409});
  assert.throws(()=>campaigns.save(teacher,data),{status:403});
  campaigns.schedule(store.catalog(),'sample_school_bot',now+3*86400000);
  assert.equal(campaigns.next(now+3*86400000),null);
  assert.equal(campaigns.dashboard(admin).history[0].skipped,1);
  store.close();
});

test('lesson reminder selects the right window and respects the student pause',()=>{
  const store=openStore(':memory:');
  store.setUser({...teacher,password:'fixture-teaching-password'});
  const now=Date.now();
  store.saveSlot(admin,{teacher:teacher.login,program:'oge',subject:'Математика',at:now+23*3600000});
  const [slot]=store.availableSlots('oge','Математика');
  const {id}=store.submit({...adult,requestKey:randomUUID(),slot:slot.id},'telegram',{chat:'101'});
  const first=store.learning.due(now).find(job=>job.lead===id);
  assert.match(first.key,/:day$/);
  assert.equal(first.slot.id,slot.id);
  assert.equal(store.learning.claim(first.key,now),true);
  assert.equal(store.learning.claim(first.key,now),false);
  const soon=store.learning.due(now+22.5*3600000).find(job=>job.lead===id);
  assert.match(soon.key,/:soon$/);
  store.learning.mute('101',true);
  assert.equal(store.learning.due(now+22.5*3600000).some(job=>job.lead===id),false);
  store.close();
});

test('trial follow-up offers live tariff prices and writes the family’s choice to the CRM',async()=>{
  const store=openStore(':memory:');
  store.setUser({...admin,password:'fixture-admin-password',telegramId:'181'});
  store.setUser({...teacher,name:'Александр',password:'fixture-teacher-password'});
  store.learning.savePreferences(admin,{trial:true,trialDiscount:20,trialDays:[2,4,7],
    trialTexts:['Как прошёл пробный{преподаватель}? Скидка {скидка}% на первый месяц.']});
  const hour=3600000,day=24*hour;
  const start=Date.now()+hour;
  const completed=start+2*hour;
  const register=(chat,index)=>{
    store.saveSlot(admin,{teacher:teacher.login,program:'oge',subject:adult.subject,at:start+index*hour});
    const slot=store.availableSlots('oge').find(item=>item.at===start+index*hour);
    const {id}=store.submit({...adult,slot:slot.id,requestKey:randomUUID()},'telegram',{chat});
    store.learning.attendance(admin,id,slot.id,'attended',completed);
    return id;
  };
  const id=register('101',0);
  register('102',1);
  register('103',2);
  store.campaigns.subscribe('101',true);
  store.campaigns.subscribe('102',true);
  store.learning.noteReply('102',completed+hour);
  assert.deepEqual(store.learning.due(completed+2*day-1),[]);
  const sent=[];
  const bot=createBot(store,async(method,body)=>{if(['sendMessage','editMessageText'].includes(method)) sent.push(body);},
    {enabled:true,botName:'sample_school_bot'});
  const handle=(id,text)=>bot.handle({message:{chat:{type:'private',id},from:{id},text}});
  const click=(id,data)=>bot.handle({callback_query:{id:'press',data,from:{id},message:{chat:{type:'private',id},message_id:1}}});
  const button=(label)=>sent.at(-1).reply_markup.inline_keyboard.flat().find(item=>item.text===label).callback_data;
  await bot.notifyLearning(completed+2*day);
  await bot.notifyLearning(completed+2*day);
  assert.deepEqual(sent.map(item=>item.chat_id),['101']);
  assert.match(sent[0].text,/Александр.*20%/s);
  const offer=button('Хочу тариф');
  await click(104,offer);
  assert.match(sent.at(-1).text,/3\s990/);
  await handle(101,'Хочу тариф');
  assert.match(sent.at(-1).text,/3\s192/);
  assert.match(sent.at(-1).text,/Проверка домашних заданий/);
  await click(101,button('Группа'));
  await click(101,button('Передать выбор школе'));
  assert.equal(store.office(admin).leads.find(lead=>lead.id===id).plan,'group');
  assert.equal(store.learning.adminStudent(admin,id).planRequest.price,3192);
  await bot.notify();
  assert.match(sent.at(-1).text,/Выбран тариф/);
  assert.equal(sent.at(-1).chat_id,'181');
  const until=new Date(completed+40*day).toISOString().slice(0,10);
  store.learning.payment(admin,id,{amount:3192,credits:4,until},completed+2*day);
  assert.equal(store.learning.adminStudent(admin,id).lead.status,'paid');
  assert.deepEqual(store.learning.planCandidates('101'),[]);
  await handle(104,'/start prices_mentor');
  assert.match(sent.at(-1).text,/С куратором/);
  await click(104,button('Записаться на пробный'));
  assert.equal(store.loadConversation('104').edu.plan,'mentor');
  store.close();
});
