import { randomUUID } from 'node:crypto';
import { changeJourney, newJourney, renderJourney } from '../shared/journey.mjs';
import { advise } from '../shared/assistant.mjs';
import { money,slotDate,statuses } from '../shared/catalog.mjs';
import { InputError } from './store.mjs';
import { createStaffDesk } from './telegram-staff.mjs';
import { telegramTrial } from './telegram-trial.mjs';
import { telegramOffers } from './telegram-campaigns.mjs';
import { chatSchool } from './chat-school.mjs';
import { quizChannel,quizLevel,quizTime } from '../shared/qualification.mjs';

const pause = ms => new Promise(resolve => setTimeout(resolve,ms));

export function botTransport(token) {
  return async (method, body = {}, timeout = 12000) => {
    const response = await fetch('https://api.telegram.org/bot'+token+'/'+method, {
      method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(timeout)
    });
    const data = await response.json();
    if (!data.ok) throw Object.assign(new Error('Telegram '+method+' HTTP '+data.error_code),{code:data.error_code,retryAfter:data.parameters?.retry_after});
    return data.result;
  };
}

export function createBot(store, api, settings) {
  const { botName,privacyUrl,adminChat,enabled,appUrl,staffUrl } = settings;
  const send = (chat,text,reply_markup) => api('sendMessage',{chat_id:chat,text,reply_markup,link_preview_options:{is_disabled:true}});
  const staffDesk=createStaffDesk(store,api,send,staffUrl,settings.publishPages,botName);
  const trialForm=telegramTrial(store,send,settings);
  const offers=telegramOffers(store,api,send,botName);
  const school=chatSchool(store,api,settings);
  const inline = (buttons, revision) => ({inline_keyboard:buttons.map(({label,action}) => [{text:label,callback_data:revision+'|'+action}])});
  const options = state => ({catalog:store.catalog(),slots:store.availableSlots(state.program ?? '',state.subject),botName,privacyUrl,accepting:enabled,requestId:randomUUID()});
  const display = async (chat,state) => {
    const revision = randomUUID().slice(0,8);
    const view = renderJourney(state,options(state));
    if (view.contact) {
      await send(chat,view.text,{keyboard:[[{text:'Поделиться моим телефоном',request_contact:true}],[{text:'/cancel'}]],resize_keyboard:true,one_time_keyboard:true});
    } else {
      const keyboard = inline(view.buttons,revision);
      if (state.step === 'home' && appUrl) {
        keyboard.inline_keyboard.push([{text:'Открыть приложение',web_app:{url:appUrl}}]);
      }
      await send(chat,view.text,keyboard);
    }
    const form=store.loadConversation(chat)?.form;
    store.saveConversation(chat,{...state,revision,form:form?.demo?undefined:form});
  };
  async function talk(chat,question,state) {
    const revision=randomUUID().slice(0,8);
    const answer=advise(question,store.catalog(),state.assist);
    const buttons=answer.choices.map((label,index)=>({label,action:'ask:'+index}));
    if (answer.action==='trial' || answer.selection) buttons.push({label:'Перейти к записи',action:'book'});
    buttons.push({label:'В начало',action:'home'});
    await send(chat,answer.text,inline(buttons,revision));
    store.saveConversation(chat,{...state,revision,assist:answer.context,choices:answer.choices,selection:answer.selection});
  }
  async function handle(update) {
    const callback = update.callback_query;
    const message = callback?.message ?? update.message;
    if (message?.chat?.type !== 'private') return;
    const chat = String(message.chat.id);
    if (!callback && await trialForm(chat,message)) return;
    if (await offers.handle(chat,message,callback)) return;
    if (await staffDesk(chat,message,callback)) return;
    if (!callback && message.text?.trim() && (!message.text.trim().startsWith('/') || message.text.trim()==='/prices')) store.learning.noteReply(chat);
    const state = store.loadConversation(chat) ?? newJourney('',store.catalog());
    if (!callback && /^\/start(?:@\w+)?$/.test(message.text?.trim() ?? '') && state.form?.demo) {
      await send(chat,'Открываю меню школы.',{remove_keyboard:true});
      store.saveConversation(chat,{...state,form:undefined});
    }
    if (await school.handle(chat,message,callback)) return;
    if (callback) {
      const [revision,action] = (callback.data ?? '').split('|');
      if (!state || state.revision !== revision || !action) {
        await api('answerCallbackQuery',{callback_query_id:callback.id,text:'Это меню устарело. Откройте /start.'});
        return;
      }
      await api('answerCallbackQuery',{callback_query_id:callback.id});
      const answerIndex=/^ask:(\d+)$/.exec(action)?.[1];
      if (answerIndex!==undefined && state.choices?.[Number(answerIndex)]) {
        await talk(chat,state.choices[Number(answerIndex)],state);
        return;
      }
      if (action==='book') {
        await school.start(chat,state.source,callback);
        return;
      }
      if (action==='home') {
        await school.home(chat,state.source,callback);
        return;
      }
      if (!enabled && action === 'agree') {
        await send(chat,'Сбор заявок пока закрыт. Можно посмотреть программы и тарифы.');
        return;
      }
      await display(chat,changeJourney(state,action,options(state)));
      return;
    }
    const text = message.text?.trim() ?? '';
    if (text==='/id') {await send(chat,'Ваш Telegram ID: '+chat);return;}
    if (text==='/my') {
      const recent=store.receiptForChat(chat);
      if (!recent) {await send(chat,'Ваших заявок в этом чате пока нет.');return;}
      const schedule=recent.booking ? `\n${slotDate.format(recent.booking.at)} мск · ${recent.booking.minutes} минут\nПреподаватель: ${recent.booking.teacher}` : recent.requestedAt ?
        '\nЗапрошенное время: '+slotDate.format(recent.requestedAt)+' мск' : '';
      await send(chat,`Заявка №${recent.id}\n${recent.subject} · ${statuses[recent.status]}${schedule}`);
      return;
    }
    if (/^\/(start|cancel)(?:@\w+)?(?:\s|$)/.test(text)) {
      if (state.step==='contact' || state.form?.demo) await send(chat,'Открываю меню школы.',{remove_keyboard:true});
      const payload=text.startsWith('/cancel')?'':text.split(/\s+/)[1] ?? '';
      await display(chat,newJourney(payload,store.catalog()));
      return;
    }
    if (text === '/privacy') {
      await send(chat,privacyUrl || 'Школа пока не открыла приём контактных данных.');
      return;
    }
    if (text === '/help') {
      await send(chat,'Напишите, например: «Хочу подтянуть математику, ребёнок в 8 классе». Можно спросить о ценах, времени или программе. Проверить свою запись можно командой /my.');
      return;
    }
    const page= { '/programs':'programs','/prices':'plans','/trial':'role' }[text];
    if (page) {
      if (state.step==='contact') await send(chat,'Вы вернулись к выбору программы.',{remove_keyboard:true});
      await display(chat,{...newJourney(state.source,store.catalog()),step:page});
      return;
    }
    const isContact=/^(?:@[A-Za-z0-9_]{5,32}|\+?[\d\s().-]{9,24})$/.test(text);
    if (state.step !== 'contact' || !enabled || (!message.contact && !isContact)) {
      if (text && !text.startsWith('/')) await talk(chat,text,state);
      else if (text.startsWith('/')) await send(chat,'Откройте /start или напишите, чем вам помочь.');
      return;
    }
    if (message.contact && Number(message.contact.user_id) !== Number(message.from.id)) {
      await send(chat,'Для записи поделитесь своим контактом.');
      return;
    }
    let result;
    try {
      result = store.submit({...state,contact:message.contact?.phone_number ?? text},'telegram',{chat,notify:true});
    } catch (error) {
      if (!(error instanceof InputError)) throw error;
      if (error.status === 409) {
        await send(chat,error.message,{remove_keyboard:true});
        await display(chat,{...state,step:'slot',slot:null});
      } else {
        await send(chat,error.message);
      }
      return;
    }
    await send(chat,'Контакт получен.',{remove_keyboard:true});
    await display(chat,{step:'done',source:state.source,slot:result.slot,lead:result.id,booking:result.booking,subject:state.subject});
  }

  async function notify() {
    const recipient=adminChat || store.adminTelegram();
    if (recipient) for (const job of store.notifications()) {
      const at=job.at ?? job.requested_at;
      const time=at ? '\n'+(job.at?'Назначено: ':'Запрошено: ')+slotDate.format(at)+' мск' : '';
      const qualification=JSON.parse(job.qualification ?? '{}');
      const preferences=[quizLevel[qualification.level],quizTime[qualification.time],quizChannel[qualification.channel]].filter(Boolean).join(' · ');
      const buttons=recipient===store.adminTelegram()?{inline_keyboard:[[{text:'Открыть заявку',callback_data:'staff:lead:'+job.id}]]}:undefined;
      const plan=job.requested_plan && store.catalog().plans.find(item=>item.id===job.requested_plan);
      const message=plan?`Выбран тариф · заявка №${job.id}\n${job.subject} · ${plan.name}\n${money.format(job.quoted_price)} ₽ ${job.first_month?'за первый месяц':'в месяц'}`:
        `Новая заявка №${job.id}\n${job.grade} класс · ${job.subject}${time}${preferences?'\n'+preferences:''}`;
      await send(recipient,message,buttons);
      store.clearNotification(job.id);
    }
    for (const job of store.lessonNotifications()) {
      try {
        await send(job.telegram_id,`В расписании новый пробный урок\n${job.grade} класс · ${job.subject}\n${slotDate.format(job.at)} мск`,{
          inline_keyboard:[[{text:'Мои уроки',callback_data:'staff:agenda'}]]
        });
      } catch (error) {
        if (!/^Telegram sendMessage HTTP (400|403)$/.test(error.message)) throw error;
        if (error.message.endsWith('400')) continue;
      }
      store.clearLessonNotification(job.id,job.slot);
    }
  }
  return {handle,notify,notifyOffers:offers.notify,notifyLearning:school.notify};
}

