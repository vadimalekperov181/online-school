import { campaignMessage } from './campaigns.mjs';
import { offerSummary } from '../shared/catalog.mjs';

const settingsRow=(label,action)=>[{text:label,callback_data:'staff:'+action}];
const subscriptionRow=(label,action)=>[{text:label,callback_data:'promo:'+action}];

export async function sendCampaign(api,chat,item) {
  if (item.photo) return api('sendPhoto',{chat_id:chat,photo:item.photo,caption:item.text,reply_markup:item.reply_markup});
  return api('sendMessage',{chat_id:chat,text:item.text,reply_markup:item.reply_markup});
}

export function telegramOffers(store,api,send,botName) {
  const campaigns=store.campaigns;
  const display=chat=>{
    const active=offerSummary(store.catalog());
    const on=campaigns.subscribed(chat);
    const text=active.length ? active.join('\n') : 'Сейчас в каталоге нет действующих скидок.';
    const row=on ? subscriptionRow('Отписаться от акций','off') : subscriptionRow('Получать акции в этом чате','on');
    return send(chat,text+'\n\n'+(on?'Вы подписаны на акции школы.':'Можно подписаться на акции школы. Отписаться можно в любой момент.'),{inline_keyboard:[row]});
  };
  return {
    async handle(chat,message,callback) {
      if (String(callback?.from?.id ?? message.from?.id)!==chat) return false;
      if (callback?.data?.startsWith('promo:')) {
        await api('answerCallbackQuery',{callback_query_id:callback.id});
        if (callback.data==='promo:menu') await display(chat);
        if (callback.data==='promo:on' || callback.data==='promo:off') {
          campaigns.subscribe(chat,callback.data==='promo:on');
          await send(chat,callback.data==='promo:on'?'Вы подписались на акции школы. Для отписки отправьте /stopoffers.':'Вы отписались от акций.');
        }
        return true;
      }
      if (!callback && message.text?.trim()==='/offers') {await display(chat);return true;}
      if (!callback && message.text?.trim()==='/stopoffers') {
        campaigns.subscribe(chat,false);
        await send(chat,'Вы отписались от акций.');
        return true;
      }
      return false;
    },
    async notify() {
      campaigns.schedule(store.catalog(),botName);
      for (let count=0;count<12;count++) {
        const job=campaigns.next();
        if (!job) return;
        try {
          await sendCampaign(api,job.chat,job);
          campaigns.finish(job,'sent');
        } catch (error) {
          if (error.code===403) {
            campaigns.finish(job,'skipped');
            campaigns.subscribe(job.chat,false);
          } else if (error.code===429) {
            campaigns.finish(job,'pending',Date.now()+1000*(error.retryAfter || 30));
            return;
          } else {
            campaigns.finish(job,'failed');
            if (!error.code || error.code>=500) return;
          }
        }
      }
    }
  };
}

export function campaignDesk(store,api,botName) {
  const campaigns=store.campaigns;
  return {
    screen(actor) {
      const {draft,subscribers,history}=campaigns.dashboard(actor);
      const last=history[0];
      return {text:`Подписчиков: ${subscribers}\nЕжедневно: ${draft.enabled?`${draft.sendAt} мск, до ${draft.end}`:'выключено'}${last?`\nПоследний запуск · ${last.day}\nДоставлено ${last.sent} из ${last.total}, в очереди ${last.pending}`:''}`,
        rows:[settingsRow('Текст или фото','campaign-edit'),settingsRow('Время и дата окончания','campaign-time'),
          settingsRow('Предпросмотр','campaign-preview'),settingsRow('Отправить сегодня','campaign-send'),
          settingsRow(draft.enabled?'Приостановить расписание':'Включить ежедневно',draft.enabled?'campaign-pause':'campaign-daily')]};
    },
    async preview(chat,actor) {
      const item=campaignMessage(campaigns.dashboard(actor).draft,store.catalog(),botName);
      await sendCampaign(api,chat,item);
    },
    storeDraft(actor,message,kind) {
      const {draft}=campaigns.dashboard(actor);
      if (kind==='campaign-time') {
        const [sendAt,end]=message.text.split('|').map(value=>value.trim());
        campaigns.save(actor,{...draft,sendAt,end});
        return;
      }
      if (message.photo?.length) {
        campaigns.save(actor,{...draft,photo:message.photo.at(-1).file_id,message:message.caption || draft.message});
      } else {
        const text=message.text?.trim();
        campaigns.save(actor,{...draft,message:text==='Без фото'?draft.message:text,
          photo:text==='Без фото'?'':draft.photo});
      }
    }
  };
}
