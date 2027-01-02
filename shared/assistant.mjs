import { currentPromotions,features,money,planOffer,yearUnit } from './catalog.mjs';

export const quickQuestions=['Подобрать программу для ребёнка','Подготовка к ОГЭ','Стоимость занятий','Что входит в пробный урок?'];

const normalize = value => String(value ?? '').toLocaleLowerCase('ru').replaceAll('ё','е').trim();
const commonSubjects = [
  ['математик','Математика'],['русск','Русский язык'],['информатик','Информатика'],
  ['обществозн','Обществознание'],['английск','Английский язык'],['логик','Логика и задачи']
];
const gradeWords=[['восьм',8],['девят',9],['десят',10],['одиннадцат',11]];
const ageWords=[['двенадцать',12],['тринадцать',13],['четырнадцать',14],['пятнадцать',15],['шестнадцать',16],['семнадцать',17],['восемнадцать',18]];

function readGrade(query,pending) {
  const explicit=/(?:^|[^\d])([1-9]|10|11)\s*(?:[-‑]\s*[йм]|(?:ый|ой))?\s*(?:класс|кл\.?)(?!\d)/.exec(query)?.[1];
  if (explicit) return Number(explicit);
  const word=gradeWords.find(([stem])=>new RegExp(`(?:^|[^\\p{L}])${stem}[^\\s]*\\s+класс`,'u').test(query));
  if (word) return word[1];
  if (pending==='grade' && /^(?:в\s+)?(?:[1-9]|10|11)[.!]?$/.test(query)) return Number(query.match(/\d+/)[0]);
  return null;
}

function readAge(query,pending) {
  const explicit=/(?:^|\D)([5-9]|1\d|20)\s*(?:лет|год(?:а)?|л\.)/.exec(query)?.[1];
  if (explicit) return Number(explicit);
  const word=ageWords.find(([label])=>query.includes(label) && (/лет|ему|ей|мне|возраст/.test(query) || pending==='grade'));
  if (word) return word[1];
  if (pending==='grade' && /^(?:1[2-9]|20)[.!]?$/.test(query)) return Number(query.match(/\d+/)[0]);
  return null;
}

function readSubject(query,catalog) {
  const subjects=[...new Set(catalog.programs.flatMap(program=>program.subjects))];
  const standard=commonSubjects.find(([stem])=>query.includes(stem))?.[1];
  return subjects.find(subject=>subject===standard) || subjects.find(subject=>normalize(subject).split(/[\s-]+/).some(word=>word.length>=6 && query.includes(word.slice(0,-2))));
}

function programText(program,subject) {
  return `${program.title} — ${program.level}. ${program.description}${subject ? ` Можно начать с предмета «${subject}».` : ` Доступные предметы: ${program.subjects.join(', ')}.`}`;
}

