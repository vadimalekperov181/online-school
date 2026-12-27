import { schoolDate } from './catalog.mjs';

export function fullName(value) {
  const name=typeof value==='string' ? value.trim().replace(/ +/g,' ') : '';
  return name.length<=120 && /^[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*(?: [\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*){1,4}$/u.test(name) ? name : '';
}

export function familyPhone(value) {
  const phone=typeof value==='string' ? value.trim().replace(/[ ()-]/g,'') : '';
  if (/^8\d{10}$/.test(phone)) return '+7'+phone.slice(1);
  if (/^[1-9]\d{9}$/.test(phone)) return '+7'+phone;
  return /^\+?[1-9]\d{9,14}$/.test(phone) ? '+'+phone.replace(/^\+/,'') : '';
}

export function preferredTime(date,time,now=Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const at=Date.parse(date+'T'+time+':00+03:00');
  return at>now && at<=now+60*86400000 && schoolDate.format(at)===date ? at : null;
}

export const demoName='Алексеева Мария Игоревна';
export const demoPhone='+7 900 000-00-00';
