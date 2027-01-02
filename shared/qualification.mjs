export const quizLevel={hard:'совсем тяжело',gaps:'есть пробелы',grow:'хочу лучше',exam:'готовлюсь к экзамену'};
export const quizTime={morning:'утром',after:'после школы',evening:'вечером',weekend:'в выходные'};
export const quizChannel={telegram:'Telegram',friends:'Рекомендация',search:'Поиск',social:'Соцсети',video:'Видеокружок',other:'Другое',skip:'Не указано'};
export const subjectEntry={math:'Математика',russian:'Русский язык',english:'Английский язык',oge:'ОГЭ',ege:'ЕГЭ',other:'Другой предмет'};
export const quizSteps=['role','entry','grade','level','time','channel'];

export function eligibleOptions(catalog,form) {
  const subject=subjectEntry[form.entry];
  return catalog.programs.filter(program=>program.grades.includes(Number(form.grade))).flatMap(program=>{
    if (['oge','ege'].includes(form.entry) && !program.title.toLocaleLowerCase('ru').includes(subject.toLocaleLowerCase('ru')) && program.id!==form.entry) return [];
    return program.subjects.filter(name=>['oge','ege','other'].includes(form.entry) || subject===name)
      .map(name=>({program:program.id,subject:name,label:name+' · '+program.title}));
  });
}

export function slotPreference(slot,time) {
  const date=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Moscow',weekday:'short',hour:'numeric',hourCycle:'h23'});
  const parts=Object.fromEntries(date.formatToParts(slot.at).map(item=>[item.type,item.value]));
  const hour=Number(parts.hour);
  return time==='morning'?hour<12:time==='after'?hour>=12&&hour<17:time==='evening'?hour>=17:['Sat','Sun'].includes(parts.weekday);
}

export const quizSummary=form=>[`${form.grade} класс`,form.subject,quizLevel[form.level],quizTime[form.time]].filter(Boolean).join(' · ');
