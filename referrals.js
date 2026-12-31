// A recommendation is a one-evening contract, not a change of employment.
export const networks={
  alex:{interest:'study',course:'dev',jobs:[
    ['Собрать форму заявки на ремонт','Мастера пишут мне в три разных чата. Сделаешь одну форму с номером станка и описанием поломки?','Уже пришла первая заявка. Даже фотографию приложили. Я впервые за утро не забыл ни про один станок.'],
    ['Добавить фильтры в журнал заявок','Заявок много. Нужен быстрый поиск по цеху и отметка, какие станки ещё стоят.','Начальник сам открыл журнал на планёрке. Увидел два станка без мастера и тут же отправил людей.']
  ]},
  vika:{interest:'walk',course:'design',jobs:[
    ['Сверстать маршрут фотовыставки','Помнишь дворики у пруда? Хочу, чтобы зрители прошли тем же путём. Нужна схема для телефона.','Сегодня пара прошла весь маршрут. У последнего дома они достали старый семейный снимок с тем же крыльцом.'],
    ['Собрать мобильную фотогалерею','Тем, кто не сможет доехать, хочу показать прогулку в кадрах. Сверстаешь галерею с нашей картой?','Бабушка открыла галерею на телефоне и узнала двор, где выросла. Теперь просит добавить соседнюю улицу.']
  ]},
  sonya:{interest:'book',course:'freelance',jobs:[
    ['Вычитать подборку рассказов','Клуб печатает первый сборник. Нужен свежий взгляд, особенно на имена и даты.','Ты спас финал. Наш сыщик чуть не сел в поезд за сутки до отправления.'],
    ['Подготовить сборник к печати','Типография ждёт оглавление, подписи авторов и список последних правок. Возьмёшь на себя сверку?','Забрала пробный экземпляр. На последней странице теперь и твоё имя.']
  ]},
  tim:{interest:'sport',course:'support',jobs:[
    ['Подготовить ответы для забега','Я отвечаю за звук на забеге. Организаторы ищут человека, который объяснит новичкам правила старта и разминки.','Твою памятку закрепили в чате. Даже мой басист разобрался и записался на пять километров.'],
    ['Разобрать обращения участников','Перед вторым стартом накопились вопросы про дистанции и смену группы. Поможешь с ответами?','Все получили новые номера до открытия стартового коридора. Впервые ведущему не пришлось никого искать по громкой связи.']
  ]}
}
export const referralTerms=[
  {bond:35,level:1,minutes:45,price:1200,points:2},
  {bond:60,level:2,minutes:60,price:1950,points:4}
]
export const newReferrals=()=>({today:null,portfolio:[]})
export function nextReferral(s,id){
  const net=networks[id],friend=s.social.friends[id]
  if(!Object.hasOwn(networks,id)||!friend)return null
  const step=s.referrals.portfolio.filter(r=>r.friend===id).length
  if(step>=net.jobs.length)return null
  const terms=referralTerms[step]
  const level=s.hobbies.skills[net.interest].earned.length
  const ready=!friend.missedDay&&friend.points>=terms.bond&&level>=terms.level
  return {friend:id,step,course:net.course,interest:net.interest,title:net.jobs[step][0],...terms,ready}
}
export const referralStory=r=>networks[r.friend].jobs[r.step]
export function referralDate(s){
  const last=s.history.find(h=>h.finance?.gig)
  const special=s.history.find(h=>h.finance?.gig?.friend)
  const current=s.log[9]?.gig||s.gig
  return Math.max(10,last?last.day+5:0,special?special.day+10:0,
    current?s.day+(current.friend?10:5):0)
}
export function morningReferral(s){
  const state=s.referrals
  state.today=null
  if(s.day<referralDate(s)||s.social.request)return
  const available=s.times[10]-s.times[9]
  const recent=id=>s.history.find(h=>h.finance?.gig?.friend===id)?.day||0
  const goal=r=>Number(r.course===s.career.target)
  const choices=Object.keys(s.social.friends).map(id=>nextReferral(s,id))
    .filter(r=>r?.ready&&r.minutes<=available)
    .sort((a,b)=>recent(a.friend)-recent(b.friend)||goal(b)-goal(a))
  if(choices.length)state.today=choices[0]
}
export function settleReferral(s,gig){
  if(!gig?.friend)return
  const state=s.referrals
  state.today=null
  if(!gig.paid||state.portfolio.some(r=>r.friend===gig.friend&&r.step===gig.step))return
  // Only the referred course earns credit, even if the player changed tracks.
  s.career.progress[gig.course].points+=gig.points
  s.skill+=gig.points
  state.portfolio.push({day:s.day,friend:gig.friend,step:gig.step,price:gig.paid,course:gig.course,points:gig.points})
}
