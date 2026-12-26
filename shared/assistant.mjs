import { currentPromotions,money,planPrice } from './catalog.mjs';

export const quickQuestions=['Что есть для ОГЭ?','Сколько стоит обучение?','Как проходит пробный урок?','Как записаться?'];

export function answerQuestion(question,catalog) {
  const query=String(question ?? '').slice(0,320).toLocaleLowerCase('ru').replaceAll('ё','е');
  const promotions=currentPromotions(catalog.promotions);
  const grade=Number(/(?:^|\D)(8|9|10|11)\s*(?:[-‑]?й\s*)?класс/.exec(query)?.[1]);
  const exam=query.includes('огэ') ? 'oge' : query.includes('егэ') ? 'ege' : '';
  const subjects=[...new Set(catalog.programs.flatMap(program=>program.subjects))].filter(subject=>
    subject.toLocaleLowerCase('ru').replaceAll('ё','е').split(/\s+/).some(word=>word.length>=5 && query.includes(word.slice(0,-2)))
  );
  const matched=catalog.programs.filter(program=>(!grade || program.grades.includes(grade)) &&
    (!exam || program.id===exam || program.title.toLowerCase().includes(exam==='oge'?'огэ':'егэ')) &&
    (!subjects.length || program.subjects.some(subject=>subjects.includes(subject))));
  const reply=(text,action)=>({text,action});

  const pricing=/цен[аыуе]|стоит|рубл|тариф|оплат|прайс|стоимост|деньг/.test(query);
  if (pricing && /пробн|перв.{0,8}урок/.test(query)) return reply('Пробный урок бесплатный и длится 30 минут. На нём разберём одну задачу и составим план подготовки.','trial');
  if (pricing) {
    const lines=catalog.plans.map(plan=>{
      const price=planPrice(plan,promotions);
      return `${plan.name} — ${money.format(price)} ₽ в месяц${price < plan.price ? ' по акции' : ''}. ${plan.description}.`;
    });
    return reply(lines.join('\n')+'\nПервый урок бесплатный.', 'plans');
  }
  if (/акци|скидк|промокод/.test(query)) {
    return reply(promotions.length ? promotions.map(item=>item.title+' — '+item.description).join('\n') :
      'Сейчас в каталоге нет действующих акций. Первый пробный урок бесплатный.','trial');
  }
  if (/запис|заброниров|заявк|как начать/.test(query)) {
    return reply('Нажмите «Пробный урок», выберите класс, предмет и время. Если свободных окон нет, можно попросить школу подобрать время. Для школьника до 18 лет заявку подтверждает родитель.','trial');
  }
  if (/пробн|перв.{0,8}урок|бесплат|сколько.*минут/.test(query)) {
    return reply('На бесплатном пробном за 30 минут преподаватель разберёт с учеником одну задачу, покажет сложное место и поможет составить план занятий. Урок проходит онлайн.','trial');
  }
  if (/распис|какое время|во сколько|слот|когда заняти/.test(query)) {
    return reply('Свободное время видно после выбора предмета. Время указано по Москве. Если доступных окон нет, школа предложит время после заявки.','trial');
  }
  if (/(?:^|[^\p{L}])(?:формат|онлайн|групп|индивидуал|куратор|наставни)/u.test(query)) {
    return reply('Занятия проходят онлайн. Можно выбрать группу, занятия с куратором или индивидуальный формат. Состав и текущая стоимость каждого тарифа есть на странице.','plans');
  }
  if (exam || grade || subjects.length || /предмет|программ|готов|курс/.test(query)) {
    return reply(matched.length ? matched.map(item=>`${item.level}. ${item.title}. ${item.subjects.join(', ')}.`).join('\n') :
      'Для этого запроса пока нет опубликованной программы. Откройте каталог, чтобы посмотреть доступные классы и предметы.','programs');
  }
  return reply('Я могу подсказать программы по классам, цены, условия пробного и как записаться. Например, спросите «Что есть для 9 класса?» или «Сколько стоит обучение?»');
}
