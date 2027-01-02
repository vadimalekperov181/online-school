import { randomUUID } from 'node:crypto';
import { features,money,planOffer,schoolDate,schoolTime,slotDate,sources,statuses,trialPlanOffer } from '../shared/catalog.mjs';
import { familyPhone,fullName } from '../shared/trial.mjs';
import { eligibleOptions,quizChannel,quizLevel,quizSteps,quizSummary,quizTime,slotPreference,subjectEntry } from '../shared/qualification.mjs';
import { learnerStages } from '../shared/student-labels.mjs';
import { InputError } from './store.mjs';

const esc=value=>String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const when=at=>slotDate.format(at)+' мск';
const buttons=items=>Object.entries(items).map(([key,label])=>[[label,key]]);
const b=(label,action,style)=>[label,action,style];
const menu=b('Главное меню','home');
const study=b('Моё обучение','study');
const homeRows=[[b('Записаться на пробный','begin','success')],[b('Программы','programs'),b('Цены и акции','prices')],[study,b('Задать вопрос','help')]];
const steps={role:'Для кого подбираем занятия?',entry:'Что хотите изучать?',grade:'В каком классе учится школьник?',
  level:'Насколько уверенно сейчас?',time:'Когда удобнее заниматься?',channel:'Как вы о нас узнали?'};
const levels={hard:'Сложно разобраться',gaps:'Есть пробелы',grow:'Хочу улучшить результат',exam:'Готовлюсь к экзамену'};
const times={morning:'Утро',after:'После школы',evening:'Вечер',weekend:'Выходные'};
const replyWithStatus=(role,text)=>role==='parent'?text:'🐯 '+text;
const progress=(completed,total)=>Array.from({length:10},(_,i)=>i<Math.round(10*completed/total)?'▰':'▱').join('');

