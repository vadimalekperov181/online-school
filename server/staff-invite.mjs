import { mkdirSync,writeFileSync } from 'node:fs';
import { botTransport } from './telegram.mjs';
import { openStore } from './store.mjs';

const login=process.argv[2] ?? 'owner';
const store=openStore(process.env.DB_PATH || './data/school.sqlite');
try {
  if (!process.env.TELEGRAM_BOT_TOKEN) throw new Error('В локальных настройках отсутствует токен Telegram.');
  const bot=await botTransport(process.env.TELEGRAM_BOT_TOKEN)('getMe');
  if (!/^[\w]{5,32}$/.test(bot.username ?? '')) throw new Error('Не удалось получить имя бота.');
  const invite=store.createStaffInvite(login);
  mkdirSync('data',{recursive:true});
  writeFileSync('data/telegram-access.txt',[
    'Личная одноразовая ссылка для привязки Telegram к кабинету.',
    'Откройте её в своём аккаунте и нажмите «Запустить». Ссылка действует семь дней.',
    `https://t.me/${bot.username}?start=staff_${invite}`,
    'После привязки отправьте /admin и нажмите «Открыть кабинет».'
  ].join('\n')+'\n',{mode:0o600});
  console.log('Приглашение сохранено в data/telegram-access.txt.');
} catch (error) {
  console.error(error instanceof TypeError ? 'Не удалось связаться с Telegram.' : error.message);
  process.exitCode=1;
} finally {
  store.close();
}
