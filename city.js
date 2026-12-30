import {fromHome,futureHome,homes} from './housing.js'
import {reserved} from './economy.js'
import {span,minutesIn} from './schedule.js'

// Fictional evening routes. Travel times and fares include the way home.
export const places={
  park:{title:'Берёзовый сквер',district:'Юго-Запад',mode:'Пешком',road:10,fare:0,mood:7,energy:6,calm:10,pos:'left top',line:'Опять тот полосатый кот на скамейке. Похоже, это его место.'},
  pond:{title:'Набережная',district:'Центр',mode:'Трамвай',road:40,fare:80,mood:12,energy:9,calm:12,pos:'right top',line:'Когда зажигаются фонари, у города появляется второе небо в воде.'},
  books:{title:'Книжный «Лист»',district:'Юго-Запад',mode:'Пешком',road:20,fare:0,mood:6,energy:3,calm:15,pos:'left bottom',line:'Тут разрешают читать прямо в кресле у окна. Пожалуй, задержусь.'},
  stage:{title:'Двор «Цех»',district:'Уралмаш',mode:'Метро',road:50,fare:80,mood:17,energy:12,calm:4,pos:'right bottom',line:'Ещё из перехода слышно, как на сцене настраивают гитару.'}
}
const events=[
  ['pond','Парад огней','Студенты спустили на воду десятки лодочек с фонарями. Одну пришлось спасать веслом.'],
  ['books','Обмен книгами','В старом детективе нашлась засушенная ромашка. Интересно, кто её там оставил?'],
  ['stage','Открытый микрофон','Парень из соседнего подъезда вышел с гитарой. Вот у кого по вечерам репетиции!'],
  ['park','Шахматы во дворе','Сосед поставил мне мат за шесть ходов. Договорились о реванше.'],
  ['pond','Пленэр у воды','Художница показала, как смешать тот самый цвет неба перед закатом.'],
  ['stage','Джаз под гирляндами','Барабанщик дал ритм, а весь двор подхватил его хлопками.'],
  ['books','Ночь коротких рассказов','Автор читал финал, когда в зале погас свет. Дочитал при фонариках.'],
  ['park','Танцы у фонтана','Думал просто постоять у края, а в итоге выучил пару движений.']
]
export function cityDay(day){
  const [id,title,story]=events[(day-1)%events.length]
  const weather=['Тепло','Дождь','Ясно','Облачно','Ветрено','Тепло','Дождь'][(day-1)%7]
  return {id,title,story,weather,delay:weather==='Дождь'?10:0}
}
export const newCity=()=>({favorite:'park',once:null,pause:false,trip:null,route:null,visits:{},last:null})
export function routeFor(s,id,day=s.day,minutes=minutesIn(s)){
  if(!Object.hasOwn(places,id))return null
  const p=places[id],e=cityDay(day),event=id===e.id
  const {road,mode,fare}=fromHome(futureHome(s,day),id,e.delay)
  const stay=minutes-road
  const wet=e.delay&&id!=='books'?4:0
  const reason=stay<15?'Нужно от '+(road+15)+' мин':fare&&s.money-fare<reserved(s)?'Не хватает на проезд после счетов':''
  return {id,road,stay,reason,mode,fare,event:event?e.title:'',story:event?e.story:p.line,
    mood:p.mood+(event?6:0)-wet,energy:-p.energy,calm:p.calm}
}
export function eveningStart(s){
  s.city.route=null
  if(s.i!==8)return
  const id=s.city.once|| (s.intent==='walk'?s.city.favorite:cityDay(s.day).id)
  if(s.city.once)s.intent='walk'
  s.city.once=null
  s.city.route=routeFor(s,id)
  if(s.city.route.reason){
    const nearby=Object.keys(homes[s.housing.id].routes).find(k=>!fromHome(s.housing.id,k).fare)
    s.city.route=routeFor(s,nearby)
  }
}
export function planVisit(s,id){
  if(s.done||s.i>=8||s.social.invite?.status==='accepted'||!Object.hasOwn(places,id))return false
  if(s.city.once===id){s.city.once=null;return true}
  if(routeFor(s,id,s.day,s.times[9]-s.times[8]).reason)return false
  s.city.once=id
  return true
}
export function remainingEvening(s){
  return Math.floor((span(s)-s.elapsed)*minutesIn(s)/span(s))
}
export function canLeave(s){
  if(s.done||s.i!==8||!s.city.route)return false
  if(s.city.trip)return !s.city.trip.ended
  return !routeFor(s,s.city.route.id,s.day,remainingEvening(s)).reason
}
export function depart(s){
  if(s.i!==8)return
  if(s.current!=='walk'){
    if(s.city.trip)s.city.trip.ended=true
    return
  }
  if(s.city.trip)return
  const r=routeFor(s,s.city.route.id,s.day,remainingEvening(s))
  if(r.reason){s.current='rest';return}
  s.city.trip={...r,start:s.elapsed,ended:false}
  s.money-=r.fare
}
export function outing(r,minutes){
  const stay=Math.max(0,minutes-r.road)
  const success=stay>=15
  const scale=Math.min(1,stay/35)
  const bonus=!success&&r.event?6:0
  return {...r,stay,success,mood:Math.round((r.mood-bonus)*scale),
    energy:Math.round(r.energy*Math.min(1,minutes/45)),calm:Math.round(r.calm*scale)}
}
export function finishVisit(s,duration){
  const t=s.city.trip
  if(!t)return null
  const result=outing(t,Math.round(minutesIn(s)*s.parts.walk/duration))
  if(result.success){
    s.city.visits[t.id]=(s.city.visits[t.id]||0)+1
    s.city.last={day:s.day,id:t.id,story:t.story}
  }
  s.city.trip=null
  return result
}
