// Apartment rules. All currency amounts are whole game rubles.
export const zones = {
  bed:['Спальня','Кровать и тумбочка'],
  desk:['Рабочее место','Стол, стул и компьютер'],
  kitchen:['Кухня','Плита и холодильник'],
  lounge:['Гостиная','Диван и журнальный столик']
}
export const goods={
  curtains:{room:'bed',title:'Плотные шторы',price:1800,info:'Качество ночного сна +6 п. п., до 100%.'},
  mattress:{room:'bed',title:'Новый матрас',price:8800,info:'Утром +7 энергии и на 10 меньше нагрузки на мышцы.'},
  chair:{room:'desk',title:'Рабочее кресло',price:4900,info:'Экономит 4 энергии за 4 часа работы в фокусе или с перерывами.'},
  monitor:{room:'desk',title:'Второй монитор',price:9600,info:'Оплата работы в фокусе +15%. Износ за 4 часа — 2%.'},
  cooker:{room:'kitchen',title:'Мультиварка',price:3400,info:'Домашняя порция дешевле на 30 ₽. Миша охотнее готовит. Износ за готовку — 1%.'},
  washer:{room:'kitchen',title:'Посудомойка',price:12900,info:'Готовка не снижает чистоту. Экономит 3 энергии за готовку. Износ за цикл — 1%.'},
  lamp:{room:'lounge',title:'Кресло с торшером',price:3200,corner:true,info:'Чтение даёт ещё 4 настроения. Миша чаще берёт книгу.'},
  bench:{room:'lounge',title:'Спортивная скамья',price:5700,corner:true,info:'Тренировка даёт ещё 1 к форме. Мише проще начать заниматься.'},
  vacuum:{room:'lounge',title:'Робот-пылесос',price:10900,info:'Автоматически добавляет 10 к чистоте в конце дня. Износ за день — 2%.'}
}
export function newHome(){
  return {clean:82,owned:{},corner:null,receipts:[],cleanAt:null}
}
export function activeItems(h){
  return Object.keys(goods).filter(id=>h.owned[id]>0 && (!goods[id].corner || h.corner===id))
}
export function homeSnapshot(h){
  return {clean:h.clean,items:activeItems(h)}
}
export function comfort(h,flat){
  return Math.min(100,Math.round(h.clean*.45+10+5*activeItems(h).length+(flat?.cozy||0)))
}
export function offer(s,id){
  if(!Object.hasOwn(goods,id))return null
  const item=goods[id],state=s.home.owned[id]
  let action='buy',amount=item.price
  if(state!==undefined){
    if(item.corner && s.home.corner!==id){action='place';amount=0}
    else if(state<=50){action='repair';amount=Math.round(item.price*(100-state)*.002)}
    else return null
  }
  return {id,action,amount,allowed:!s.done && (!amount || amount<=s.money)}
}
// An expired confirmation must never turn into a different transaction.
export function transact(s,request){
  const q=offer(s,request?.id)
  if(!q?.allowed || q.action!==request.action || q.amount!==request.amount)return false
  s.money-=q.amount
  if(q.action!=='place')s.home.owned[q.id]=100
  if(goods[q.id].corner)s.home.corner=q.id
  if(q.amount)s.home.receipts.push({day:s.day,index:s.i,id:q.id,action:q.action,amount:q.amount})
  return true
}
export function homeBias(place,k){
  const has=id=>place.items.includes(id)
  if(k==='tidy')return place.clean<=20?82:place.clean<45?40:place.clean>=95?-22:0
  if(k==='cook'&&has('cooker'))return 13
  if(k==='sport'&&has('bench'))return 16
  if(k==='book'&&has('lamp'))return 16
  return 0
}
export function furnishing(place,k){
  const has=id=>place.items.includes(id)
  return {
    energy:(has('chair')&&['work','slow'].includes(k)?4:0)+(has('washer')&&k==='cook'?3:0),
    price:has('cooker')&&k==='cook'?30:0,
    pay:has('monitor')&&k==='work'?1.15:1,
    mood:has('lamp')&&k==='book'?4:0,
    form:has('bench')&&k==='sport'?1:0
  }
}
function wear(h,id,amount){
  h.owned[id]=Math.max(0,Math.round((h.owned[id]-amount)*100)/100)
}
export function useHome(h,place,{chunks,duration,minutes,effort}){
  const before=h.clean
  const has=id=>place.items.includes(id)
  let change=0
  for(const [k,ms] of chunks){
    const f=ms/duration
    if(k==='tidy')change+=Math.min(60,minutes*.75)*effort*f
    if(k==='sport')change-=2*f
    if(k==='cook'){
      if(has('washer'))wear(h,'washer',f)
      else change-=2*f
      if(has('cooker'))wear(h,'cooker',f)
    }
    if(k==='work' && has('monitor'))wear(h,'monitor',minutes*f/120)
  }
  h.clean=Math.max(0,Math.min(100,Math.round(before+change)))
  return h.clean-before
}
export function closeHome(h,flat){
  const robot=h.owned.vacuum>0
  h.clean=Math.max(0,Math.min(100,h.clean-5+(robot?10:0)))
  if(robot)wear(h,'vacuum',2)
  const cozy=comfort(h,flat)
  const stress=(h.clean<25?7:cozy>=60?-4:0)+(flat?.stress||0)
  const mood=h.clean<25?-4:cozy>=60?3:0
  return {clean:h.clean,comfort:cozy,stress,mood,robot,
    spent:h.receipts.reduce((n,r)=>n+r.amount,0),receipts:[...h.receipts]}
}
export function bedding(h,flat){
  return {quality:(h.owned.curtains?6:0)+(flat?.sleep||0),energy:h.owned.mattress?7:0,recovery:h.owned.mattress?10:0}
}
