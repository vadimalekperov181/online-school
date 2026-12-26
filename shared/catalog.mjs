export const defaultBrand = {
  name: 'Онлайн-школа', mascot: 'Акси',
  headline: 'К экзаменам с понятным планом',
  tagline: 'Начните с бесплатного пробного урока. Разберём одну тему, найдём пробелы и составим план до экзамена.',
  accent: '', season: 'auto'
};

export const programs = [
  { id: 'base', title: 'Уверенная база', level: '8 класс', grades: [8], subjects: ['Математика','Русский язык','Логика и задачи'], description: 'Закрываем пробелы, разбираем школьные темы и привыкаем решать задачи самостоятельно.', icon: 'shapes', active: true },
  { id: 'oge', title: 'Подготовка к ОГЭ', level: '9 класс', grades: [9], subjects: ['Математика','Русский язык','Информатика','Обществознание'], description: 'Разбираем формат ОГЭ, тренируем задания и учимся распределять время на экзамене.', icon: 'flask-conical', active: true },
  { id: 'ege', title: 'Подготовка к ЕГЭ', level: '10–11 класс', grades: [10,11], subjects: ['Математика','Русский язык','Информатика','Обществознание','Английский язык'], description: 'Составляем план по выбранному предмету, решаем варианты и разбираем сложные задания.', icon: 'rocket', active: true }
];

export const features = ['Занятия и записи', 'Проверка домашних заданий', 'Пробники с разбором', 'Личный куратор', 'Индивидуальные созвоны'];
export const plans = [
  { id: 'group', name: 'Группа', price: 3990, description: 'Основная программа и практика в группе', features: [true,true,true,false,false] },
  { id: 'mentor', name: 'С куратором', price: 5990, description: 'Групповые занятия и помощь по сложным темам', features: [true,true,true,true,false] },
  { id: 'individual', name: 'Индивидуально', price: 8990, description: 'Подготовка с личным сопровождением', features: [true,true,true,true,true] }
];

export const seasonNames = { auto: 'По календарю', holiday: 'Новый год', winter: 'Зима', spring: 'Весна', summer: 'Лето', autumn: 'Осень' };
const calendar = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Moscow',month:'numeric',day:'numeric',year:'numeric'});
export const slotDate = new Intl.DateTimeFormat('ru-RU', {timeZone:'Europe/Moscow', weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});

export function seasonFor(date = new Date(), override = 'auto') {
  const { month, day, year } = Object.fromEntries(calendar.formatToParts(date).map(({ type,value }) => [type,Number(value)]));
  const computed = month === 12 || (month === 1 && day <= 8) ? 'holiday'
    : month <= 2 ? 'winter' : month <= 5 ? 'spring' : month <= 8 ? 'summer' : 'autumn';
  const key = override in seasonNames && override !== 'auto' ? override : computed;
  return {
    key,
    title: {holiday:'Январский набор',winter:'Зимний набор',spring:'Весенняя подготовка',summer:'Летняя практика',autumn:'Осенний набор'}[key],
    cohort: month === 12 ? year + 1 : year,
    emoji: {holiday:'✦',winter:'❄',spring:'✿',summer:'☀',autumn:'✧'}[key]
  };
}

export const statuses = {
  new: 'Новая', contacted: 'Связались', booked: 'Пробный назначен',
  attended: 'Пробный проведён', paid: 'Оплачено', closed: 'Закрыта'
};
export const sources = { website:'Сайт', direct:'Telegram', january:'Январский набор', december:'Декабрьская база', circle:'Видеокружок' };
export const money = new Intl.NumberFormat('ru-RU');
