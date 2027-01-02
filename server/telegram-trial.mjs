import { randomUUID } from 'node:crypto';
import { slotDate,sources } from '../shared/catalog.mjs';
import { newJourney } from '../shared/journey.mjs';
import { InputError } from './store.mjs';

const formatTime=at=>slotDate.format(at)+' мск';

export function telegramTrial(store,send,{appUrl,enabled}) {
  async function launch(chat,selection={}) {
    if (!appUrl || !enabled) {
      await send(chat,'Форма записи пока недоступна. Введите /trial, чтобы открыть меню пробного урока.');
      return;
    }
    const url=new URL(appUrl);
    const requestKey=randomUUID();
    const source=selection.source ?? 'app';
    const programs=store.catalog().programs;
    const slots=programs.flatMap(program=>
      store.availableSlots(program.id).slice(0,8).map(({id,at,subject})=>subject?[program.id,id,at,subject]:[program.id,id,at])
    ).sort((a,b)=>a[2]-b[2]).slice(0,24);
    url.searchParams.set('form',requestKey);
    url.searchParams.set('from',source);
    if (selection.hintGrade) url.searchParams.set('grade',selection.hintGrade);
    if (selection.hintProgram) {
      url.searchParams.set('program',selection.hintProgram);
      const index=programs.find(program=>program.id===selection.hintProgram)?.subjects.indexOf(selection.hintSubject);
      if (index>=0) url.searchParams.set('subject',index);
    }
    if (slots.length) url.searchParams.set('windows',JSON.stringify(slots));
    store.saveConversation(chat,{...store.loadConversation(chat),form:{requestKey,source}});
    await send(chat,'Откройте форму. Выберите время, укажите имя ученика и телефон для связи.',{
      keyboard:[[{text:'Открыть форму записи',web_app:{url:url.href}}]],resize_keyboard:true
    });
  }

  async function accept(chat,raw) {
    const form=store.loadConversation(chat)?.form;
    let body;
    try { if (typeof raw==='string' && raw.length<=1024) body=JSON.parse(raw); } catch { /* Invalid service payload. */ }
    if (!form || form.demo || !body || body.requestKey!==form.requestKey || body.kind!=='trial') {
      await send(chat,'Эта форма устарела. Чтобы открыть новую, отправьте /form.');
      return;
    }
    if (!enabled) {
      await send(chat,'Приём заявок временно закрыт.',{remove_keyboard:true});
      return;
    }
    let result;
    try {
      result=store.submit({...body,source:form.source},'telegram',{chat,notify:true,requireIdentity:true});
    } catch (error) {
      if (!(error instanceof InputError)) throw error;
      await send(chat,error.message);
      if (error.status===409) {
        const index=store.catalog().programs.find(program=>program.id===body.program)?.subjects.indexOf(body.subject);
        if (index>=0) await launch(chat,{source:form.source,hintGrade:Number(body.grade),hintProgram:body.program,hintSubject:body.subject});
      }
      return;
    }
    const when=result.booking ? `${formatTime(result.booking.at)} · ${result.booking.teacher}` :
      `Запрос времени: ${formatTime(body.requestedAt)}. Школа свяжется с вами для подтверждения.`;
    await send(chat,`Заявка №${result.id} принята\n${body.subject}\n${when}\n\nПроверить статус: /my`,{remove_keyboard:true});
  }

  return async function handleTrial(chat,message) {
    if (String(message.from?.id)!==chat) return false;
    if (message.web_app_data) {
      await accept(chat,message.web_app_data.data);
      return true;
    }
    const text=message.text?.trim() ?? '';
    const payload=/^\/start(?:@\w+)?\s+(f(?:8|9|10|11)(?:_[a-z0-9-]*_\d*_[a-z]+)?|form(?:_[a-z]+)?)$/.exec(text)?.[1];
    if (text!=='/form' && !payload) return false;
    if (payload?.startsWith('f') && /^f\d/.test(payload)) await launch(chat,newJourney('b'+payload.slice(1),store.catalog()));
    else {
      const source=payload?.split('_')[1];
      await launch(chat,{source:Object.hasOwn(sources,source)?source:'app'});
    }
    return true;
  };
}