export async function pollTelegram(store, env, settings) {
  const api = botTransport(env.TELEGRAM_BOT_TOKEN);
  const me = await api('getMe');
  const webhook = await api('getWebhookInfo');
  if (webhook.url) throw new Error('Этот бот уже подключён к webhook. Для проекта нужен отдельный бот.');
  await api('setMyCommands',{commands:[{command:'start',description:'Открыть меню'},{command:'trial',description:'Записаться на пробный в чате'},{command:'study',description:'Моё обучение'},{command:'form',description:'Открыть анкету в приложении'},{command:'programs',description:'Программы по классам'},{command:'prices',description:'Стоимость занятий'},{command:'offers',description:'Акции и подписка'},{command:'help',description:'Помощь'}]});
  if (settings.appUrl) await api('setChatMenuButton',{menu_button:{type:'web_app',text:'Приложение',web_app:{url:settings.appUrl}}});
  const bot = createBot(store,api,{...settings,botName:me.username,adminChat:env.TELEGRAM_ADMIN_CHAT_ID});
  settings.onReady(me.username);
  console.log('Telegram: @'+me.username);
  let offset = 0;
  let nextNotification = 0;
  while (true) {
    try {
      if (Date.now() >= nextNotification) {
        nextNotification = Date.now()+15000;
        try { await bot.notify(); } catch { console.warn('Telegram: уведомление в кабинет будет повторено.'); }
        try { await bot.notifyLearning(); } catch { console.warn('Telegram: обработка учебных напоминаний прервана.'); }
        try { await bot.notifyOffers(); } catch { console.warn('Telegram: обработка рассылки прервана.'); }
      }
      const updates = await api('getUpdates',{offset,timeout:6,allowed_updates:['message','callback_query']},17000);
      settings.onPoll?.();
      for (const update of updates) {
        try {
          await bot.handle(update);
        } catch (error) {
          if (!/^Telegram (sendMessage|answerCallbackQuery) HTTP (400|403)$/.test(error.message)) throw error;
          console.warn('Telegram: чат недоступен или кнопка устарела.');
        }
        offset = update.update_id+1;
      }
    } catch (error) {
      console.warn('Telegram: повторяем подключение.',error.message.startsWith('Telegram ') ? error.message : error.cause?.code ?? error.name);
      await pause(5000);
    }
  }
}
