import { randomBytes } from 'node:crypto';
import { money,palettes,seasonNames,slotDate,statuses } from '../shared/catalog.mjs';
import { InputError } from './store.mjs';
import { campaignDesk } from './telegram-campaigns.mjs';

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

export function createStaffDesk(store,api,send,staffUrl,publishPages,botName) {
  const mail=campaignDesk(store,api,botName);
  const drafts=new Map();
  const reply=(chat,text,rows=[])=>send(chat,text,rows.length ? {inline_keyboard:rows} : undefined);
  const ask=(chat,action,text,id='')=>{
    for (const [key,draft] of drafts) if (draft.expires<Date.now()) drafts.delete(key);
    drafts.set(chat,{action,id,expires:Date.now()+10*60000});
    return reply(chat,text,[back]);
  };
  const menu=(chat,actor)=>{
    const buttons=[staffButton('Расписание','agenda')];
    if (actor.role==='admin') buttons.push(staffButton('Заявки','leads'),staffButton('Преподаватели','teachers'),staffButton('Программы и услуги','programs'),staffButton('Тарифы','plans'),staffButton('Акции','promotions'),staffButton('Рассылка','campaign'),staffButton('Оформление','appearance'));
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
        if (fields.length<2 || fields.length>6) throw new InputError('Отправьте название, условия, дату окончания, код тарифа, процент и период через знак |.');
        const [title,description,end='',plan='',discount='',period='']=fields;
        const previous=store.office(actor).promotions.find(promo=>promo.id===draft.id);
        store.savePromotion(actor,{...previous,title,description,end,plan,discount,firstMonth:period==='1',active:previous?.active ?? true});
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
        const [teacher,program,subject,date]=fields;
        store.saveSlot(actor,{teacher,program,subject,at:parseTime(date)});
        break;
      }
      case 'lesson': {
        const [teacher,program,subject,date,title,minutes,meeting,student]=fields;
        store.saveSlot(actor,{teacher,program,subject,at:parseTime(date),kind:'lesson',title,minutes,meeting,student});
        break;
      }
      case 'move': {
        store.updateLesson(actor,{id:Number(draft.id),at:parseTime(text)});
        break;
      }
      case 'school-name': {
        store.saveBrand(actor,{...store.office(actor).brand,name:text});
        break;
      }
      case 'school-copy': {
        if (fields.length!==2) throw new InputError('Отправьте заголовок и текст первого экрана через знак |.');
        const [headline,tagline]=fields;
        store.saveBrand(actor,{...store.office(actor).brand,headline,tagline});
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
    if (!admin && section!=='agenda') return reply(chat,'Расписание доступно в вашем кабинете.',[staffButton('Мои уроки','agenda'),back]);
    if (section==='campaign') {
      const current=mail.screen(actor);
      return reply(chat,current.text,[...current.rows,back]);
    }
    if (section==='campaign-edit') return ask(chat,'campaign-edit','Отправьте текст рассылки или фото с подписью. Текст до 480 символов. Чтобы убрать изображение, напишите «Без фото».');
    if (section==='campaign-time') return ask(chat,'campaign-time','Отправьте время (мск) и последний день через |. Формат: 18:00 | ГГГГ-ММ-ДД');
    if (section==='campaign-preview') {
      await mail.preview(chat,actor);
      return reply(chat,'Предпросмотр открыт в этом чате.',[staffButton('К рассылке','campaign')]);
    }
    if (section==='campaign-send') return reply(chat,'Поставить сегодняшнее сообщение в очередь для подписчиков акций?',[
      staffButton('Подтвердить отправку','campaign-confirm'),staffButton('К рассылке','campaign')
    ]);
    if (section==='campaign-confirm') {
      const count=store.campaigns.sendToday(actor,store.catalog(),botName);
      return reply(chat,`В очереди получателей: ${count}.`,[staffButton('К рассылке','campaign')]);
    }
    if (section==='campaign-daily') return reply(chat,'Включить ежедневную отправку подписчикам по указанному времени и до даты окончания?',[
      staffButton('Включить расписание','campaign-enable'),staffButton('К рассылке','campaign')
    ]);
    if (section==='campaign-enable' || section==='campaign-pause') {
      const on=section==='campaign-enable';
      store.campaigns.setDaily(actor,on,store.catalog(),botName);
      return reply(chat,on?'Расписание включено.':'Расписание приостановлено.',[staffButton('К рассылке','campaign')]);
    }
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
      const windows=data.slots.filter(slot=>slot.kind==='trial' && slot.program===lead.program && (!slot.subject || slot.subject===lead.subject) && !slot.lead_id && slot.at>Date.now()).sort((a,b)=>a.at-b.at).slice(0,10);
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
      const lines=lessons.map(slot=>{
        const pupil=data.leads.find(item=>item.id===(slot.lead_id || slot.student_lead));
        return `${atLabel(slot.at)} · ${slot.title || slot.subject || pupil?.subject || data.programs.find(item=>item.id===slot.program)?.title || slot.program}\n${[pupil?.full_name,admin?slot.teacher_name:'',slot.lead_id || slot.kind==='lesson'?'занятие':'свободное окно',admin?'':slot.meeting].filter(Boolean).join(' · ')}`;
      });
      return reply(chat,lines.length?lines.join('\n\n'):'Предстоящих занятий пока нет.',admin ?
        [...lessons.slice(0,8).map(slot=>staffButton(atLabel(slot.at)+' · '+slot.teacher_name,'slot:'+slot.id)),staffButton('Добавить окно','window'),staffButton('Добавить урок','lesson'),back] : [back]);
    }
    if (section==='window' || section==='lesson') {
      const programs=data.programs.filter(program=>program.active).map(program=>program.id+' — '+program.subjects.join(', ')).join('\n');
      return ask(chat,section,`Отправьте логин преподавателя | код программы | предмет | дата и время (ДД.ММ.ГГГГ чч:мм мск)${section==='lesson'?' | тема | минуты | ссылка (если есть) | номер заявки ученика (если есть)':''}.\n\n${programs}`);
    }
    const selectedSlot=['slot','move','remove','remove-confirm'].includes(section) && data.slots.find(item=>item.id===Number(id));
    if (selectedSlot && section==='slot') {
      return reply(chat,`${atLabel(selectedSlot.at)} · ${selectedSlot.teacher_name}\n${selectedSlot.subject || selectedSlot.title || 'Пробный урок'}`,[
        staffButton('Перенести','move:'+id),staffButton('Убрать из расписания','remove:'+id),back
      ]);
    }
    if (selectedSlot && section==='move') return ask(chat,'move','Отправьте новую дату и время по Москве в формате ДД.ММ.ГГГГ чч:мм.',id);
    if (selectedSlot && section==='remove') return reply(chat,'Убрать занятие? Связанная заявка сохранится в списке администратора.',[staffButton('Подтвердить отмену','remove-confirm:'+id),back]);
    if (selectedSlot && section==='remove-confirm') {
      store.removeSlot(actor,Number(id),true);
      return reply(chat,'Занятие убрано из расписания.',[staffButton('Расписание','agenda'),back]);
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
    if (section==='promotions') return reply(chat,'Акции школы',[
      ...data.promotions.slice(-14).reverse().map(promo=>staffButton((promo.active?'':'Скрыта · ')+promo.title,'promo-card:'+promo.id)),
      staffButton('Добавить акцию','promo'),back
    ]);
    const promo=data.promotions.find(item=>item.id===id);
    if (section==='promo-card' && promo) return reply(chat,[promo.title,promo.description,promo.end&&('До '+promo.end+' включительно'),promo.discount&&('Скидка '+promo.discount+'%'+(promo.firstMonth?' на первый месяц':''))].filter(Boolean).join('\n'),[
      staffButton('Редактировать','promo:'+id),staffButton(promo.active?'Скрыть':'Показывать','promo-toggle:'+id),back
    ]);
    if (section==='promo-toggle' && promo) {
      store.savePromotion(actor,{...promo,active:!promo.active});
      return reply(chat,'Изменения сохранены.',[staffButton('К акции','promo-card:'+id),back]);
    }
    if (section==='promo' && (!id || promo)) return ask(chat,'promo',`Отправьте название | условия | дата окончания (ГГГГ-ММ-ДД) | код тарифа | % | 1 для скидки на первый месяц. Для объявления достаточно названия и условий.\n\n${data.plans.map(plan=>plan.id+' — '+plan.name).join('\n')}${promo?'\n\nТекущие поля:\n'+[promo.title,promo.description,promo.end,promo.plan,promo.discount || '',promo.firstMonth?'1':''].join(' | '):''}`,id);
    if (section==='appearance') return reply(chat,'Оформление мини-приложения',[
      staffButton('Сезон','seasons'),staffButton('Палитра','palettes'),staffButton('Название школы','school-name'),staffButton('Текст первого экрана','school-copy'),back
    ]);
    if (section==='school-name') return ask(chat,'school-name','Отправьте название школы.');
    if (section==='school-copy') return ask(chat,'school-copy','Отправьте заголовок и текст первого экрана через знак |.');
    if (section==='palettes') return reply(chat,'Выберите палитру.',[...Object.entries(palettes).map(([key,label])=>staffButton(label,'palette:'+key)),back]);
    if (section==='palette' && Object.hasOwn(palettes,id)) {
      store.saveBrand(actor,{...data.brand,palette:id});
      return reply(chat,'Палитра сохранена.',[back]);
    }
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
    if (!staffCallback && (!draft || draft.expires<Date.now() || (!command && !message.photo?.length) || command.startsWith('/'))) {
      if (command==='/cancel' || draft?.expires<Date.now()) drafts.delete(chat);
      return false;
    }
    try {
      if (staffCallback) await handleAction(chat,actor,callback.data);
      else if (draft.action.startsWith('campaign-') && actor.role==='admin') {
        if (draft.action==='campaign-time' && !command) throw new InputError('Отправьте время и дату текстом.');
        mail.storeDraft(actor,message,draft.action);
        drafts.delete(chat);
        await reply(chat,'Черновик сохранён.',[staffButton('К рассылке','campaign')]);
      } else if (command) await handleDraft(chat,actor,draft,command);
    } catch (error) {
      if (!(error instanceof InputError)) throw error;
      await reply(chat,error.message,[back]);
    }
    return true;
  };
}
