import {companionBlock,sharedMemory} from './companions.js'
import {cityDay,routeFor} from './city.js'
import {reserved} from './economy.js'
import {upcomingDays,freeBlock} from './time-off.js'
import {people} from './social.js'

export const destinations={
  lake:{name:'Тихое озеро',pos:'left top',road:70,price:420,energy:8,mood:13,calm:16,
    stories:['У мостков плавал старый поплавок. Пока смотрел, как он качается, совсем забыл про телефон.','Лодочник дал мне вёсла. На середине озера было так тихо, что слышно, как стучат уключины.']},
  rocks:{name:'Каменные ворота',pos:'right top',road:120,price:680,energy:20,mood:23,calm:9,
    stories:['С вершины электричка казалась тонкой серебряной ниткой. Внизу как раз прошёл товарный состав.','Поднялся другой тропой. Между камнями нашёл куст черники и целую горсть спелых ягод.']},
  mill:{name:'Старая мельница',pos:'left bottom',road:90,price:530,energy:12,mood:17,calm:12,
    stories:['Смотритель отпустил тормоз. Сначала заскрипело дерево, а потом весь пол под ногами ожил.','Узнал меня мельник. Дал унести с собой ещё тёплую горбушку из местной пекарни.']},
  glass:{name:'Оранжерея',pos:'right bottom',road:50,price:790,energy:5,mood:15,calm:19,
    stories:['За дверью пахло влажной землёй и лимонной кожурой. Почти час искал, откуда этот запах.','На том самом лимонном дереве появился крошечный зелёный плод. Садовница тоже его заметила.']}
}
export const newTrips=()=>({booking:null,active:null,visits:{},pause:false})
export function travelDays(s){
  const days=upcomingDays(s).filter(d=>d.off)
  if(s.timeOff.today&&!s.done&&s.i<5)days.unshift({day:s.day,off:s.timeOff.today})
  return days
}
export function excursionQuote(s,id,day){
  if(!Object.hasOwn(destinations,id))return null
  const p=destinations[id],weather=cityDay(day)
  const times=day===s.day?s.times:s.nextTimes
  const road=p.road+weather.delay*2
  const stay=times[6]-times[5]-road
  const wet=weather.delay&&id!=='glass'
  return {day,id,price:p.price,road,stay,weather:weather.weather,
    energy:p.energy+(wet?3:0),mood:p.mood-(wet?4:0),calm:p.calm,
    reason:stay<60?'Нужно хотя бы '+(road+60)+' мин после обеда':''}
}
export function scheduleExcursion(s,id,day){
  if(!id||!travelDays(s).some(d=>d.day===day))return false
  const q=excursionQuote(s,id,day)
  if(!q||q.reason)return false
  s.trips.booking={id,day}
  return true
}
export function syncExcursion(s){
  const b=s.trips.booking
  if(b&&!travelDays(s).some(d=>d.day===b.day))s.trips.booking=null
}
function tripProblem(s,q){
  if(q.reason)return q.reason
  const inv=s.social.invite
  const fare=inv?.status==='accepted'?routeFor(s,people[inv.id].place,s.day,s.times[9]-s.times[8]).fare:0
  return s.money-q.price<reserved(s)+fare?'Не хватит после счетов и проезда':''
}
export function prepareExcursion(s){
  const t=s.trips,b=t.booking
  if(s.i!==5||b?.day!==s.day)return
  t.booking=null
  if(!freeBlock(s))return
  const q=excursionQuote(s,b.id,s.day)
  t.active={...q,reason:tripProblem(s,q),paid:0}
  if(b.friend){
    const block=companionBlock(s,b.friend,s.day)
    if(block)t.active.soloReason=people[b.friend].name+' · '+block
    else t.active.friend=b.friend
  }
  if(!t.active.reason)s.intent='excursion'
}
export function startExcursion(s){
  const q=s.trips.active
  if(!q||s.elapsed||q.paid)return
  q.reason=tripProblem(s,q)
  if(s.current!=='excursion'||q.reason){
    q.reason||='Миша остался дома'
    if(s.current==='excursion'){
      // Keep the original rolls. Falling back is not a player intervention.
      s.ranking=s.ranking.filter(r=>r.key!=='excursion')
      s.auto=s.current=s.ranking[0].key
      s.reason=s.ranking[0].chain?'chain':null
      s.will+=s.pending
      s.pending=0
    }
    return
  }
  q.paid=q.price
  s.money-=q.price
}
export function finishExcursion(s){
  const t=s.trips,q=t.active
  if(!q)return null
  t.active=null
  if(q.paid){
    const count=t.visits[q.id]||0
    if(q.friend)Object.assign(q,sharedMemory(s,q))
    else{
      const together=Object.values(s.social.friends).reduce((sum,f)=>sum+(f.outings?.[q.id]||0),0)
      const stories=destinations[q.id].stories
      q.story=stories[(count-together)%stories.length]
    }
    t.visits[q.id]=count+1
  }
  return q
}
