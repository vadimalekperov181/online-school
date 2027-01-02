import { checked,esc,icon } from './ui.js';

export function campaignView(data) {
  const {draft,subscribers,history}=data.campaign;
  const last=history[0];
  return `<div class="office-title"><div><h1>Рассылка акций</h1><p>Получатели с подпиской в Telegram</p></div></div>
  <div class="stats"><article><span>${icon('users')} Подписчики</span><strong>${subscribers}</strong></article>
    <article><span>${icon('calendar-days')} Ежедневно</span><strong>${draft.enabled?esc(draft.sendAt)+' мск':'Пауза'}</strong></article>
    ${last?`<article><span>${icon('send')} Последняя отправка</span><strong>${last.sent} / ${last.total}</strong><small>В очереди ${last.pending} · Ошибок ${last.failed} · Пропущено ${last.skipped}</small></article>`:''}</div>
  <form class="panel edit-form" data-save="campaign">
    <label class="wide">Текст сообщения<textarea name="message" maxlength="480" rows="4" required>${esc(draft.message)}</textarea></label>
    <label class="wide">Фото<input name="photo" value="${esc(draft.photo)}" maxlength="500" placeholder="HTTPS-ссылка или фото из Telegram">
      <small>Фото также можно прикрепить в Telegram через «Рассылка» → «Текст или фото».</small></label>
    <label>Время (мск)<input type="time" name="sendAt" required value="${esc(draft.sendAt)}"></label>
    <label>Последний день рассылки<input type="date" name="end" value="${esc(draft.end)}"></label>
    <label class="wide line"><input type="checkbox" name="includeOffers" ${checked(draft.includeOffers)}> Добавлять действующие цены из каталога</label>
    <button class="button primary">Сохранить черновик</button>
  </form>
  <section class="panel"><div class="crm-campaign-actions">
    <button class="button outline" data-campaign="preview">Предпросмотр</button>
    <button class="button outline" data-campaign="send" ${!draft.message || !subscribers?'disabled':''}>Отправить сегодня</button>
    <button class="button outline" data-campaign="${draft.enabled?'pause':'enable'}" ${!draft.enabled && (!draft.message || !draft.end)?'disabled':''}>${draft.enabled?'Приостановить':'Включить ежедневно'}</button>
  </div><div class="crm-campaign-preview" aria-live="polite"></div></section>`;
}

export function showCampaignPreview(target,preview) {
  const url=URL.parse(preview.photo || '');
  target.innerHTML=`${url?.protocol==='https:'?`<img src="${esc(url.href)}" alt="Фото для рассылки" loading="lazy">`:preview.photo?'<p>Фото прикреплено в Telegram.</p>':''}<p>${esc(preview.text)}</p><span class="button outline">Записаться на пробный</span>`;
}
