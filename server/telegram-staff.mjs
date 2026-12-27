import { randomBytes } from 'node:crypto';
import { money,seasonNames,slotDate,statuses } from '../shared/catalog.mjs';
import { InputError } from './store.mjs';

const staffButton=(text,data)=>[{text,callback_data:'staff:'+data}];
const back=staffButton('В кабинет','menu');
const atLabel=value=>slotDate.format(value)+' мск';
const parseTime=value=>{
  const date=/^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2})$/.exec(value ?? '');
  if (!date) throw new InputError('Укажите дату как 12.01.2027 18:30.');
  const [,day,month,year,hour,minute]=date;
  const time=Date.parse(`${year}-${month}-${day}T${hour}:${minute}:00+03:00`);
  if (!Number.isFinite(time) || new Date(time+10800000).toISOString().slice(0,16)!==`${year}-${month}-${day}T${hour}:${minute}`) {
    throw new InputError('Дата или время указаны неверно.');
  }
  return time;
};

export function createStaffDesk(store,api,send,staffUrl,publishPages) {
  const drafts=new Map();
  const reply=(chat,text,rows=[])=>send(chat,text,rows.length ? {inline_keyboard:rows} : undefined);
  const ask=(chat,action,text,id='')=>{
    for (const [key,draft] of drafts) if (draft.expires<Date.now()) drafts.delete(key);
    drafts.set(chat,{action,id,expires:Date.now()+10*60000});
    return reply(chat,text,[back]);
  };
  const menu=(chat,actor)=>{
    const buttons=[staffButton('Заявки','leads'),staffButton('Расписание','agenda')];
    if (actor.role==='admin') buttons.push(staffButton('Преподаватели','teachers'),staffButton('Программы и услуги','programs'),staffButton('Тарифы','plans'),staffButton('Акции','promotions'),staffButton('Сезон оформления','seasons'));
    if (actor.role==='admin' && publishPages) buttons.push(staffButton('Опубликовать витрину','publish'));
    if (staffUrl) buttons.push([{text:'Открыть веб-кабинет',web_app:{url:staffUrl}}]);
    return reply(chat,actor.role==='admin'?'Управление школой':'Кабинет преподавателя',buttons);
  };

  async function handleDraft(chat,actor,draft,text) {
    const fields=text.split('|').map(value=>value.trim());
    switch(draft.action) {
      case 'price': {
        const plan=store.office(actor).plans.find(item=>item.id===draft.id);
        if (!plan) throw new InputError('Тариф недоступен.');
        const price=Number(text.replace(/\s/g,''));
        store.savePlan(actor,{...plan,price});
        break;
      }
      case 'promo': {
        if (fields.length<2 || fields.length>3) throw new InputError('Отправьте название, условия и дату окончания через знак |.');
        const [title,description,end='']=fields;
        store.savePromotion(actor,{title,description,end,active:true});
        break;
      }
      case 'teacher': {
        if (fields.length!==4 || !fields[3]) throw new InputError('Нужны логин, имя, предметы и Telegram ID. ID можно узнать командой /id.');
        const [login,name,subjects,telegramId]=fields;
        store.saveTeacher(actor,{login,name,subjects,telegramId,create:true,password:randomBytes(24).toString('base64url')});
        break;
      }
      case 'program': {
        if (fields.length!==4) throw new InputError('Укажите название, классы, предметы и описание через знак |.');
        const [title,gradesLine,subjectsLine,description]=fields;
        const grades=gradesLine.split(',').map(value=>Number(value.trim()));
        store.saveProgram(actor,{title,grades,subjects:subjectsLine.split(',').map(value=>value.trim()),description,level:grades.join(', ')+' класс',active:true});
        break;
      }
      case 'window': {
        const [teacher,program,date]=actor.role==='admin' ? fields : [actor.login,...fields];
        store.saveSlot(actor,{teacher,program,at:parseTime(date)});
        break;
      }
      default: return false;
    }
    drafts.delete(chat);
    await reply(chat,'Изменения сохранены.',[back]);
    return true;
  }

  async function handleAction(chat,actor,action) {
    const [,section,id,value]=action.split(':');
    const admin=actor.role==='admin';
    const data=store.office(actor);
    const lead=data.leads.find(item=>item.id===id);
    drafts.delete(chat);
    if (section==='menu') return menu(chat,actor);
    if (section==='publish' && admin && publishPages) {
      return reply(chat,'Опубликовать текущий каталог, цены, акции, оформление и открытые профили преподавателей?',[staffButton('Да, опубликовать','publish-confirm'),back]);
    }
    if (section==='publish-confirm' && admin && publishPages) {
      const changed=await publishPages();
      return reply(chat,changed?'Витрина поставлена на обновление в GitHub Pages.':'Витрина уже показывает актуальный каталог.',[back]);
    }
    if (section==='leads') return reply(chat,data.leads.length?'Последние заявки':'Заявок пока нет.',[
      ...data.leads.slice(0,10).map(item=>staffButton(`${item.subject} · ${statuses[item.status]}`,'lead:'+item.id)),back
    ]);
    if (section==='lead' && lead) {
      const lesson=data.slots.find(item=>item.id===lead.slot);
      const info=[`Заявка №${lead.id}`,lead.full_name,`${lead.subject}, ${lead.grade} класс`,statuses[lead.status],
        lesson ? atLabel(lesson.at)+' · '+lesson.teacher_name : lead.requested_at ? 'Запрошено: '+atLabel(lead.requested_at) : 'Время пока не назначено.'];
      if (admin) info.push('Телефон: '+lead.contact);
      return reply(chat,info.filter(Boolean).join('\n'),[
        ...(admin ? [staffButton('Назначить время','times:'+id)] : []),
        ...(lesson ? [staffButton('Отметить пробный проведённым','attended:'+id)] : []),back
      ]);
    }
    if (section==='times' && admin && lead) {
      const windows=data.slots.filter(slot=>slot.kind==='trial' && slot.program===lead.program && !slot.lead_id && slot.at>Date.now()).sort((a,b)=>a.at-b.at).slice(0,10);
      return reply(chat,windows.length?'Выберите преподавателя и время.':'Свободных окон для этой программы пока нет.',[
        ...windows.map(slot=>staffButton(atLabel(slot.at)+' · '+slot.teacher_name,'assign:'+id+':'+slot.id)),back
      ]);
    }
    if (section==='assign' && admin && lead) {
      store.setLead(actor,id,{status:'booked',slot:Number(value),teacher:''});
      return reply(chat,'Пробный урок назначен.',[staffButton('Посмотреть заявку','lead:'+id),back]);
    }
    if (section==='attended' && lead?.slot) {
      store.setLead(actor,id,{status:'attended'});
      return reply(chat,'Урок отмечен проведённым.',[back]);
    }
    if (section==='agenda' || (section==='schedule' && admin)) {
      const lessons=data.slots.filter(slot=>(section==='agenda' || slot.teacher===id) && slot.at>=Date.now()).sort((a,b)=>a.at-b.at).slice(0,14);
      const lines=lessons.map(slot=>`${atLabel(slot.at)} · ${slot.title || data.programs.find(item=>item.id===slot.program)?.title || slot.program}\n${slot.teacher_name} · ${slot.lead_id || slot.kind==='lesson'?'занятие':'свободное окно'}`);
      return reply(chat,lines.length?lines.join('\n\n'):'Предстоящих занятий пока нет.',[staffButton('Добавить окно','window'),back]);
    }
    if (section==='window') {
      const programs=data.programs.filter(program=>program.active).map(program=>program.id+' — '+program.title).join('\n');
      return ask(chat,'window',`Отправьте ${admin?'логин преподавателя | ':''}код программы | дата и время (мск).\nПример: ${admin?'tutor | ':''}oge | 12.01.2027 18:30\n\n${programs}`);
    }
    if (section==='teachers' && admin) return reply(chat,'Преподаватели и их расписание',[
      ...data.teachers.slice(0,12).map(person=>staffButton(person.name,'schedule:'+person.login)),
      staffButton('Добавить преподавателя','teacher'),back
    ]);
    if (section==='teacher' && admin) return ask(chat,'teacher','Отправьте латинский логин, имя, предметы и Telegram ID через знак |. Пример: tutor | Анна Иванова | Математика | 123456789');
    if (section==='programs' && admin) {
      const list=data.programs.filter(program=>program.active).slice(0,12).map(program=>'• '+program.title+' · '+program.level).join('\n');
      return reply(chat,list||'Опубликованных программ пока нет.',[staffButton('Добавить программу','program'),back]);
    }
    if (section==='program' && admin) return ask(chat,'program','Отправьте название | классы через запятую | предметы через запятую | описание. Пример: Разбор школьных задач | 8, 9 | Математика | Практика по темам школьной программы');
    if (section==='plans' && admin) return reply(chat,'Выберите тариф, чтобы изменить цену.',[
      ...data.plans.map(plan=>staffButton(plan.name+' · '+money.format(plan.price)+' ₽','price:'+plan.id)),back
    ]);
    if (section==='price' && admin && data.plans.some(plan=>plan.id===id)) return ask(chat,'price','Введите новую цену в рублях за месяц.',id);
    if (section==='promotions' && admin) return reply(chat,'Действующие акции\n'+(store.catalog().promotions.map(promo=>'• '+promo.title).join('\n') || 'Список пуст.'),[staffButton('Добавить объявление','promo'),back]);
    if (section==='promo' && admin) return ask(chat,'promo','Отправьте название | условия | дата окончания (ГГГГ-ММ-ДД). Дату можно опустить.');
    if (section==='seasons' && admin) return reply(chat,'Выберите оформление витрины и мини-приложения.',[...Object.entries(seasonNames).map(([key,label])=>staffButton(label,'season:'+key)),back]);
    if (section==='season' && admin && Object.hasOwn(seasonNames,id)) {
      store.saveBrand(actor,{...data.brand,season:id});
      return reply(chat,'Оформление сохранено.',[back]);
    }
    return reply(chat,'Действие недоступно. Откройте кабинет заново.',[back]);
  }

  return async function staffDesk(chat,message,callback) {
    const command=message?.text?.trim() ?? '';
    const from=callback?.from?.id ?? message?.from?.id;
    const isOwner=String(from)===chat;
    const invited=!callback && /^\/start(?:@\w+)?\s+staff_([\w-]{32})$/.exec(command);
    if (invited) {
      if (isOwner && store.redeemStaffInvite(invited[1],chat)) await reply(chat,'Telegram привязан. Чтобы войти, отправьте /admin. Кабинет откроется после нажатия кнопки.');
      return true;
    }
    const requested=!callback && /^\/admin(?:@\w+)?$/i.test(command);
    const staffCallback=typeof callback?.data==='string' && callback.data.startsWith('staff:');
    if (staffCallback) await api('answerCallbackQuery',{callback_query_id:callback.id});
    const actor=isOwner ? store.staffForTelegram(chat) : null;
    if (!actor) return Boolean(requested || staffCallback);
    if (requested) {
      drafts.delete(chat);
      await reply(chat,'Вход в управление школой',[staffButton('Открыть кабинет','menu')]);
      return true;
    }
    const draft=drafts.get(chat);
    if (!staffCallback && (!draft || draft.expires<Date.now() || !command || command.startsWith('/'))) {
      if (command==='/cancel' || draft?.expires<Date.now()) drafts.delete(chat);
      return false;
    }
    try {
      if (staffCallback) await handleAction(chat,actor,callback.data);
      else await handleDraft(chat,actor,draft,command);
    } catch (error) {
      if (!(error instanceof InputError)) throw error;
      await reply(chat,error.message,[back]);
    }
    return true;
  };
}
