import {recordLife} from './life.js'
import {morningRequest,activeRequest,helpProgress} from './requests.js'
import {newHousing,moveMorning,fxHome} from './housing.js'
import {newSocial,considerInvite,socialMorning,socialStage,socialNight,nextCaller} from './social.js'
import {newCity,routeFor,eveningStart,canLeave,depart,outing,finishVisit,remainingEvening} from './city.js'
import {newMarket,openMarket,groceryCost,planTreat,todaysTreat,treatChoice,settleTreat,statement,bills} from './economy.js'
import {newCareer,startWorkday,workTerms,isShift,shiftProgress,recordCareer} from './career.js'
import {newHome,homeSnapshot,furnishing,useHome,closeHome,bedding} from './home.js'
import {newMind,settleMind,closeMind,wakeMind,dailyPenalty,enjoyment} from './psyche.js'
import {newVitals,settleStage,settleWeight,nightForecast,afterNight} from './physiology.js'
import {baseline,span,minutesIn} from './schedule.js'
import {choose,quality,loseFocus,pauseReason} from './behavior.js'
export {duration} from './schedule.js'
export const activities = {
  help: ['Помочь другу','Посмотрю внимательно, пока есть время.',-8,6,0,3,35],
  walk: ['Выйти в город','Надо хоть немного сменить обстановку.',0,0,0,0,30],
  skip: ['Пропустить еду', 'Уже столько времени? Поем потом…', -12, -4, 0, 2, 12],
  tidy: ['Навести порядок', 'Открою окно и наконец разберу стол.', -5, 7, 0, 3, 22],
  wake: ['Встать и размяться', 'Пока город спит, успею немного размяться.', 3, 4, 0, 0, 30],
  nap: ['Ещё поспать', 'Ещё полчасика… Будильник ведь можно переставить.', 8, 0, 0, 0, 78],
  scroll: ['Полистать ленту', 'Посмотрю, что там нового. Буквально на минутку.', -3, 2, 0, 3, 68],
  cook: ['Приготовить дома', 'В холодильнике ещё есть яйца и сыр. Сделаю омлет.', 10, 1, -140, 2, 51],
  order: ['Заказать еду', 'Сегодня без горы посуды. Возьму что-нибудь готовое.', 9, 6, -490, 2, 57],
  snack: ['Перекусить', 'Сделаю бутерброд и немного полежу.', 4, -2, -75, 2, 42],
  work: ['Работать в фокусе', 'Отключу уведомления и закрою задачу за один раз.', -18, -4, 1250, 1, 46],
  slow: ['Работать с перерывами', 'Поработаю понемногу, с перерывами на чай.', -10, -1, 830, 1, 64],
  stall: ['Тянуть время', 'До сдачи ещё далеко. Успею… наверное.', -3, -6, 250, 1, 31],
  sport: ['Потренироваться', 'Гантели уже у дивана. Начну с одного подхода.', -10, 8, 0, 3, 14],
  rest: ['Отдохнуть', 'Хочу просто растянуться на диване в тишине.', 11, 3, 0, 3, 55],
  study: ['Пройти урок', 'Ещё один урок, и смогу брать заказы посложнее.', -9, 2, 0, 1, 24],
  chat: ['Позвонить другу', 'Интересно, как у Лёхи прошёл первый день на работе?', -2, 9, 0, 3, 37],
  book: ['Почитать', 'Вчера остановился на самом интересном месте.', 3, 5, 0, 3, 28],
  sleep: ['Лечь пораньше', 'Закрою шторы. Завтра скажу себе спасибо.', 0, 3, 0, 0, 36]
}
const meal = ['cook','snack','order','skip']
const shift = ['work','slow','stall']
const free = ['sport','rest','study','chat','scroll','book','tidy']
export const slots = [
  ['07:00','Подъём',['wake','nap','scroll']],
  ['07:30','Завтрак',meal],
  ['08:30','До работы',free],
  ['09:00','Первый заказ',shift],
  ['13:00','Обед',meal],
  ['14:00','Второй заказ',shift],
  ['18:00','После работы',free],
  ['19:00','Ужин',meal],
  ['20:00','Свободный вечер',[...free,'walk']],
  ['21:30','Время для себя',free],
  ['22:30','Перед сном',['sleep','book','scroll']]
]
export const clamp = x => Math.min(100,Math.max(0,x))
export const cap = s => Math.min(30, 12+Math.floor(s.practice/2))
export function create(seed=2,{plan,times}={}) {
  const s = {
    housing:newHousing(), social:newSocial(), city:newCity(), market:newMarket(), career:newCareer(), home:newHome(), mind:newMind(), vitals:newVitals(), nextTimes:[...baseline], pauseMode:"", seed, day:1, i:0, elapsed:0, energy:66, mood:62, money:15000,
    will:12, practice:0, skill:0, body:55, rent:800,
    habits:Object.fromEntries(Object.entries(activities).map(([k,a])=>[k,a[6]])),
    plan:['wake','cook','book','work','cook','work','sport','cook','study','chat','sleep'],
    log:[], history:[], streak:0
  }
  if(plan && plan.length===slots.length && slots.every((r,i)=>r[2].includes(plan[i]))) s.plan=[...plan]
  if(times && times.length===baseline.length && baseline.every((b,i)=>Number.isInteger(times[i]) && times[i]%15===0 && Math.abs(times[i]-b)<=90 && times[i]<1440 && (!i||times[i]>times[i-1])))s.nextTimes=[...times]
  startDay(s)
  return s
}
function startDay(s) {
  s.times=[...s.nextTimes]
  s.city.trip=null
  s.reminder=null
  s.home.receipts=[]
  s.home.cleanAt=null
  s.changes=0
  s.inspired=false
  s.opening = {money:s.money, body:s.body, mood:s.mood, skill:s.skill, will:s.will}
  s.log=[]
  moveMorning(s)
  openMarket(s)
  socialMorning(s)
  morningRequest(s)
  begin(s)
}
function begin(s) {
  s.elapsed=0
  s.parts={}
  s.directed={}
  s.pending=0
  s.course=s.career.target
  s.place=homeSnapshot(s.home)
  s.intent=s.home.cleanAt===s.i?'tidy':s.plan[s.i]
  if(s.home.cleanAt===s.i)s.home.cleanAt=null
  considerInvite(s)
  s.social.caller=nextCaller(s)
  eveningStart(s)
  const keys=slots[s.i][2]
  choose(s,activeRequest(s)?[...keys,'help']:keys)
  planTreat(s)
}
export function cost(s,key) {
  if(key===s.current || key===(s.drift?.to??s.auto)) return 0
  if(key===s.drift?.from) return 2
  const alt=s.ranking.find(r=>r.key===key)
  if(!alt) return Infinity
  return Math.max(1,Math.ceil((s.ranking[0].score-alt.score)/10))
}
export function intervene(s,key) {
  if(s.done)return false
  if(key==='help'){
    if(!activeRequest(s)||helpProgress(s)==='late')return false
  }else if(!slots[s.i][2].includes(key))return false
  if(key==='walk'&&(!canLeave(s)||!s.ranking.some(a=>a.key==='walk')))return false
  const price=cost(s,key)
  if(key===s.current) return true
  if(price>s.will+s.pending) return false
  s.will+=s.pending-price
  s.pending=price
  s.current=key
  return true
}
export function schedule(s,i,key) {
  if(!slots[i]?.[2].includes(key)) return false
  // A change made after the decision only affects tomorrow.
  s.plan[i]=key
  return true
}
function ingredients(s,fraction){
  const retail=-Math.round((activities.cook[4]+furnishing(s.place,'cook').price)*fraction)
  return groceryCost(s,retail)
}
export function effects(s,key,fraction=1) {
  const [,,energy,mood,cash]=activities[key]
  const bonus=furnishing(s.place,key)
  const q=quality(s,key)
  const job=workTerms(s.career,key)
  const scale=isShift(key)?minutesIn(s)/240:
    key==='nap'||key==='sleep'?Math.min(1.5,minutesIn(s)/30):1
  const amount=Math.round(((job.cash??cash)+bonus.price)*fraction*q*scale*bonus.pay)
  return {energy:Math.round(((energy+job.energy)*(q>1?1.15:1)+bonus.energy)*fraction*scale),
    mood:Math.round((enjoyment(s.mind,key,mood)*(mood>0?q:1)+bonus.mood)*fraction),
    money:key==='cook'?0-ingredients(s,fraction).cash:amount}
}
export function gains(s,key) {
  const q=quality(s,key)
  if(key==='sport')return furnishing(s.place,key).form+Math.max(0,Math.round(Math.min(1,minutesIn(s)/60)*3*q*(s.vitals.load>=55?.4:1)))
  if(key==='study')return q>1 && minutesIn(s)>=60?2:1
  return 0
}
export function tick(s,ms,mode="") {
  if(s.done || !Number.isFinite(ms) || ms<=0) return
  s.pending=0
  while(ms>0 && !s.done) {
    depart(s)
    const size=span(s)
    const boundary=s.checked?size:Math.round(size*.4)
    const part=Math.min(boundary-s.elapsed,ms)
    s.parts[s.current]=(s.parts[s.current]||0)+part
    if(s.current!==(s.drift?.to??s.auto))s.directed[s.current]=(s.directed[s.current]||0)+part
    s.elapsed+=part
    ms-=part
    if(s.elapsed>=boundary){
      if(!s.checked) {
        loseFocus(s)
        if(!s.drift)continue
      } else finish(s)
      if(!s.done && s.elapsed===0 && s.reminder===s.i){
        s.reminder=null
        if(!s.mind.satisfied)return 'Время для желания'
      }
      if(!s.elapsed&&s.market.pause&&treatChoice(s)?.buy)return 'Миша собирается потратиться'
      if(!s.elapsed&&s.social.pauseRequests&&activeRequest(s))return 'Просьба о помощи'
      if(!s.elapsed&&s.i===8&&s.social.invite?.status==='accepted'&&s.social.pause)return 'Встреча с другом'
      if(!s.elapsed&&s.i===8&&s.city.pause&&s.city.route&&!s.city.route.reason)return 'Вечер в городе'
      const reason=pauseReason(s,mode)
      if(reason)return reason
    }
  }
}
function feelings(s,p,chunks,duration,changed,q){
  return settleMind(p,{day:s.day,index:s.i,minutes:minutesIn(s),chunks,duration,changed,q,drift:s.drift,lowEnergy:s.energy<35,jobStress:shiftProgress(s.career,chunks,duration,minutesIn(s)).stress})
}
// Preview a full stage without touching the real memory or RNG.
export function previewAction(s,k){
  const p=structuredClone(s.mind)
  const d=effects(s,k)
  const emotion=feelings(s,p,[[k,1]],1,k!==(s.drift?.to??s.auto),quality(s,k))
  if(k==='walk'&&s.city.route){
    const r=outing(s.city.trip||s.city.route,s.city.trip?minutesIn(s)-Math.round(s.city.trip.start*minutesIn(s)/span(s)):remainingEvening(s))
    return {money:s.city.trip?0:-r.fare,energy:r.energy,mood:clamp(s.mood+r.mood+emotion.mood)-s.mood,stress:clamp(p.stress-r.calm)-s.mind.stress}
  }
  const item=treatChoice(s)?.buy?todaysTreat(s):null
  return {...d,money:d.money-(item?.price||0),
    mood:clamp(s.mood+d.mood+emotion.mood+(item?.mood||0))-s.mood,
    stress:clamp(p.stress-(item?.relief||0))-s.mind.stress}
}
function finish(s) {
  const duration=span(s)
  const bonus=k=>k==='help'?2:!s.mind.satisfied && k===s.mind.wish?1:0
  const chunks=Object.entries(s.parts).sort((a,b)=>b[1]-a[1]||bonus(b[0])-bonus(a[0]))
  const key=chunks[0][0]
  const delta={money:0,mood:0,energy:0}
  let used=0
  for(const [k,ms] of chunks) {
    const d=effects(s,k,ms/duration)
    if(k==='cook'){
      used=ingredients(s,ms/duration).used
      s.market.stock-=used
    }
    for(const prop in delta) delta[prop]+=d[prop]
  }
  const q=quality(s,key)
  const growth=gains(s,key)
  const sustained=chunks[0][1]>=duration/2
  const changed=sustained && s.directed[key]>=duration/2
  const sportQuality=quality(s,'sport')
  const order=useHome(s.home,s.place,{chunks,duration,minutes:minutesIn(s),effort:quality(s,'tidy')})
  const emotion=feelings(s,s.mind,chunks,duration,changed,q)
  if(emotion.fulfilled)s.reminder=null
  const visit=finishVisit(s,duration)
  if(visit){
    delta.energy+=visit.energy
    delta.mood+=visit.mood
    emotion.stress-=Math.min(visit.calm,s.mind.stress)
    s.mind.stress=clamp(s.mind.stress-visit.calm)
  }
  const treat=settleTreat(s)
  if(treat){
    delta.money-=treat.price
    delta.mood+=treat.mood
    s.mind.stress=clamp(s.mind.stress-treat.relief)
  }
  delta.mood+=emotion.mood
  const stage=recordStage(s.vitals,s.day,s.i,minutesIn(s),chunks,duration,sportQuality)
  s.money+=delta.money
  if(visit)delta.money-=visit.fare // charged on departure
  s.mood=clamp(s.mood+delta.mood)
  s.energy=clamp(s.energy+delta.energy)
  // Only a sustained action trains a habit.
  if(sustained) {
    s.habits[key]=Math.min(95,s.habits[key]+(q<1?2:q>1?6:4))
    if(key!==s.auto) s.habits[s.auto]=Math.max(5,s.habits[s.auto]-3)
    if(key==='study') s.skill+=growth
    if(key==='sport') s.body=clamp(s.body+growth)
  }
  const career=recordCareer(s.career,{
    course:s.course,study:key==='study' && sustained?growth:0,
    practice:shiftProgress(s.career,chunks,duration,minutesIn(s)).practice,
    pay:isShift(key)?delta.money:0
  })
  if(changed)s.changes++
  const contacts=socialStage(s,key,sustained,visit)
  s.log.push({contacts,visit,used,treat,career,order,emotion,stage,key,auto:s.auto,intent:s.intent,chunks,delta,duration,q,sustained,
    reason:s.reason,drift:s.drift,changed:!!changed})
  if(s.i<slots.length-1) {
    s.i++
    begin(s)
    return
  }
  s.done=true
  const nutrition=settleWeight(s.vitals)
  s.money-=s.rent+bills(s.day)
  s.body=clamp(s.body-1-(s.energy<20?2:0))
  const trained=s.log.some(row=>row.key==='sport' && row.sustained)
  const practiced=s.log.some(row=>row.changed && row.key===row.intent)
  if(practiced) s.practice++
  s.streak=trained?s.streak+1:0
  if(!s.goalDay && s.streak>=3 && s.money>=20000) s.goalDay=s.day
  const home=closeHome(s.home,fxHome(s))
  s.mood=clamp(s.mood+home.mood)
  s.mind.stress=clamp(s.mind.stress+home.stress)
  const social=socialNight(s)
  const mind=closeMind(s.mind,s.vitals.debt,s.money<0)
  const workday={job:s.career.job,rank:s.career.rank,
    pay:s.log.reduce((n,r)=>n+(isShift(r.key)?r.delta.money:0),0),
    study:s.skill-s.opening.skill,
    practice:s.log.reduce((n,r)=>n+(r.career?.practice||0),0)}
  s.history.unshift({address:s.housing.id,owned:s.housing.owned,social,visit:s.log[8].visit||null,finance:statement(s),workday,home,mind,nutrition,night:s.vitals.night,day:s.day,net:s.money-s.opening.money,trained,changed:practiced,
    count:s.log.filter(r=>r.key===r.intent && r.sustained).length})
  s.history.length=Math.min(14,s.history.length)
  recordLife(s)
}
export function tomorrow(s) {
  if(!s.done) return
  const forecast=previewNight(s)
  s.day++
  startWorkday(s.career,s.day)
  s.i=0
  s.done=false
  s.vitals=afterNight(s.vitals,forecast)
  s.energy=forecast.morning
  wakeMind(s.mind,s.day,s.vitals.debt)
  s.mood=clamp(Math.round(s.mood*.54+22-s.mind.burnout*.09))
  s.will=Math.max(6,cap(s)-dailyPenalty(s.mind)-(s.energy<45?3:0)-(s.mood<35?2:0)-Math.min(3,Math.floor(s.vitals.debt/60)))
  startDay(s)
}

