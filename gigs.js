import {minutesIn,span} from './schedule.js'

const assignments={
  freelance:['Вычитать каталог кофейни','Сверить цены в прайсе','Собрать таблицу заказов'],
  support:['Разобрать очередь обращений','Проверить ответы чат-бота','Обновить справку магазина'],
  design:['Сверстать афишу концерта','Подготовить обложку подкаста','Собрать макет меню'],
  dev:['Исправить фильтр каталога','Настроить выгрузку отчёта','Починить форму записи']
}

// Only new mornings enable offers. A loaded older day keeps its original choices.
export function offerGig(s){
  if(s.i!==9||s.gig!==null||s.social.request||s.day<5||minutesIn(s)<45)return
  if(s.history.some(h=>h.day>s.day-5&&h.finance?.gig))return
  if(s.referrals?.today){
    s.gig={...s.referrals.today}
    return
  }
  if((s.seed>>>8)%100<75)return
  const {job,rank}=s.career
  const titles=assignments[job].filter(t=>t!==s.history.find(h=>h.finance?.gig)?.finance.gig.title)
  const title=titles[(s.seed>>>16)%titles.length]
  const minutes=Math.max(45,Math.ceil(minutesIn(s)*.75))
  const price=Math.round(([600,750,1050][rank]+(s.seed%3)*100)*minutes/45/10)*10
  s.gig={title,minutes,price}
}
export function gigStatus(s){
  if(!s.gig)return ''
  const total=span(s)
  const required=Math.ceil(total*s.gig.minutes/minutesIn(s))
  const spent=s.parts.gig||0
  if(spent>=required)return 'complete'
  return spent+total-s.elapsed<required?'late':'open'
}
export function gigBias(s){
  const goal=s.gig.friend&&s.gig.course===s.career.target?10:0
  return goal+Math.round(1.8*s.gig.price/s.gig.minutes+(s.energy-60)/2-s.mind.stress/3)
    +(s.money<s.rent+3000?30:0)-s.recovery.level*7
}
export function finishGig(s){
  if(!s.gig)return null
  const paid=gigStatus(s)==='complete'?s.gig.price:0
  const spent=Math.floor((s.parts.gig||0)*minutesIn(s)/span(s))
  const result={...s.gig,spent,paid,started:!!s.parts.gig}
  s.gig=null
  return result
}