export function chatSchool(store,api,{botName,appUrl,privacyUrl,enabled}) {
  const send=(chat,text,reply_markup)=>api('sendMessage',{chat_id:chat,text,reply_markup,parse_mode:'HTML',link_preview_options:{is_disabled:true}});
  const catalog=()=>store.catalog();
  const current=chat=>store.loadConversation(chat) ?? {};
  const keyboard=(rows,rev)=>({inline_keyboard:rows.map(row=>row.map(([text,action,style])=>
    typeof action==='object'?{text,...action,style}:{text,callback_data:`edu:${rev}:${action}`,style}
  ))});

  async function show(chat,state,text,rows=[],callback=null,replyKeyboard=null) {
    const rev=randomUUID().slice(0,8);
    const markup=replyKeyboard ?? keyboard(rows,rev);
    if (!replyKeyboard && callback?.message?.message_id && !callback.message.photo) {
      try {
        await api('editMessageText',{chat_id:chat,message_id:callback.message.message_id,text,reply_markup:markup,
          parse_mode:'HTML',link_preview_options:{is_disabled:true}});
      } catch (error) {
        if (error.code!==400) throw error;
        await send(chat,text,markup);
      }
    } else await send(chat,text,markup);
    store.saveConversation(chat,{...current(chat),edu:{...state,rev}});
  }

  function showHome(chat,source='direct',callback=null) {
    const name=esc(catalog().brand.name);
    const rows=[...homeRows];
    if (appUrl) rows.push([b('Открыть мини-приложение',{web_app:{url:appUrl}})]);
    return show(chat,{page:'home',source},`🐯 <b>Штрих · ${name}</b>\n\nПодготовка к ОГЭ, ЕГЭ и занятия по школьным предметам. На бесплатном пробном разберём одну сложную тему и наметим план.`,rows,callback);
  }

  const start=(chat,source='direct',callback=null,plan)=>renderQuiz(chat,{page:'quiz',step:'role',source,plan,form:{}},callback);
  async function renderQuiz(chat,state,callback=null) {
    const {step,form}=state;
    const back=step==='role'?[menu]:[b('Назад','back'),menu];
    const q=(rows,message=steps[step])=>show(chat,state,`<b>Подбор урока · ${quizSteps.indexOf(step)+1}/6</b>\n\n${message}`,[...rows,back],callback);
    if (step==='role') return q([[b('Для себя','self'),b('Для ребёнка','parent','primary')]]);
    if (step==='entry') return q(buttons(subjectEntry));
    if (step==='grade') {
      const grades=Array.from({length:11},(_,i)=>b(String(i+1),'g'+(i+1)));
      return q([grades.slice(0,4),grades.slice(4,8),[...grades.slice(8),b('Взрослый','g0')]]);
    }
    if (step==='level') return q(buttons(levels),form.role==='self'?'Как у тебя сейчас с предметом?':steps.level);
    if (step==='time') return q([[b('Утро','morning'),b('После школы','after')],[b('Вечер','evening'),b('Выходные','weekend')]]);
    if (step==='channel') return q(buttons(quizChannel));
    if (step==='choose') {
      const items=eligibleOptions(catalog(),form).slice(0,22);
      if (!items.length) return show(chat,state,`<b>Подходящей программы пока нет</b>\n\nСейчас школа ведёт занятия по направлениям из каталога. Можно поменять класс или предмет.`,
        [[b('Выбрать предмет','redo-entry'),b('Выбрать класс','redo-grade')],[b('Программы','programs'),menu]],callback);
      return show(chat,{...state,candidates:items},'<b>Что именно разберём?</b>\n\nВыберите направление по вашему классу.',
        [...items.map((item,index)=>[b(item.label,'item'+index)]),[b('Назад','redo-grade'),menu]],callback);
    }
    if (step==='summary') {
      return show(chat,state,`<b>Итак, что ищем</b>\n\n${esc(quizSummary(form))}.\n\nПодобрать преподавателя?`,[
        [b('Подобрать преподавателя','pick','success')],[b('Изменить ответы','back'),menu]
      ],callback);
    }
    if (step==='age') return show(chat,state,'<b>Кто оформит запись?</b>\n\nДля записи школьника младше 18 лет заявку подтверждает родитель.',[
      [b('Мне уже 18','adult')],[b('Передать выбор родителю','share','primary')],[b('Назад','back'),menu]
    ],callback);
    if (step==='share') {
      const link=`https://t.me/${botName}?start=parent_${state.invite}`;
      return show(chat,state,`<b>Готово, выбор сохранён</b>\n\n${esc(quizSummary(form))}. Отправь ссылку родителю. Он сможет выбрать время и оставить контакт.`,[
        [b('Отправить родителю',{url:'https://t.me/share/url?url='+encodeURIComponent(link)},'primary')],[menu]
      ],callback);
    }
    if (step==='slot') {
      if (!enabled) return show(chat,state,'Запись на пробный пока закрыта. Можно посмотреть программы и тарифы.',[homeRows[1],[menu]],callback);
      const slots=store.availableSlots(form.program,form.subject);
      const matches=slots.filter(slot=>slotPreference(slot,form.time));
      const ordered=[...matches,...slots.filter(slot=>!matches.includes(slot))].slice(0,6);
      const details=matches.length?'Сначала показали время, которое подходит по вашим ответам.':slots.length?
        'В выбранное время пока нет свободного окна. Вот другие варианты.' : 'Школа предложит удобное время после заявки.';
      return show(chat,state,`<b>Время пробного · 30 минут</b>\n\n${details}`,[
        ...ordered.map(slot=>[b(`${when(slot.at)} · ${slot.teacher}`,'slot'+slot.id)]),
        [b('Подберите время для меня','later','primary')],[b('Назад','back'),menu]
      ],callback);
    }
    if (step==='consent') {
      const link=privacyUrl?`\n<a href="${esc(privacyUrl).replaceAll('"','&quot;')}">Как используются данные</a>`:'';
      return show(chat,state,`<b>Пара деталей для записи</b>\n\nФИО ученика и телефон нужны, чтобы связаться по уроку. В этом чате можно получать напоминания. Их можно отключить в «Моё обучение».${link}`,[
        [b('Согласен, продолжить','agree','success')],[b('Назад','back'),menu]
      ],callback);
    }
    if (step==='name') return show(chat,state,'<b>Как зовут ученика?</b>\n\nВведите фамилию и имя. Отчество можно добавить, если есть.',[[b('Назад','back'),menu]],callback);
    if (step==='phone') return show(chat,state,'<b>Телефон для связи</b>\n\nПоделитесь своим номером кнопкой или введите его с кодом страны.',[],null,{
      keyboard:[[{text:'Поделиться моим телефоном',request_contact:true}],[{text:'/cancel'}]],resize_keyboard:true,one_time_keyboard:true
    });
    if (step==='review') {
      return show(chat,state,`<b>Проверьте заявку</b>\n\n${esc(form.name)} · ${esc(quizSummary(form))}\n${esc(form.phone)}\n${state.slot?esc(when(state.slotAt)):'Школа предложит удобное время.'}`,[
        [b('Отправить заявку','submit','success')],[b('Изменить данные','back'),menu]
      ],callback);
    }
  }

  async function quizAction(chat,state,action,callback) {
    const {step,form}=state;
    const next=(step,patch={},other={})=>renderQuiz(chat,{...state,...other,step,form:{...form,...patch}},callback);
    const previous={entry:'role',grade:'entry',choose:'grade',level:'grade',time:'level',channel:'time',
      summary:'channel',age:'summary',slot:'summary',consent:'slot',name:'consent',review:'name'};
    if (action==='back' && previous[step]) return next(previous[step]);
    if (action==='redo-entry' && step==='choose') return next('entry');
    if (action==='redo-grade' && step==='choose') return next('grade');
    if (step==='role' && ['self','parent'].includes(action)) return next('entry',{role:action});
    if (step==='entry' && Object.hasOwn(subjectEntry,action)) return next('grade',{entry:action});
    if (step==='grade' && /^g(?:[0-9]|1[01])$/.test(action)) {
      const grade=Number(action.slice(1));
      const items=eligibleOptions(catalog(),{...form,grade});
      return items.length===1 ? next('level',{grade,...items[0]}) : next('choose',{grade,subject:'',program:''});
    }
    if (step==='choose' && /^item\d+$/.test(action)) {
      const item=state.candidates?.[Number(action.slice(4))];
      if (item && eligibleOptions(catalog(),form).some(option=>option.program===item.program && option.subject===item.subject)) return next('level',item);
      return next('choose');
    }
    if (step==='level' && Object.hasOwn(quizLevel,action)) return next('time',{level:action});
    if (step==='time' && Object.hasOwn(quizTime,action)) return next('channel',{time:action});
    if (step==='channel' && Object.hasOwn(quizChannel,action)) return next('summary',{channel:action});
    if (step==='summary' && action==='pick') return next(form.role==='self'&&!form.adult?'age':'slot');
    if (step==='age' && action==='adult') return next('slot',{adult:true});
    if (step==='age' && action==='share') {
      const invite=store.learning.invite({form:{...form,role:'parent'},source:state.source,plan:state.plan});
      return next('share',{}, {invite});
    }
    if (step==='slot' && (action==='later'||/^slot\d+$/.test(action))) {
      const slot=action==='later'?null:store.availableSlots(form.program,form.subject).find(item=>item.id===Number(action.slice(4)));
      if (action!=='later' && !slot) return show(chat,state,'Это окно уже заняли. Нажмите «Обновить время», чтобы увидеть доступные варианты.',[[b('Обновить время','reload')],[menu]],callback);
      return next('consent',{}, {slot:slot?.id ?? null,slotAt:slot?.at});
    }
    if (step==='slot' && action==='reload') return next('slot');
    if (step==='consent' && action==='agree') return next('name',{}, {requestKey:state.requestKey || randomUUID()});
    if (step==='review' && action==='submit') {
      if (!enabled) return show(chat,state,'Запись сейчас закрыта. Попробуйте позже.',[[menu]],callback);
      try {
        const qualification={level:form.level,time:form.time,channel:form.channel,entry:form.entry};
        const result=store.submit({fullName:form.name,contact:form.phone,grade:form.grade,program:form.program,subject:form.subject,slot:state.slot,
          role:form.role==='parent'?'parent':'adult',consent:true,source:state.source,plan:state.plan,requestKey:state.requestKey},
        'telegram',{chat,notify:true,requireIdentity:true,allowPreference:true,qualification});
        const date=result.booking?when(result.booking.at)+' · '+result.booking.teacher:'Школа свяжется с вами и предложит время.';
        return show(chat,{page:'saved',source:state.source},`<b>${replyWithStatus(form.role,'Заявка №'+result.id+' принята')}</b>\n\n${esc(form.subject)} · ${form.grade} класс\n${esc(date)}`,[
          [study,b('Получать предложения',{callback_data:'promo:menu'})],[menu]
        ],callback);
      } catch (error) {
        if (!(error instanceof InputError)) throw error;
        if (error.status===409) return show(chat,{...state,step:'slot'},esc(error.message),[[b('Выбрать другое время','reload')],[menu]],callback);
        return show(chat,state,esc(error.message),[[b('Изменить данные','back')],[menu]],callback);
      }
    }
  }

  async function cabinet(chat,id=null,callback=null) {
    const students=store.learning.students(chat);
    const state={page:'study',source:current(chat).edu?.source ?? 'direct',id};
    if (!students.length) return show(chat,state,'<b>Моё обучение</b>\n\nЗдесь появятся записи, уроки и прогресс, когда школа начнёт вести занятия в этом чате.',[
      [b('Записаться на пробный','begin','success')],[menu]
    ],callback);
    if (!id && students.length>1) return show(chat,state,'<b>Моё обучение</b>\n\nВыберите ученика и предмет.',[
      ...students.map(item=>[b([item.full_name,item.subject].filter(Boolean).join(' · '),'p'+item.id)]),[menu]
    ],callback);
    const data=store.learning.student(chat,id ?? students[0].id);
    if (!data) return cabinet(chat,null,callback);
    const {lead,info}=data;
    state.id=lead.id;
    const topic=info?.topic?'\nТекущая тема: '+esc(info.topic):'';
    const progressLine=info?.total?`\n${progress(info.completed,info.total)}  ${info.completed} из ${info.total} тем`:'';
    const streak=data.streak?`\nСерия посещений: ${data.streak}${data.streak>=5?' · ★ 5 занятий подряд':''}`:'';
    return show(chat,state,`<b>${lead.role==='parent'?'Как успехи?':'Моё обучение'}</b>\n\n${esc(lead.full_name || lead.subject)} · ${esc(lead.subject)}\n${learnerStages[data.stage]} · ${statuses[lead.status]}${topic}${progressLine}${streak}\nОстаток занятий: ${data.remaining ?? 'пока не указан'}`,[
      [b('Расписание','schedule'),b('Домашнее задание','homework')],
      [b('Оплаты','payments'),b(data.reminders?'Пауза напоминаний':'Включить напоминания','mute')],
      ...(students.length>1?[[b('Сменить ученика','study')]]:[]),[menu]
    ],callback);
  }

  async function studyAction(chat,state,action,callback) {
    const data=store.learning.student(chat,state.id);
    if (!data) return cabinet(chat,null,callback);
    const {lead,info}=data;
    const back=[b('Моё обучение','p'+lead.id),menu];
    if (action==='mute') {store.learning.mute(chat,data.reminders);return cabinet(chat,lead.id,callback);}
    if (action==='schedule') {
      const upcoming=data.lessons.filter(item=>item.at>Date.now()).sort((a,b)=>a.at-b.at).slice(0,5);
      const copy=upcoming.map(item=>`${when(item.at)} · ${esc(item.title || item.subject || lead.subject)}\n${esc(item.teacher)}${item.response==='yes'?' · участие подтверждено':item.response==='no'?' · попросили связаться':''}`).join('\n\n');
      return show(chat,state,'<b>Ближайшие занятия</b>\n\n'+(copy || (lead.requested_at?'Школа подбирает время.':'Будущих занятий пока нет.')),[
        ...(upcoming[0]?[responseRow(lead.id,upcoming[0])]:[]),
        ...(upcoming[0]?.meeting?[[b('Открыть урок',{url:upcoming[0].meeting})]]:[]),back
      ],callback);
    }
    if (action==='payments') {
      const ledger=data.payments.slice(0,5).map(item=>`${money.format(item.amount)} ₽ · ${item.credits} занятий · до ${esc(item.until_day)}`).join('\n');
      return show(chat,state,'<b>Оплаты и абонемент</b>\n\n'+(ledger || 'Записей об оплате пока нет.')+(data.remaining===null?'':'\nОсталось занятий: '+data.remaining),[
        ...(info?.renew?[[b('Продлить абонемент',{url:info.renew},'success')]]:[]),back
      ],callback);
    }
    if (action==='homework') return show(chat,state,'<b>Домашнее задание</b>\n\n'+esc(info?.homework || 'Школа пока не добавила задание.'),[back],callback);
  }

  function formatLesson(chat,state,callback) {
    const media=catalog().brand.lessonMedia;
    return show(chat,{...state,page:'format'},'<b>Как проходит пробный урок</b>\n\n30 минут онлайн. Сначала преподаватель уточняет цель, затем вместе с учеником разбирает задачу и предлагает план подготовки.',[
      ...(media?[[b('Посмотреть фрагмент',{url:media})]]:[]),[b('Записаться','begin','success')],[menu]
    ],callback);
  }

  function responseRow(lead,slot) {
    return [b(slot.kind==='trial'?'Подтвердить':'Буду',`r-${lead}-${slot.id}-yes`,'success'),
      b(slot.kind==='trial'?'Перенести':'Не смогу',`r-${lead}-${slot.id}-no`)];
  }

  async function showPrices(chat,state,callback=null,planId='') {
    const current=catalog();
    const candidates=store.learning.planCandidates(chat,state.lead ?? null);
    const candidate=candidates.length===1 ? candidates[0] : null;
    const discount=store.learning.trialDiscount();
    const quote=plan=>candidate ? trialPlanOffer(plan,current.promotions,discount) : planOffer(plan,current.promotions);
    const plan=current.plans.find(item=>item.id===planId);
    const shown=plan?[plan]:current.plans;
    const copy=shown.map(item=>{
      const {price,promo}=quote(item);
      const afterTrial=trialPlanOffer(item,current.promotions,discount);
      const term=promo?.firstMonth?'за первый месяц':'в месяц';
      const includes=features.filter((_,index)=>item.features[index]);
      return `<b>${esc(item.name)} · ${money.format(price)} ₽ ${term}</b>\n${esc(item.description)}`+
        (includes.length?'\n'+includes.map(feature=>'• '+esc(feature)).join('\n'):'')+
        (promo?.firstMonth?`\nДалее ${money.format(item.price)} ₽ в месяц.`:'')+
        (!candidate && afterTrial.promo?.trial && afterTrial.price<price?
          `\nПосле пробного — ${money.format(afterTrial.price)} ₽ за первый месяц.`:'');
    }).join('\n\n');
    const subtitle=candidate?`Для заявки по предмету «${esc(candidate.subject)}».`:'Пробный урок бесплатный. Выберите тариф, чтобы посмотреть детали.';
    const rows=plan?[[b(candidates.length?'Передать выбор школе':'Записаться на пробный','chooseplan-'+plan.id,'success')],[b('Все тарифы','prices'),menu]]:
      [...current.plans.map(item=>[b(item.name,'pickplan-'+item.id)]),[b('Программы','programs'),b('Как проходит пробный','format')],[b('Акции и подписка',{callback_data:'promo:menu'}),menu]];
    return show(chat,{...state,page:'prices',lead:candidate?.id ?? state.lead,plan:plan?.id},`🧾 <b>${plan?'О тарифе':'Тарифы школы'}</b>\n${subtitle}\n\n${copy || 'Школа обновляет тарифы.'}`,rows,callback);
  }

  async function choosePlan(chat,state,planId,callback) {
    const current=catalog();
    const plan=current.plans.find(item=>item.id===planId);
    if (!plan) return showPrices(chat,state,callback);
    const candidates=store.learning.planCandidates(chat,state.lead ?? null);
    if (candidates.length>1) return show(chat,{...state,page:'prices',plan:plan.id},'Для какого ученика и предмета выбрать тариф?',[
      ...candidates.map(item=>[b(`${item.full_name || 'Ученик'} · ${item.subject}`.slice(0,75),'planlead-'+item.id)]),[b('Все тарифы','prices'),menu]
    ],callback);
    const candidate=candidates[0];
    if (!candidate && !state.lead) return start(chat,state.source,callback,plan.id);
    if (!candidate) return show(chat,{...state,page:'prices',lead:undefined},'Эта заявка уже закрыта или оплачена. Её можно проверить в разделе «Моё обучение».',[[study],[menu]],callback);
    const {price,promo}=trialPlanOffer(plan,current.promotions,store.learning.trialDiscount());
    store.learning.planRequest(chat,candidate.id,plan.id,price,promo?.firstMonth===true);
    return show(chat,{...state,page:'prices',lead:candidate.id,plan:plan.id},
      `✅ Школа получила ваш выбор — <b>${esc(plan.name)}</b>.\n${money.format(price)} ₽ ${promo?.firstMonth?'за первый месяц':'в месяц'}. Администратор свяжется с вами, чтобы согласовать начало занятий.`,
      [[study],[b('Все тарифы','prices'),menu]],callback);
  }

  async function handle(chat,message,callback) {
    if (String(callback?.from?.id ?? message.from?.id)!==chat) return false;
    const text=message.text?.trim() ?? '';
    const state=current(chat).edu;
    if (!callback) {
      if (text==='/cancel' && state?.page==='quiz') {
        if (state.step==='phone') await send(chat,'Открываю меню.',{remove_keyboard:true});
        await showHome(chat,state.source);return true;
      }
      if (text==='/trial') {await start(chat,state?.source);return true;}
      if (text==='/study' || text==='/my' || /^\/start(?:@\w+)? study$/.test(text)) {await cabinet(chat);return true;}
      const match=/^\/start(?:@\w+)?(?:\s+(\S+))?$/.exec(text);
      if (match) {
        const source=match[1] ?? '';
        if (state?.step==='phone') await send(chat,'Открываю меню.',{remove_keyboard:true});
        if (/^parent_[\w-]{12}$/.test(source)) {
          const item=store.learning.handoff(source.slice(7));
          if (item) await renderQuiz(chat,{...item,page:'quiz',step:'slot'});
          else await showHome(chat);
          return true;
        }
        if (!source || Object.hasOwn(sources,source)) {await showHome(chat,source || 'direct');return true;}
        if (source==='enroll') {await start(chat);return true;}
        if (/^prices(?:_[a-z0-9-]{1,32})?$/.test(source)) {await showPrices(chat,{source:'app'},null,source.slice(7));return true;}
      }
      if (state?.page==='quiz' && !text.startsWith('/')) {
        if (state.step==='name') {
          const name=fullName(text);
          if (!name) {await send(chat,'Укажите фамилию и имя. Например: Иванова Мария.');return true;}
          await renderQuiz(chat,{...state,step:'phone',form:{...state.form,name}});return true;
        }
        if (state.step==='phone') {
          if (message.contact && Number(message.contact.user_id)!==Number(message.from.id)) {
            await send(chat,'Отправьте свой телефон, пожалуйста.');return true;
          }
          const phone=familyPhone(message.contact?.phone_number ?? text);
          if (!phone) {await send(chat,'Проверьте номер или воспользуйтесь кнопкой «Поделиться моим телефоном».');return true;}
          await send(chat,'Телефон добавлен.',{remove_keyboard:true});
          await renderQuiz(chat,{...state,step:'review',form:{...state.form,phone}});return true;
        }
      }
      if (text==='/prices' || (!/пробн|бесплат/i.test(text) && /(?:^|\s)(?:тариф\p{L}*|стоимость|цен[ауые]|сколько стоит)(?=\s|[.!?,;:]|$)/iu.test(text))) {
        await showPrices(chat,{source:state?.source ?? 'direct',lead:state?.page==='prices'?state.lead:undefined});return true;
      }
      return false;
    }
    if (!callback.data?.startsWith('edu:')) return false;
    const [,rev,action]=callback.data.split(':');
    const response=/^r-([a-f0-9]{12})-(\d+)-(yes|no)$/.exec(action ?? '');
    const offer=/^trialprice-([a-f0-9]{12})$/.exec(action ?? '');
    if (!action || (!offer && !response && state?.rev!==rev)) {
      await api('answerCallbackQuery',{callback_query_id:callback.id,text:'Это меню устарело. Откройте /start.'});return true;
    }
    await api('answerCallbackQuery',{callback_query_id:callback.id});
    if (offer) {
      store.learning.noteReply(chat);
      const [candidate]=store.learning.planCandidates(chat,offer[1]);
      await showPrices(chat,{source:state?.source ?? 'direct',lead:candidate?.id});
    } else if (response) {
      try {
        store.learning.respond(chat,response[1],Number(response[2]),response[3]);
        await send(chat,response[3]==='yes'?'Участие подтверждено. До встречи на уроке!':'Передали школе, что вы не сможете прийти. Администратор увидит ответ в расписании.');
      } catch (error) {
        if (!(error instanceof InputError)) throw error;
        await send(chat,esc(error.message));
      }
    } else if (action==='home') await showHome(chat,state.source,callback);
    else if (action==='begin' || /^plan\d+$/.test(action)) await start(chat,state.source,callback,catalog().plans[Number(action.slice(4))]?.id);
    else if (action==='study') await cabinet(chat,null,callback);
    else if (/^p[a-f0-9]{12}$/.test(action)) await cabinet(chat,action.slice(1),callback);
    else if (action==='programs') await show(chat,{...state,page:'programs'},'<b>Программы школы</b>\n\n'+(catalog().programs.map(program=>'<b>'+esc(program.title)+'</b> · '+esc(program.level)+'\n'+esc(program.subjects.join(', '))+'\n'+esc(program.description)).join('\n\n')||'Список программ обновляется.').slice(0,3600),[[b('Подобрать программу','begin','success'),b('Тарифы','prices')],[menu]],callback);
    else if (action==='prices') {store.learning.noteReply(chat);await showPrices(chat,state,callback);}
    else if (action.startsWith('pickplan-')) await showPrices(chat,state,callback,action.slice(9));
    else if (action.startsWith('chooseplan-')) await choosePlan(chat,state,action.slice(11),callback);
    else if (/^planlead-[a-f0-9]{12}$/.test(action)) await showPrices(chat,{...state,lead:action.slice(9)},callback,state.plan);
    else if (action==='help') await show(chat,{...state,page:'help'},'<b>Вопрос Штриху</b>\n\nНапишите, что хотите узнать. Например: «Подготовка к ОГЭ по математике, 9 класс» или «Сколько стоит пробный урок?»',[[b('Как проходит урок','format'),menu]],callback);
    else if (action==='format') await formatLesson(chat,state,callback);
    else if (state.page==='quiz') await quizAction(chat,state,action,callback);
    else if (state.page==='study') await studyAction(chat,state,action,callback);
    return true;
  }

  async function notify(now=Date.now()) {
    let processed=0;
    for (const job of store.learning.due(now)) {
      if (processed>=12) break;
      if (!store.learning.claim(job.key,now)) continue;
      processed++;
      const rows=job.slot?[responseRow(job.lead,job.slot),...(job.slot.meeting?[[b('Подключиться',{url:job.slot.meeting})]]:[])]:
        job.trialOffer?[[b('Хочу тариф','trialprice-'+job.lead,'success')]]:
        job.button?[[b('Продлить абонемент',{url:job.button},'primary')]]:[];
      try {
        await send(job.chat,esc(job.text)+(job.slot?'\n\n'+esc(when(job.slot.at))+' · '+esc(job.slot.teacher):''),keyboard(rows,'reminder'));
        store.learning.finish(job.key,'sent');
      } catch (error) {
        if (error.code===429) {store.learning.clear(job.key);return;}
        store.learning.finish(job.key,'failed');
        if (!error.code || error.code>=500) return;
      }
    }
    const owner=store.adminTelegram();
    const weekday=new Intl.DateTimeFormat('en',{timeZone:'Europe/Moscow',weekday:'short'}).format(now);
    if (!owner || weekday!=='Mon' || schoolTime.format(now)<'09:00' || !store.learning.preferences({role:'admin'}).report) return;
    const key='report:'+schoolDate.format(now);
    if (!store.learning.claim(key,now)) return;
    const result=store.learning.report(now-7*86400000);
    try {
      await send(owner,`<b>Отчёт за 7 дней</b>\n\nЗаявок: ${result.leads}\nПробных проведено: ${result.attended}\nОплативших учеников: ${result.paid.n}\nПоступления по учёту: ${money.format(result.paid.amount || 0)} ₽\nВернулись к занятиям: ${result.returns}\nДоставлено напоминаний: ${result.reminders}`);
      store.learning.finish(key,'sent');
    } catch (error) {
      if (error.code===429) store.learning.clear(key);
      else store.learning.finish(key,'failed');
    }
  }
  return {handle,start,home:showHome,notify};
}