export function advise(message,catalog,previous={}) {
  const query=normalize(message).slice(0,320);
  const available=[...new Set(catalog.programs.flatMap(program=>program.grades))].sort((a,b)=>a-b);
  const grade=readGrade(query,previous.next);
  const age=readAge(query,previous.next);
  const subject=readSubject(query,catalog);
  const goal=query.includes('огэ') ? 'oge' : query.includes('егэ') ? 'ege' :
    /повысить оценк|подтянут|пробел|школьн.{0,10}тем|успеваемост/.test(query) ? 'school' : undefined;
  const context={...previous};
  if (grade) context.grade=grade;
  if (age) context.age=age;
  if (subject) context.subject=subject;
  if (goal) context.goal=goal;
  if (/реб[её]н|сын|доч|родител/.test(query)) context.role='parent';
  if (/мне\s+\d+\s+лет|я ученик|я сдаю/.test(query)) context.role='student';
  const reply=(text,action,choices=[],next='',selection=null)=>({text,action,choices,context:{...context,next},selection});
  const askGrade=(prefix='',action='programs')=>reply(prefix+'В каком классе учится школьник? Можно указать возраст, если класс пока неизвестен.',action,available.map(value=>value+' класс'),'grade');
  const promotions=currentPromotions(catalog.promotions);
  const byGrade=catalog.programs.filter(program=>!context.grade || program.grades.includes(context.grade));
  const matched=byGrade.filter(program=>(!context.goal || context.goal==='school' || program.id===context.goal || normalize(program.title).includes(context.goal==='oge'?'огэ':'егэ')) &&
    (!context.subject || program.subjects.includes(context.subject)));
  const selection=matched.length===1 && context.grade && context.subject ? {grade:context.grade,program:matched[0].id,subject:context.subject,role:context.role} : null;
  const booking=/запис|заброниров|заявк|как начать/.test(query) || (previous.next==='booking' && /^(да|давайте|хочу|подойдет|подходит|согласен)[.!]?$/.test(query));
  const pricing=/цен[аыуе]|стоит|рубл|тариф|оплат|прайс|стоимост|деньг/.test(query);
  const trial=/пробн|перв.{0,8}урок|бесплат|сколько.*минут/.test(query);
  if (/^(сначала|начать заново|сбросить подбор)[!.]?$/.test(query)) return advise('Здравствуйте',catalog);
  if (/перенес|перенос|отмен|не смож.{0,12}прийти|ссылк.{0,12}(?:на )?(?:урок|занят)/.test(query)) {
    return reply('Статус и время назначенного урока доступны в Telegram по команде /my. Если нужно перенести урок, отменить запись или уточнить ссылку, напишите школе в переписке, где подтверждали время.','bookingStatus');
  }
  if (/для какого возраста|с какого возраста|со скольки лет|какого возраста/.test(query)) {
    return reply(`Программы рассчитаны на ${available.length?available.join(', ')+' классы':'учеников по направлениям из каталога'}. Если скажете класс и предмет, помогу подобрать курс.`,'programs',available.map(value=>value+' класс'),'grade');
  }
  if (/отзыв|истори.{0,10}ученик/.test(query)) return reply('В опубликованном каталоге пока нет отзывов. На пробном можно узнать, как преподаватель оценивает прогресс и по каким заданиям его отслеживает.','trial',[],'booking',selection);
  if (/страшно|нервнича|бои[тмш]|тревож/.test(query)) {
    return context.grade ? reply('Можно начать с короткого задания и спокойно разобрать ошибки. На пробном преподаватель поможет определить, с каких заданий начать подготовку.','trial',[],'booking',selection) :
      askGrade('Можно начать с короткого задания и спокойно разобрать ошибки. ');
  }
  if (pricing && trial) return reply('Пробный урок бесплатный и длится 30 минут. Преподаватель разберёт с учеником задачу и предложит план занятий.','trial',[], 'booking',selection);
  if (pricing) {
    const lines=catalog.plans.map(plan=>{
      const {price,promo}=planOffer(plan,promotions);
      const included=features.filter((_,index)=>plan.features[index]);
      return `${plan.name} — ${money.format(price)} ₽ ${promo?.firstMonth?'за первый месяц':'в месяц'}. ${plan.description.replace(/[.!?]+$/,'')}.`+
        (included.length?` Включено ${included.map(item=>item.toLocaleLowerCase('ru')).join(', ')}.`:'')+
        (promo?.firstMonth?` Со второго месяца ${money.format(plan.price)} ₽.`:'');
    });
    return reply(lines.join('\n')+'\nПервый урок бесплатный.','plans',['Записаться на пробный урок'], 'booking',selection);
  }
  if (/(?:^|\s)услуг|что (?:у вас есть|вы предлагаете)|какие занятия/.test(query)) {
    const lines=catalog.programs.map(program=>`${program.title} (${program.level}) — ${program.subjects.join(', ')}.`);
    return reply(lines.join('\n') || 'Школа обновляет список программ.','programs',['Сколько стоят занятия?','Записаться на пробный урок']);
  }
  if (/акци|скидк|промокод/.test(query)) return reply(promotions.length ? promotions.map(item=>item.title+' — '+item.description).join('\n') :
    'Сейчас в каталоге нет действующих скидок. Пробный урок бесплатный.','trial',[], 'booking',selection);
  if (/результат|гаранти|сколько балл|кто препода|опыт|преподавател/.test(query)) {
    if (/кто препода|опыт|преподавател/.test(query)) {
      const team=catalog.teachers ?? [];
      return reply(team.length ? team.map(person=>`${person.name}. ${person.subjects}${person.experienceYears==null?'':` Стаж: ${person.experienceYears} ${yearUnit(person.experienceYears)}.`}`).join('\n') :
        'Имя преподавателя видно при выборе свободного времени. На пробном можно познакомиться и спросить, как он ведёт занятия.','programs');
    }
    return reply('На пробном определим, какие темы уже получаются, и предложим порядок работы. Дальше прогресс можно отслеживать по выполненным заданиям и пробным экзаменам. Балл зависит от начального уровня и регулярности занятий.','trial',[], 'booking',selection);
  }
  if (/распис|какое время|во сколько|слот|когда заняти/.test(query)) return reply('Свободное время видно после выбора класса и предмета. Время указано по Москве. Если подходящих окон нет, можно попросить школу подобрать время.','trial',[], 'booking',selection);
  if (/(?:^|[^\p{L}])(?:формат|онлайн|групп|индивидуал|куратор|наставни)/u.test(query) && !booking) {
    return reply('Уроки проходят онлайн. Есть групповой формат, занятия с куратором и индивидуальное сопровождение. Сравнить состав и стоимость можно в тарифах.','plans',['Стоимость занятий']);
  }
  if (context.grade && !available.includes(context.grade)) {
    return reply(`Для ${context.grade} класса сейчас нет программы. Доступны ${available.length?available.join(', ')+' классы':'программы из каталога'}.`,'programs',available.map(value=>value+' класс'),'grade');
  }
  if (age && !grade && !context.grade) return askGrade(`Понял, ${age} лет. Программу подбираем по классу, поэтому уточню. `);
  if (booking) {
    if (!context.grade) return askGrade('Помогу записаться. ','trial');
    if (selection || !matched.length) return reply('Можно перейти к записи на бесплатный пробный урок. Для несовершеннолетнего заявку оформляет родитель или законный представитель.','trial',[], 'booking',selection);
  }
  if (trial && !booking) return reply('На бесплатном 30-минутном уроке преподаватель определит текущий уровень, разберёт одну сложную тему и предложит план дальнейших занятий.','trial',['Записаться на пробный урок'], 'booking',selection);
  const intake=grade || age || subject || goal || booking || /хочу|ребен|сын|доч|подбер|подготов|предмет|программ|курс|занима|обуч|репетитор/.test(query);
  if (intake && !context.grade) return askGrade(goal==='oge'?'Помогу с подготовкой к ОГЭ. ':goal==='ege'?'Помогу с подготовкой к ЕГЭ. ':'Помогу подобрать занятия. ');
  if (intake && context.grade) {
    if (!matched.length) return reply('Для этого класса и цели такой программы пока нет. Можно выбрать другой предмет из каталога.','programs',byGrade.flatMap(program=>program.subjects).slice(0,6),'subject');
    if (!context.subject) {
      const choices=[...new Set(matched.flatMap(program=>program.subjects))].slice(0,8);
      return reply(`Для ${context.grade} класса подойдут: ${matched.map(program=>program.title).join(', ')}. Какой предмет нужен?`,'programs',choices,'subject');
    }
    return reply(matched.map(program=>programText(program,context.subject)).join('\n')+' Хотите начать с пробного урока?','programs',['Записаться на пробный урок','Стоимость занятий'],'booking',selection);
  }
  if (/^(привет|здравствуй(?:те)?|добрый (?:день|вечер)|доброе утро|салют)(?:[\s!.]+)?$/.test(query)) {
    return reply(`Здравствуйте! Я ${catalog.brand.mascot}, помощник школы. Подберу программу по классу и предмету, расскажу о стоимости и пробном уроке. С чего начнём?`,undefined,quickQuestions);
  }
  if (/^(спасибо|благодарю|понятно)(?:[!.]+)?$/.test(query)) return reply('Пожалуйста! Если захотите подобрать курс или уточнить время пробного урока, напишите.');
  return reply('Я могу помочь с программами, ценами, расписанием и записью. Напишите, например, «Ищу математику для 9 класса» или выберите вопрос ниже.',undefined,quickQuestions,previous.next);
}

export function answerQuestion(message,catalog) {
  const result=advise(message,catalog);
  return {text:result.text,action:result.action};
}
