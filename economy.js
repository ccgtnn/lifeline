// Pantry units are the whole-ruble retail value of unused ingredients.
// Keeping the face value separate from the purchase price handles partial meals
// and a working multicooker without refunding cash or rounding twice.
export const baskets={
  small:{portions:3,price:360},
  large:{portions:9,price:990}
}
export const weeklyLimits=[0,700,1400,2800]
export const treats=[
  {title:'Новая игра',price:390,mood:8,relief:2,line:'Уже месяц в списке желаемого. А сегодня скидка…'},
  {title:'Аудиокнига',price:190,mood:4,relief:4,line:'Наконец-то вышла озвучка последней главы.'},
  {title:'Стикеры для чата',price:90,mood:3,relief:0,line:'Вот этот сонный кот — вылитый я по утрам.'},
  {title:'Онлайн-концерт',price:450,mood:9,relief:4,line:'Они сегодня играют мой любимый альбом!'},
  {title:'Комикс',price:150,mood:4,relief:2,line:'Неужели детектив всё-таки нашёл свидетеля?'},
  {title:'Запись стендапа',price:290,mood:6,relief:3,line:'Хочу выкинуть из головы рабочие чаты.'},
  {title:'Прокат фильма',price:220,mood:5,relief:3,line:'Лёха так хвалил этот фильм. Глянуть, что ли?'}
]
export const newMarket=()=>({
  stock:0,auto:false,receipts:[],habit:43,limit:1400,nextLimit:1400,spent:0,
  pause:false,decision:null
})
export const bills=day=>day%7===0?350:0
export const reserved=s=>s.done?0:s.rent+bills(s.day)
export const todaysTreat=s=>treats[(s.day-1)%treats.length]
export function basketOffer(s,id){
  if(!Object.hasOwn(baskets,id))return null
  const {price,portions}=baskets[id]
  const m=s.market
  const reason=s.done?'Магазин откроется утром':
    m.stock+portions*140>1680?'В холодильнике мало места':
    s.money-price<reserved(s)?'Не хватит с учётом счетов':''
  return {day:s.day,serial:m.receipts.length,id,price,portions,reason}
}
export function buyBasket(s,request,automatic=false){
  const q=basketOffer(s,request?.id)
  if(!q||q.reason||q.price!==request.price||q.day!==request.day||q.serial!==request.serial)return false
  s.money-=q.price
  s.market.stock+=q.portions*140
  s.market.receipts.push({id:q.id,price:q.price,automatic})
  return true
}
export function openMarket(s){
  const m=s.market
  m.receipts=[]
  m.decision=null
  if(s.day%7===1)m.spent=0
  m.limit=m.nextLimit
  if(m.auto&&m.stock<=140)buyBasket(s,basketOffer(s,'large'),true)
}
export function setLimit(m,n){
  if(!weeklyLimits.includes(n))return false
  m.nextLimit=n
  return true
}
export function groceryCost(s,retail){
  const used=Math.min(s.market.stock,retail)
  return {used,cash:retail-used}
}
function blocked(s){
  const m=s.market,{price}=todaysTreat(s)
  if(m.spent+price>m.limit)return 'Лимит на досуг'
  if(s.money-price<reserved(s))return 'Оставлю деньги на счета'
  return ''
}
// Snapshot the impulse once. Opening the store, pausing, reloading or changing
// activities never consumes the behaviour RNG or changes the price.
export function planTreat(s){
  if(s.i!==6||s.done)return
  const m=s.market
  const pressure=s.mind.stress>=40||s.mood<45
  const advert=s.auto==='scroll'
  const chance=Math.min(95,m.habit+(pressure?17:0)+(advert?12:0))
  const wanted=(s.seed>>>10)%100<chance
  m.decision={wanted,changed:false,reason:pressure?'Хочется снять напряжение':advert?'Реклама в ленте':'Привычка к покупкам'}
}
export function treatChoice(s){
  const d=s.market.decision
  if(!d||s.i!==6||s.done)return null
  const reason=blocked(s)
  return {...d,reason:reason||d.reason,blocked:!!reason,buy:!reason&&d.wanted!==d.changed}
}
export function toggleTreat(s){
  const d=treatChoice(s)
  if(!d||(!d.changed&&(d.blocked||s.will<1)))return false
  s.will+=d.changed?1:-1
  s.market.decision.changed=!d.changed
  return true
}
export function settleTreat(s){
  const d=treatChoice(s)
  if(!d)return null
  const m=s.market,item=todaysTreat(s)
  m.decision=null
  if(d.blocked&&d.changed)s.will++
  if(!d.blocked)m.habit=Math.max(15,Math.min(80,m.habit+(d.buy?3:-3)))
  if(d.buy)m.spent+=item.price
  return {title:item.title,price:d.buy?item.price:0,mood:d.buy?item.mood:0,relief:d.buy?item.relief:0,
    reason:d.blocked?d.reason:d.changed?'Твоё решение':d.reason}
}
// Derive a statement from actual postings. Stock use never counts as a second expense.
export function statement(s){
  const last=s.housing.last
  const deal=last?.day===s.day&&!last.failed?last:null
  const out={owned:s.housing.owned,sale:deal?.sale||0,purchase:deal?.price||0,move:deal?.fee||0,travel:s.city.trip?.fare||0,pay:0,food:0,baskets:0,home:0,fun:0,rent:0,phone:0}
  for(const r of s.log){
    if(r.delta.money>0)out.pay+=r.delta.money
    else if(r.visit)out.travel+=r.visit.fare
    else if(r.treat)out.fun+=r.treat.price
    else out.food-=r.delta.money
  }
  out.baskets=s.market.receipts.reduce((sum,r)=>sum+r.price,0)
  out.home=s.home.receipts.reduce((sum,r)=>sum+r.amount,0)
  if(s.done){
    out.rent=s.rent
    out.phone=s.history[0]?.day===s.day&&!s.history[0].finance?0:bills(s.day)
  }
  out.cost=out.purchase+out.move+out.travel+out.food+out.baskets+out.home+out.fun+out.rent+out.phone
  out.net=out.pay+out.sale-out.cost
  return out
}
