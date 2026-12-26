import { features,money,planPrice,slotDate,sources } from './catalog.mjs';

const button = (label, action) => ({label,action});
const menu = button('← В начало','home');
const selectable = (options, key) => options.map((label,index) => button(label,key + ':' + index));

export function newJourney(payload, catalog) {
  const [prefix, programId, index, campaign] = payload.split('_');
  const grade = Number(prefix.slice(1));
  const program = catalog.programs.find(item => item.id === programId && item.grades.includes(grade));
  const subject = program?.subjects[Number(index)];
  const source = Object.hasOwn(sources,campaign) ? campaign : Object.hasOwn(sources,payload) ? payload : 'direct';
  const initial = { step:'home', source };
  if (/^b(?:8|9|10|11)$/.test(prefix)) {
    return {...initial,step:'role',hintGrade:grade,hintProgram:program?.id,hintSubject:subject};
  }
  return /^p(?:8|9|10|11)$/.test(prefix) && subject
    ? { ...initial,step:'handoff',grade,program:program.id,subject }
    : initial;
}

export function changeJourney(state, action, resources) {
  const { catalog, slots, requestId } = resources;
  const program = catalog.programs.find(item => item.id === state.program);
  const choices = catalog.programs.filter(item => item.grades.includes(state.grade));
  const [key,value] = action.split(':');
  if (key === 'home') return { step:'home',source:state.source };
  switch (state.step) {
    case 'home':
      if (key === 'trial') return { ...state,step:'role' };
      if (key === 'plans') return { ...state,step:'plans' };
      if (key === 'programs') return { ...state,step:'programs' };
      break;
    case 'plans':
    case 'programs':
      if (key === 'trial') return { ...state,step:'role',plan:catalog.plans.find(item => item.id === value)?.id };
      break;
    case 'handoff':
      if (key === 'parent') return { ...state,step:'slot',role:'parent' };
      break;
    case 'role':
      if (['parent','adult','student'].includes(key)) {
        const next={ ...state,step:'grade',role:key };
        return state.hintGrade ? changeJourney(next,'grade:'+state.hintGrade,resources) : next;
      }
      break;
    case 'grade':
      if (key === 'grade' && [8,9,10,11].includes(Number(value))) {
        const grade = Number(value);
        const hint = catalog.programs.find(item => item.id === state.hintProgram && item.grades.includes(grade));
        if (hint?.subjects.includes(state.hintSubject)) return { ...state,grade,program:hint.id,subject:state.hintSubject,step:state.role === 'student' ? 'share' : 'slot' };
        if (hint) return { ...state,grade,program:hint.id,step:'subject' };
        return { ...state,step:'program',grade };
      }
      break;
    case 'program':
      if (key === 'program' && choices.some(item => item.id === value)) return { ...state,step:'subject',program:value };
      break;
    case 'subject':
      if (key === 'subject' && program?.subjects[Number(value)]) {
        return { ...state,subject:program.subjects[Number(value)],step:state.role === 'student' ? 'share' : 'slot' };
      }
      break;
    case 'slot':
      if (key === 'slot' && (value === 'later' || slots.some(item => item.id === Number(value)))) {
        return { ...state,step:'consent',slot:value === 'later' ? null : Number(value) };
      }
      break;
    case 'consent':
      if (key === 'agree') return { ...state,step:'contact',consent:true,requestKey:requestId };
      break;
  }
  return state;
}

export function renderJourney(state, {catalog,slots = [],botName,privacyUrl,accepting = true}) {
  const { brand } = catalog;
  const program = catalog.programs.find(item => item.id === state.program);
  const reply = (text, buttons = [], extra = {}) => ({text,buttons:[...buttons,menu],...extra});
  switch (state.step) {
    case 'home': {
      return {
        text:`Здравствуйте! Я ${brand.mascot}, помощник школы «${brand.name}». 🐯\n\nНапишите, в каком классе учится ребёнок и какой предмет нужен. Я помогу подобрать программу, сравнить тарифы или записаться на бесплатный пробный урок.`,
        buttons:[button('Записаться на пробный','trial'),button('Программы','programs'),button('Сравнить тарифы','plans')]
      };
    }
    case 'programs':
      return reply(catalog.programs.map(item => `${item.level} · ${item.title}\n${item.description}`).join('\n\n') || 'Список программ обновляется.',[button('Выбрать пробный урок','trial')]);
    case 'plans':
      return reply(catalog.plans.map(item => `${item.name} · ${money.format(planPrice(item,catalog.promotions))} ₽/мес\n${features.filter((_,index) => item.features[index]).join(', ')}`).join('\n\n'),catalog.plans.map(item => button(item.name,'trial:'+item.id)));
    case 'role':
      return reply('Кто выбирает пробный урок?',[button('Я родитель','parent'),button('Я ученик до 18 лет','student'),button('Я ученик, мне уже 18','adult')]);
    case 'grade':
      return reply('В каком классе учится школьник?',[8,9,10,11].map(grade => button(grade + ' класс','grade:'+grade)));
    case 'program': {
      const choices = catalog.programs.filter(item => item.grades.includes(state.grade));
      return reply(choices.length ? 'Выберите программу подготовки.' : 'Сейчас для этого класса нет открытой программы.',choices.map(item => button(item.title,'program:'+item.id)));
    }
    case 'subject':
      return reply('Какой предмет разберём на пробном?',selectable(program?.subjects ?? [],'subject'));
    case 'share': {
      const index = program?.subjects.indexOf(state.subject);
      const payload = index >= 0 ? `p${state.grade}_${state.program}_${index}_${state.source}` : '';
      const shareUrl = botName && payload ? `https://t.me/${botName}?start=${payload}` : '';
      return reply(`Хороший выбор: ${state.subject}, ${state.grade} класс. Передай запись родителю: он сможет выбрать время и оставить свой контакт.${shareUrl ? '\n\n'+shareUrl : ''}`,[],{shareUrl,parentPayload:payload});
    }
    case 'handoff':
      return reply(`Школьник выбрал пробный урок: ${state.subject}, ${state.grade} класс. Кто будет оформлять запись?`,[button('Я родитель, продолжить','parent')]);
    case 'slot':
      if (!accepting) return reply('Школа пока не открыла запись на пробное занятие. Можно выбрать другую программу или задать вопрос.');
      return reply(slots.length ? 'Выберите время пробного урока (мск).' : 'Школа подберёт удобное время после заявки.',[
        ...slots.slice(0,8).map(item => button(slotDate.format(item.at)+(item.teacher?' · '+item.teacher:''),'slot:'+item.id)),button('Подберите время для меня','slot:later')
      ]);
    case 'consent':
      return reply(`Школа «${brand.name}» использует контакт, чтобы согласовать пробный урок.${privacyUrl ? '\nКак используется контакт: '+privacyUrl : ''}`,[button('Согласен, продолжить','agree')]);
    case 'contact':
      return reply('Поделитесь своим телефоном кнопкой или напишите свой Telegram @username.',[],{contact:accepting});
    case 'done':
      return reply(`Заявка №${state.lead} принята. ${state.booking ? `Пробный урок — ${slotDate.format(state.booking.at)} мск, ${state.booking.minutes} минут. Преподаватель: ${state.booking.teacher}. Школа свяжется с вами и пришлёт ссылку.` : 'Школа свяжется с вами, чтобы подобрать время.'}`);
    default:
      return renderJourney({step:'home'}, {catalog});
  }
}
