// One game day is made of fixed time windows. Decisions can change mid-window.
export const activities = {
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
  sleep: ['Лечь пораньше', 'Закрою шторы. Завтра скажу себе спасибо.', 15, 3, 0, 0, 36]
}
const meal = ['cook','snack','order']
const shift = ['work','slow','stall']
const free = ['sport','rest','study','chat','scroll','book']
export const slots = [
  ['07:00','Подъём',['wake','nap','scroll']],
  ['07:30','Завтрак',meal],
  ['08:30','До работы',free],
  ['09:00','Первый заказ',shift],
  ['13:00','Обед',meal],
  ['14:00','Второй заказ',shift],
  ['18:00','После работы',free],
  ['19:00','Ужин',meal],
  ['20:00','Свободный вечер',free],
  ['21:30','Время для себя',free],
  ['22:30','Перед сном',['sleep','book','scroll']]
]
export const duration = 15000
export const clamp = x => Math.min(100,Math.max(0,x))
export const cap = s => Math.min(30, 12+Math.floor(s.practice/2))
export const end = i => slots[i+1]?.[0] || '23:00'
export function create(seed=2) {
  const s = {
    seed, day:1, i:0, elapsed:0, energy:66, mood:62, money:15000,
    will:12, practice:0, skill:0, body:55, rent:800,
    habits:Object.fromEntries(Object.entries(activities).map(([k,a])=>[k,a[6]])),
    plan:['wake','cook','book','work','cook','work','sport','cook','study','chat','sleep'],
    log:[], history:[], streak:0
  }
  startDay(s)
  return s
}
function startDay(s) {
  s.opening = {money:s.money, body:s.body, mood:s.mood, skill:s.skill, will:s.will}
  s.log=[]
  begin(s)
}
function begin(s) {
  s.elapsed=0
  s.parts={}
  s.pending=0
  s.intent=s.plan[s.i]
  s.ranking=slots[s.i][2].map(key=>{
    const habit=s.habits[key]
    const plan=key===s.intent ? 18 : 0
    const tired=s.energy<40
    const low=s.mood<45
    let state=0
    if(tired && ['nap','rest','order','slow','sleep'].includes(key)) state+=22
    if(tired && ['sport','study','work','wake'].includes(key)) state-=18
    if(low && ['scroll','chat','order','stall'].includes(key)) state+=17
    if(s.money<2000 && ['work','snack'].includes(key)) state+=27
    if(key==='order' && s.money<2000) state-=40
    // A saved seed keeps choices stable across pauses and reloads.
    s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0
    const impulse=Math.floor(s.seed/4294967296*31)-15
    return {key,habit,plan,state,impulse,score:habit+plan+state+impulse}
  }).sort((a,b)=>b.score-a.score)
  s.auto=s.current=s.ranking[0].key
}
export function cost(s,key) {
  if(key===s.current || key===s.auto) return 0
  const alt=s.ranking.find(r=>r.key===key)
  if(!alt) return Infinity
  return Math.max(1,Math.ceil((s.ranking[0].score-alt.score)/10))
}
export function intervene(s,key) {
  if(s.done || !slots[s.i][2].includes(key)) return false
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
export function effects(s,key,fraction=1) {
  const [,,energy,mood,cash]=activities[key]
  return {energy:Math.round(energy*fraction),mood:Math.round(mood*fraction),
    money:Math.round((cash+(key==='work'?Math.min(500,s.skill*25):0))*fraction)}
}
export function tick(s,ms) {
  if(s.done || !Number.isFinite(ms) || ms<=0) return
  s.pending=0
  while(ms>0 && !s.done) {
    const part=Math.min(duration-s.elapsed,ms)
    s.parts[s.current]=(s.parts[s.current]||0)+part
    s.elapsed+=part
    ms-=part
    if(s.elapsed>=duration) finish(s)
  }
}
function finish(s) {
  const chunks=Object.entries(s.parts).sort((a,b)=>b[1]-a[1])
  const key=chunks[0][0]
  const delta={money:0,mood:0,energy:0}
  for(const [k,ms] of chunks) {
    const d=effects(s,k,ms/duration)
    for(const prop in delta) delta[prop]+=d[prop]
  }
  s.money+=delta.money
  s.mood=clamp(s.mood+delta.mood)
  s.energy=clamp(s.energy+delta.energy)
  // Only a sustained action trains a habit.
  if(chunks[0][1]>=duration/2) {
    s.habits[key]=Math.min(95,s.habits[key]+4)
    if(key!==s.auto) s.habits[s.auto]=Math.max(5,s.habits[s.auto]-3)
    if(key==='study') s.skill++
    if(key==='sport') s.body=clamp(s.body+3)
  }
  s.log.push({key,auto:s.auto,intent:s.intent,chunks,delta})
  if(s.i<slots.length-1) {
    s.i++
    begin(s)
    return
  }
  s.done=true
  s.money-=s.rent
  s.body=clamp(s.body-1-(s.energy<20?2:0))
  const trained=s.log.some(row=>row.key==='sport' && row.chunks[0][1]>=duration/2)
  const changed=s.log.some(row=>row.key!==row.auto && row.key===row.intent && row.chunks[0][1]>=duration/2)
  if(changed) s.practice++
  s.streak=trained?s.streak+1:0
  if(!s.goalDay && s.streak>=3 && s.money>=20000) s.goalDay=s.day
  s.history.unshift({day:s.day,net:s.money-s.opening.money,trained,changed,
    count:s.log.filter(r=>r.key===r.intent).length})
  s.history.length=Math.min(14,s.history.length)
}
export function tomorrow(s) {
  if(!s.done) return
  s.day++
  s.i=0
  s.done=false
  s.energy=clamp(s.energy+(s.log.at(-1).key==='scroll'?24:43))
  s.mood=clamp(Math.round(s.mood*.85+9))
  s.will=Math.max(6,cap(s)-(s.energy<45?3:0)-(s.mood<35?2:0))
  startDay(s)
}
