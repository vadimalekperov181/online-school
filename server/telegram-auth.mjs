import { createHmac,timingSafeEqual } from 'node:crypto';

export function telegramIdentity(raw,token,now = Date.now()) {
  if (typeof raw!=='string' || raw.length>12000 || !token) return null;
  const fields=new URLSearchParams(raw);
  if (new Set(fields.keys()).size!==fields.size) return null;
  const received=fields.get('hash') ?? '';
  if (!/^[\da-f]{64}$/.test(received)) return null;
  fields.delete('hash');
  fields.sort();
  const content=[...fields].map(([key,value])=>key+'='+value).join('\n');
  const secret=createHmac('sha256','WebAppData').update(token).digest();
  const expected=createHmac('sha256',secret).update(content).digest();
  if (!timingSafeEqual(expected,Buffer.from(received,'hex'))) return null;
  const seconds=Number(fields.get('auth_date'));
  const age=Math.floor(now/1000)-seconds;
  if (!Number.isSafeInteger(seconds) || age < -30 || age > 600) return null;
  try {
    const user=JSON.parse(fields.get('user'));
    return Number.isSafeInteger(user?.id) && user.id>0 ? String(user.id) : null;
  } catch { return null; }
}