export function previewNight(s){
  return nightForecast(s.vitals,s.times.at(-1),s.nextTimes[0],s.energy,bedding(s.home,fxHome(s)))
}
function recordStage(v,day,index,minutes,chunks,duration,effort){
  return settleStage(v,{day,index,minutes,shares:chunks.map(([k,t])=>[k,t/duration]),effort})
}
// Keep v0.2 progress and the active decision. Replay only completed stages
// from today's log. Earlier days have no food records.
export function upgradeSave(saved){
  const s=structuredClone(saved)
  if(!s.housing)s.housing=newHousing()
  if(!s.social){
    s.social=newSocial()
    s.social.friends.alex.last=s.day
    s.social.caller=nextCaller(s)
    if(!s.done&&s.i<8)socialMorning(s)
  }
  s.habits.help??=activities.help[6]
  s.social.request??=null
  s.social.pauseRequests??=false
  if(!s.city){
    s.city=newCity()
    s.habits.walk=activities.walk[6]
  }
  if(!s.market)s.market=newMarket()
  if(!s.career){s.career=newCareer(s.skill);s.course=s.career.target}
  if(!s.home){s.home=newHome();s.place=homeSnapshot(s.home)}
  if(!s.mind){
    s.mind=newMind()
    s.reminder=null
    s.mind.satisfied=s.log.some(r=>r.key===s.mind.wish && r.sustained)
  }
  if(s.vitals)return s
  s.vitals=newVitals()
  for(const [i,row] of s.log.entries()){
    row.stage=recordStage(s.vitals,s.day,i,s.times[i+1]-s.times[i],row.chunks,row.duration,row.key==='sport'?row.q:1)
  }
  if(s.done)s.history[0].nutrition=settleWeight(s.vitals)
  return s
}

export function wishSlot(s){
  if(s.done||s.mind.satisfied)return -1
  return slots.findIndex((slot,i)=>i>s.i&&slot[2].includes(s.mind.wish))
}
export function toggleReminder(s){
  const i=wishSlot(s)
  s.reminder=s.reminder===i||i<0?null:i
}

export function nextCleaning(s){
  return s.done?-1:slots.findIndex((slot,i)=>i>s.i && slot[2].includes('tidy'))
}
export function planCleaning(s){
  const i=nextCleaning(s)
  s.home.cleanAt=i<0 || s.home.cleanAt===i?null:i
}

// Route selection is free. Changing Misha's activity uses the usual will cost.
export function leaveNow(s,id){
  if(s.done||s.i!==8||s.city.trip||!s.city.route)return false
  const route=routeFor(s,id,s.day,remainingEvening(s))
  if(!route||route.reason)return false
  const old=s.city.route
  s.city.route=route
  if(intervene(s,'walk'))return true
  s.city.route=old
  return false
}
