// Rates are fictional rubles per four-hour block at ordinary quality.
// Each grade requires both a course score and productive hours in that field.
export const professions={
  freelance:{
    title:'Фриланс',company:'Биржа «Дело»',course:'Работа с заказами',symbol:'case',
    details:'Каждый балл курса добавляет 25 ₽ к ставке в фокусе, до 500 ₽. При работе с перерывами прибавка не действует.',
    grades:[['Фрилансер',0,0,1250,830],['Специалист',6,30,1480,970],['Эксперт',38,290,1820,1150]],
    lessons:['Оценка сроков','Переговоры о цене','Портфолио','Техническое задание'],
    tasks:['Оценю объём работы, пока заказчик на связи.','Надо внести последние правки и отправить проект.','Соберу материалы для нового заказа.'],
    energy:0,stress:0
  },
  support:{
    title:'Поддержка',company:'Сервис «Маяк»',course:'Общение с клиентами',symbol:'headset',
    details:'Берут без подготовки. Перерывы меньше влияют на оплату. За 4 часа экономит 3 энергии, но добавляет 3 стресса.',
    grades:[['Оператор',0,0,1320,1150],['Старший оператор',4,24,1620,1370],['Руководитель смены',32,250,2080,1660]],
    lessons:['Диалог в чате','Сложные обращения','Разбор жалоб','Наставничество'],
    tasks:['В очереди уже семь обращений. Начну с самого старого.','У клиента пропал заказ. Посмотрю, где он застрял.','Помогу новичку разобрать сложное обращение.'],
    energy:3,stress:3
  },
  design:{
    title:'Веб-дизайн',company:'Студия «Контур дня»',course:'Дизайн интерфейсов',symbol:'pen',
    details:'Спокойная работа. За 4 часа экономит 2 энергии и снижает стресс на 2 относительно фриланса.',
    grades:[['Стажёр-дизайнер',3,0,1540,970],['Дизайнер',9,30,2020,1270],['Ведущий дизайнер',44,310,2610,1580]],
    lessons:['Композиция','Типографика','Макет для телефона','Прототипирование'],
    tasks:['Нарисую карточку товара для мобильного каталога.','Попробую две версии главного экрана.','Проверю, легко ли найти корзину на телефоне.'],
    energy:2,stress:-2
  },
  dev:{
    title:'Программирование',company:'Разработка «Север»',course:'Веб-разработка',symbol:'code',
    details:'Самая высокая ставка в фокусе. За 4 часа расходует ещё 4 энергии и добавляет 4 стресса.',
    grades:[['Младший разработчик',6,0,1880,980],['Разработчик',15,42,2530,1340],['Ведущий разработчик',55,360,3420,1760]],
    lessons:['Основы JavaScript','Компоненты Vue','Сервер на Node.js','Автотесты'],
    tasks:['Поймаю ошибку, из-за которой корзина иногда пустеет.','Соберу форму заказа и проверю её на телефоне.','Пора покрыть новый модуль тестами.'],
    energy:-4,stress:4
  }
}
export const isShift=k=>['work','slow','stall'].includes(k)
export function newCareer(legacy=0){
  const progress=Object.fromEntries(Object.keys(professions).map(id=>[id,{points:0,minutes:0}]))
  progress.freelance.points=legacy
  return {job:'freelance',target:'freelance',rank:0,progress,last:null}
}
export function setGoal(c,id){
  if(!Object.hasOwn(professions,id)||id===c.target)return false
  c.target=id
  return true
}
export function rankFor(c,id){
  const p=c.progress[id]
  return professions[id].grades.findLastIndex(([,points,hours])=>p.points>=points && p.minutes>=hours*60)
}
export function nextPosition(c){
  const ready=rankFor(c,c.target)>=0
  const job=ready?c.target:c.job
  const rank=rankFor(c,job)
  return {job,rank,change:job!==c.job?'hire':rank>c.rank?'raise':null}
}
export function startWorkday(c,day){
  const next=nextPosition(c)
  if(next.change)c.last={...next,day}
  c.job=next.job
  c.rank=next.rank
}
export function rates(c,id=c.job,rank=c.rank){
  const grade=professions[id].grades[rank]
  const premium=id==='freelance'?Math.min(500,c.progress.freelance.points*25):0
  return {work:grade[3]+premium,slow:grade[4],stall:250}
}
export function workTerms(c,key){
  const active=key==='work'||key==='slow'
  const job=professions[c.job]
  return {cash:rates(c)[key],energy:active?job.energy:0,stress:active?job.stress:0}
}
export function topic(c,id){
  const lessons=professions[id].lessons
  return lessons[c.progress[id].points%lessons.length]
}
export function shiftProgress(c,chunks,duration,minutes){
  let practice=0,pressure=0
  for(const [key,t] of chunks){
    const spent=minutes*t/duration
    if(key==='work'||key==='slow'){
      practice+=spent*(key==='work'?1:.65)
      pressure+=spent*workTerms(c,key).stress/240
    }
  }
  return {practice:Math.round(practice),stress:Math.round(pressure)}
}
export function recordCareer(c,{course,study,practice,pay}){
  c.progress[c.job].minutes+=practice
  c.progress[course].points+=study
  return {job:c.job,rank:c.rank,course,study,practice,pay}
}
