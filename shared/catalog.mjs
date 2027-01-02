export const defaultBrand = {
  name: 'Онлайн-школа', mascot: 'Штрих',
  headline: 'Сложное станет понятным.',
  tagline: 'Подготовка к ОГЭ и ЕГЭ и помощь со школьными предметами. На бесплатном пробном уроке разберём сложную тему и составим план занятий.',
  accent: '', season: 'auto', palette:'auto'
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
export const seasonScenes = {
  holiday:{title:'Новый год с понятным планом',description:'Начните с бесплатного пробного урока. Выберите тему, которую хочется понять до конца каникул, и узнайте, как готовиться дальше.',mini:'Выберите одну сложную тему. Штрих поможет найти программу на каникулы и после них.'},
  winter:{title:'Подготовка на второе полугодие',description:'Разберём, какие темы уже получаются и чему стоит уделить время до весны.',mini:'Выберите предмет, чтобы составить план на второе полугодие.'},
  spring:{title:'Весенняя подготовка к экзаменам',description:'На пробном определим, какие экзаменационные задания стоит повторить в первую очередь.',mini:'Выберите предмет и проверьте, какие задания стоит повторить до экзамена.'},
  summer:{title:'Летом можно вернуться к сложной теме',description:'На пробном выберем одну тему прошедшего года и предложим задания для самостоятельной практики.',mini:'Выберите тему, к которой хочется вернуться летом.'},
  autumn:{title:'Уверенное начало учебного года',description:'Сверим базовые знания, новые школьные темы и составим план занятий на первую четверть.',mini:'Выберите предмет и начните с темы, которая сейчас даётся сложнее всего.'}
};
export const palettes = { auto:'По сезону',violet:'Кобальтовый',navy:'Синий',berry:'Вишнёвый',forest:'Хвойный' };
const calendar = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Moscow',month:'numeric',day:'numeric',year:'numeric'});
export const slotDate = new Intl.DateTimeFormat('ru-RU', {timeZone:'Europe/Moscow', weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
export const schoolDate = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'});
export const schoolTime = new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export const offerDate = date => new Intl.DateTimeFormat('ru-RU',{timeZone:'UTC',day:'numeric',month:'long'}).format(new Date(date+'T00:00:00Z'));

export function seasonFor(date = new Date(), override = 'auto') {
  const { month, day, year } = Object.fromEntries(calendar.formatToParts(date).map(({ type,value }) => [type,Number(value)]));
  const computed = month === 12 || (month === 1 && day <= 8) ? 'holiday'
    : month <= 2 ? 'winter' : month <= 5 ? 'spring' : month <= 8 ? 'summer' : 'autumn';
  const key = override in seasonNames && override !== 'auto' ? override : computed;
  return {
    key,
    title: {holiday:'Новогодняя тема',winter:'Зима',spring:'Весна',summer:'Лето',autumn:'Осень'}[key],
    cohort: month === 12 ? year + 1 : year,
    emoji: {holiday:'✦',winter:'❄',spring:'✿',summer:'☀',autumn:'✧'}[key]
  };
}

export const statuses = {
  new: 'Новая', contacted: 'Связались', booked: 'Пробный назначен',
  attended: 'Пробный проведён', paid: 'Оплачено', closed: 'Закрыта'
};
export const sources = { website:'Сайт', direct:'Telegram', app:'Приложение', january:'Кампания подготовки', december:'Декабрьская база', circle:'Видеокружок',offers:'Рассылка акций' };
export const money = new Intl.NumberFormat('ru-RU');
const russianPlural=new Intl.PluralRules('ru');
export const yearUnit=years=>({one:'год',few:'года',many:'лет',other:'лет'})[russianPlural.select(years)];

export function currentPromotions(promotions = [],date = new Date()) {
  const day=schoolDate.format(date);
  return promotions.filter(item=>item.active && (!item.start || item.start<=day) && (!item.end || item.end>=day));
}

export function planPrice(plan,promotions = []) {
  return planOffer(plan,promotions).price;
}

export function planOffer(plan,promotions = []) {
  const promo=promotions.filter(item=>item.plan===plan.id && item.discount).reduce((best,item)=>
    !best || item.discount>best.discount ? item : best,null);
  return {promo,price:Math.round(plan.price*(100-(promo?.discount ?? 0))/100)};
}

export function trialPlanOffer(plan,promotions,discount) {
  const regular=planOffer(plan,promotions);
  const first=Math.round(plan.price*(100-discount)/100);
  return discount>0 && first<=regular.price ?
    {price:first,promo:{discount,firstMonth:true,trial:true}} : regular;
}

export function offerSummary(catalog) {
  const promotions=currentPromotions(catalog.promotions);
  return catalog.plans.flatMap(plan=>{
    const {promo,price}=planOffer(plan,promotions);
    if (!promo) return [];
    const period=promo.firstMonth ? 'за первый месяц' : 'в месяц';
    const deadline=promo.end ? ' до '+offerDate(promo.end)+' включительно' : '';
    return [`${plan.name} · −${promo.discount}% · ${money.format(price)} ₽ ${period}${deadline}`];
  });
}
