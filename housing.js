import {bills,reserved} from './economy.js'

// Fictional game prices. Route minutes and fares cover a round trip.
export const homes={
  factory:{district:'Уралмаш',title:'Студия у трамвая',area:24,pos:'left top',prestige:1,
    rent:540,price:125000,upkeep:120,move:2400,cozy:-6,sleep:-6,stress:3,
    note:'Дешевле жить и ближе идти на концерт. По ночам за окном гремят трамваи.',
    routes:{park:[60,'Метро'],books:[56,'Метро'],pond:[40,'Метро'],stage:[10,'Пешком']}},
  yard:{district:'Юго-Запад',title:'Однушка во дворе',area:36,pos:'right top',prestige:2,
    rent:800,price:215000,upkeep:160,move:4000,cozy:0,sleep:0,stress:0,
    note:'Знакомый двор, берёзы у окна. До сквера и книжного можно дойти пешком.',
    routes:{park:[10,'Пешком'],books:[20,'Пешком'],pond:[40,'Трамвай'],stage:[50,'Метро']}},
  loft:{district:'Центр',title:'Лофт у пруда',area:48,pos:'left bottom',prestige:4,
    rent:1380,price:390000,upkeep:230,move:10800,cozy:12,sleep:-3,stress:-2,
    note:'Пруд через дорогу. От высоких окон много света, а по вечерам слышно террасы кафе.',
    routes:{park:[40,'Трамвай'],books:[30,'Трамвай'],pond:[10,'Пешком'],stage:[30,'Метро']}},
  garden:{district:'ВИЗ',title:'Квартира в парке',area:74,pos:'right bottom',prestige:5,
    rent:2150,price:650000,upkeep:310,move:32000,cozy:20,sleep:7,stress:-5,
    note:'Тихий зелёный квартал с видом на воду. До набережной можно прогуляться, а на концерт ехать далеко.',
    routes:{park:[40,'Автобус'],books:[40,'Автобус'],pond:[30,'Пешком'],stage:[70,'Автобус']}}
}
export const newHousing=()=>({id:'yard',owned:false,pending:null,last:null,revision:0})
export const dailyCost=({id,owned})=>owned?homes[id].upkeep:homes[id].rent
export const resale=h=>h.owned?Math.round(homes[h.id].price*.9):0
export const fxHome=s=>homes[s.housing.id]
export const capital=s=>s.money+resale(s.housing)
export function fromHome(id,place,delay=0){
  const [minutes,mode]=homes[id].routes[place]
  const fare=mode==='Пешком'?0:80
  return {mode,fare,road:minutes+(fare?delay:0)}
}
export function futureHome(s,day){
  return day>s.day&&s.housing.pending?s.housing.pending.id:s.housing.id
}
function contract(h,id,owned){
  if(typeof id!=='string'||!Object.hasOwn(homes,id)||typeof owned!=='boolean'||(h.id===id&&h.owned===owned))return null
  const fee=h.id===id?0:homes[id].move
  const price=owned?homes[id].price:0
  const sale=resale(h)
  return {from:h.id,wasOwned:h.owned,id,owned,price,fee,sale,net:sale-price-fee,daily:dailyCost({id,owned})}
}
export function moveQuote(s,id,owned){
  const h=s.housing
  const quote=contract(h,id,owned)
  if(!quote||h.pending)return null
  const reserve=reserved(s)
  const after=s.money-reserve+quote.net
  const nextBills=quote.daily+bills(s.day+1)
  const short=Math.max(0,nextBills-after)
  return {...quote,day:s.day+1,revision:h.revision,reserve,after,nextBills,short}
}
export function bookMove(s,request){
  if(!request)return false
  const q=moveQuote(s,request.id,request.owned)
  if(!q||q.short||Object.keys(q).some(k=>q[k]!==request[k]))return false
  s.housing.pending=q
  s.housing.revision++
  return true
}
export function cancelMove(s){
  if(!s.housing.pending)return false
  s.housing.pending=null
  s.housing.revision++
  return true
}
// The old night's sleep has already been calculated. The opening balance
// precedes these postings. Recheck the whole deal before selling anything.
export function moveMorning(s){
  const h=s.housing,q=h.pending
  if(!q||q.day>s.day)return
  const c=contract(h,q.id,q.owned)
  h.pending=null
  if(!c||q.day!==s.day||Object.keys(c).some(k=>c[k]!==q[k])||
    s.money+c.net<c.daily+bills(s.day)){
    h.last={day:s.day,id:q.id,failed:true}
    return
  }
  s.money+=c.net
  h.id=c.id
  h.owned=c.owned
  s.rent=c.daily
  h.last={...c,day:s.day,after:s.money}
}
export function dailyMargin(s,daily){
  const days=s.history.filter(d=>d.finance).slice(0,7)
  if(!days.length)return null
  const sum=days.reduce((n,{finance:f})=>n+f.pay-f.food-f.fun-f.baskets-f.travel-(f.incident?.paid||0),0)
  return {count:days.length,amount:Math.round(sum/days.length-daily-50)}
}
