import { createInterface } from 'node:readline/promises';
import { openStore } from './store.mjs';

const [role,login,...names] = process.argv.slice(2);
const input = createInterface({input:process.stdin,output:process.stdout,terminal:process.stdin.isTTY});
const store = openStore(process.env.DB_PATH || './data/school.sqlite');
try {
  const password = process.env.SCHOOL_ACCOUNT_PASSWORD ?? await input.question('Пароль для нового входа (от 12 символов, виден в консоли): ');
  store.setUser({role,login,name:names.join(' '),password,telegramId:process.env.SCHOOL_ACCOUNT_TELEGRAM_ID});
  console.log('Учётная запись сохранена:',login);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  input.close();
  store.close();
}
