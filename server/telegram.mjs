import { randomUUID } from 'node:crypto';
import { changeJourney, newJourney, renderJourney } from '../shared/journey.mjs';
import { InputError } from './store.mjs';

const pause = ms => new Promise(resolve => setTimeout(resolve,ms));

export function botTransport(token) {
  return async (method, body = {}, timeout = 12000) => {
    const response = await fetch('https://api.telegram.org/bot'+token+'/'+method, {
      method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(timeout)
    });
    const data = await response.json();
    if (!data.ok) throw new Error('Telegram '+method+' HTTP '+data.error_code);
    return data.result;
  };
}

export function createBot(store, api, settings) {
  const { botName,privacyUrl,adminChat,enabled,appUrl } = settings;
  const send = (chat,text,reply_markup) => api('sendMessage',{chat_id:chat,text,reply_markup,link_preview_options:{is_disabled:true}});
  const inline = (buttons, revision) => ({inline_keyboard:buttons.map(({label,action}) => [{text:label,callback_data:revision+'|'+action}])});
  const options = state => ({catalog:store.catalog(),slots:store.availableSlots(state.program ?? ''),botName,privacyUrl,requestId:randomUUID()});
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
    store.saveConversation(chat,{...state,revision});
  };
  async function handle(update) {
    const callback = update.callback_query;
    const message = callback?.message ?? update.message;
    if (message?.chat?.type !== 'private') return;
    const chat = String(message.chat.id);
    const state = store.loadConversation(chat);
    if (callback) {
      const [revision,action] = (callback.data ?? '').split('|');
      if (!state || state.revision !== revision || !action) {
        await api('answerCallbackQuery',{callback_query_id:callback.id,text:'Это меню устарело. Откройте /start.'});
        return;
      }
      await api('answerCallbackQuery',{callback_query_id:callback.id});
      if (!enabled && action === 'agree') {
        await send(chat,'Сбор заявок пока закрыт. Можно посмотреть программы и тарифы.');
        return;
      }
      await display(chat,changeJourney(state,action,options(state)));
      return;
    }
    const text = message.text?.trim() ?? '';
    if (/^\/(start|cancel)(?:\s|$)/.test(text)) {
      if (state?.step === 'contact') await send(chat,'Предыдущий шаг закрыт.',{remove_keyboard:true});
      await display(chat,newJourney(text.split(/\s+/)[1] ?? '',store.catalog()));
      return;
    }
    if (text === '/privacy') {
      await send(chat,privacyUrl || 'Школа пока не открыла приём контактных данных.');
      return;
    }
    if (text === '/help' || !state) {
      await send(chat,'Нажмите /start, чтобы выбрать программу или пробный урок.');
      return;
    }
    if (state.step !== 'contact' || !enabled) {
      await send(chat,'Выберите кнопку в последнем сообщении или откройте /start.');
      return;
    }
    if (message.contact && Number(message.contact.user_id) !== Number(message.from.id)) {
      await send(chat,'Для записи поделитесь своим контактом.');
      return;
    }
    let result;
    try {
      result = store.submit({...state,contact:message.contact?.phone_number ?? text},'telegram',{chat,notify:!!adminChat});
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
    await display(chat,{step:'done',source:state.source,slot:result.slot,lead:result.id});
  }

  async function notify() {
    if (!adminChat) return;
    for (const job of store.notifications()) {
      await send(adminChat,`Новая заявка №${job.id}\n${job.grade} класс · ${job.subject}\n${job.program_title}\nОткройте кабинет школы, чтобы посмотреть детали.`);
      store.clearNotification(job.id);
    }
  }
  return {handle,notify};
}

export async function pollTelegram(store, env, settings) {
  const api = botTransport(env.TELEGRAM_BOT_TOKEN);
  const me = await api('getMe');
  const webhook = await api('getWebhookInfo');
  if (webhook.url) throw new Error('Этот бот уже подключён к webhook. Для проекта нужен отдельный бот.');
  await api('setMyCommands',{commands:[{command:'start',description:'Программы и пробный урок'},{command:'cancel',description:'В начало'},{command:'privacy',description:'Обработка контакта'},{command:'help',description:'Помощь'}]});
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
      }
      const updates = await api('getUpdates',{offset,timeout:15,allowed_updates:['message','callback_query']},23000);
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
      console.warn('Telegram: повторяем подключение.', error.message.startsWith('Telegram ') ? error.message : '');
      await pause(5000);
    }
  }
}
