// Birthdays follow the game calendar. Personal news is shared only once.
const calendar={
  alex:{
    birthday:11,
    wish:'Спасибо! Мама опять нашла нашу школьную фотографию. У тебя там под мышкой шахматная доска размером с тебя.',
    title:'Первый проект в цехе',
    news:'Сегодня запускаем линию по моим чертежам. Всю ночь мысленно проверял каждый болт.',
    reply:'Спасибо, что веришь в меня. Запомню твои слова на случай, если опять начну сомневаться.',
    update:'Всё заработало. Видео для отчёта переснимали три раза.',
    after:'Запустили! Когда пошли первые детали, я даже забыл снять видео.'
  },
  vika:{
    birthday:23,
    wish:'Спасибо! Решила каждый год в этот день снимать себя на плёнку. В этот раз сработал даже таймер.',
    title:'Открытие выставки',
    news:'Сегодня открывают мою выставку. Всё думаю, придёт ли хоть кто-то, кроме родни.',
    reply:'Спасибо! Пожалуй, перестану прятаться за камерой и сама встречу гостей.',
    update:'Открытие прошло хорошо. Сегодня сама развешиваю подписи к снимкам.',
    after:'Вчера один мальчик узнал свой двор на снимке и привёл за руку всю семью.'
  },
  sonya:{
    birthday:39,
    wish:'Спасибо! Мне подарили три одинаковых детектива. Книжный клуб обеспечен на месяц.',
    title:'Первое чтение рассказа',
    news:'Решилась прочитать в клубе свой рассказ. Спрятала листы внутрь чужой книги, так спокойнее.',
    reply:'Ты прав, прочту как есть. Даже смешную сцену с котом оставлю.',
    update:'Рассказ прочитала. В следующий раз попробую читать без листка.',
    after:'Угадай, кого вчера попросили вернуть в следующей главе? Кота!'
  },
  tim:{
    birthday:54,
    wish:'Спасибо! Ребята записали поздравление на все дорожки. Пойду послушаю каждую по отдельности.',
    title:'Первое выступление',
    news:'Сегодня я впервые выйду из-за пульта на сцену. Соло всего восемь тактов, а руки дрожат.',
    reply:'Спасибо. Представлю, что мы опять вдвоём в пустой студии.',
    update:'Выступил. На записи слышно, как я перед соло считаю вслух.',
    after:'Сыграл! На втором круге басист кивнул мне и уступил ещё восемь тактов.'
  }
}
export function nextBirthday(id,day){
  const first=calendar[id].birthday
  return first+365*Math.max(0,Math.ceil((day-first)/365))
}
export function ageAt(id,initial,day){
  return initial+Math.floor((day-calendar[id].birthday)/365)+1
}
export function startOccasion(s){
  const a=s.social
  a.occasion=null
  const ids=Object.keys(a.friends)
  const birthday=ids.find(id=>nextBirthday(id,s.day)===s.day)
  if(birthday){
    a.occasion={id:birthday,type:'birthday'}
    return
  }
  if(s.day<15||a.request||s.history.some(h=>h.day>s.day-5&&h.social?.occasion?.type==='news'))return
  const id=ids.find(id=>{
    const f=a.friends[id]
    return !f.newsDay&&!f.missedDay&&f.points>=35&&f.meetings+f.calls>=3
  })
  if(id){
    a.occasion={id,type:'news'}
    a.friends[id].newsDay=s.day
  }
}
export const occasionTitle=e=>e.type==='birthday'?'День рождения':calendar[e.id].title
export const occasionNews=e=>calendar[e.id].news
export const occasionAfter=e=>e.via?calendar[e.id].after:calendar[e.id].update
export function pendingOccasion(s){
  const e=s.social.occasion
  return !s.done&&e&&!e.via&&!s.social.friends[e.id].missedDay?e:null
}
export function markOccasion(s,id,kind){
  const e=pendingOccasion(s)
  if(e?.id!==id||!['call','text','meet'].includes(kind))return null
  e.via=kind
  e.reply=e.type==='birthday'?calendar[id].wish:calendar[id].reply
  return e
}
