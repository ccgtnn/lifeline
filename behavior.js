import {hobbyBias} from './hobbies.js'
import {recoveryBias,restShift} from './recovery.js'
import {pendingOccasion} from './occasions.js'
import {gigBias} from './gigs.js'
import {people,waitingFriend} from './social.js'
import {homeBias} from './home.js'
import {motives,strainOf} from './psyche.js'
import {bodyBias,drag} from './physiology.js'
// All randomness lives in the state. The UI and the lab never roll dice.
export function roll(s,n){
  s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0
  return Math.floor(s.seed/4294967296*n)
}
const links={
  scroll:{skip:62,scroll:19,stall:25,order:16},
  skip:{scroll:22,rest:18},
  wake:{cook:25},
  cook:{book:13},
  book:{work:18,sleep:24},
  work:{cook:15,sport:22},
  sport:{cook:30,rest:14},
  rest:{study:17},
  study:{book:25},
  snack:{slow:14},
  nap:{snack:12}
}
export function choose(s,keys) {
  const previous=s.log.at(-1)?.key
  const tired=s.energy<40, low=s.mood<45
  // Rewriting several usually automatic actions in one day increases resistance.
  const hard=s.habits[s.intent]<50
  const resistance=hard ? Math.min(3,s.changes) : 0
  let initiative=null
  if(keys.includes('sport')&&!s.inspired&&!tired && roll(s,100)<31){
    const ideas=['sport','chat','study','tidy'].filter(k=>k!==s.intent)
    initiative=ideas[roll(s,ideas.length)]
  }
  s.ranking=keys.filter(k=>k!=='walk'||(s.city.route&&!s.city.route.reason)).map(key=>{
    const interest=hobbyBias(s,key)
    const habit=s.habits[key]
    const plan=key===s.intent ? 18 : 0
    const chain=links[previous]?.[key]||0
    const desire=key===initiative?68:0
    const strain=plan ? resistance*5 : 0
    let state=recoveryBias(s,key)
    if(tired && ['nap','rest','order','slow','sleep'].includes(key)) state+=22
    if(tired && ['sport','study','work','wake'].includes(key)) state-=18
    if(low && ['scroll','chat','order','stall'].includes(key)) state+=17
    if(s.money<2000 && ['work','snack'].includes(key)) state+=27
    if(key==='order' && s.money<2000) state-=40
    const mind=motives(s.mind,key,s.day)
    const home=homeBias(s.place,key)
    const physical=bodyBias(s.vitals,key)
    // Reuse the evening seed so adding a destination does not reroll other actions.
    const impulse=key==='excursion'||key==='walk'||key==='help'||key==='gig'||(key==='rest'&&restShift(s))?(s.seed>>>8)%31-15:roll(s,31)-15
    let social=key==='chat'&&s.social.lonely>=50?Math.round(s.social.lonely/4):0
    const makeUp=key==='chat'&&s.social.friends[waitingFriend(s)]?.missedDay<s.day?36:0
    const occasion=key==='chat'&&s.i===6&&pendingOccasion(s)?.id===s.social.caller?18:0
    if(key==='excursion'){
      const q=s.trips.active
      if(q.friend)social+=12
      state+=24+(s.mind.stress>=35?12:0)-(tired?35:0)-s.recovery.level*7-(s.money<q.price+3000?25:0)
    }
    if(key==='gig')state+=gigBias(s)
    if(key==='help'){
      social=Math.round(s.social.friends[s.social.request.id].points/2)
      state+=Math.round((s.energy-50)/2-s.mind.stress/5)
    }
    if(key==='walk'){
      if(s.social.invite?.status==='accepted'&&people[s.social.invite.id].place===s.city.route.id)social=48
      if(s.day%7===6||s.day%7===0)state+=22
      state+=(s.city.route.event?12:0)+(tired?-28:0)+(s.mind.stress>=40?12:0)
      if(s.city.visits[s.city.route.id]===undefined)state+=6
      if(s.city.route.fare&&s.money<2000)state-=20
    }
    return {key,interest,habit,plan,chain,desire,strain,state,impulse,
      physical,mind,home,social,makeUp,occasion,score:interest+occasion+makeUp+social+home+mind.total+physical+habit+plan+state+impulse+chain+desire-strain}
  }).sort((a,b)=>b.score-a.score)
  const best=s.ranking[0]
  s.auto=s.current=best.key
  s.initiative=!!best.desire
  if(s.initiative) s.inspired=true
  s.reason=s.initiative?'initiative':best.chain?'chain':null
  s.drift=null
  s.checked=false
  s.focusRoll=roll(s,100)
  s.effortRoll=roll(s,41)-20
}
export function quality(s,k) {
  if(!['work','slow','sport','study','tidy'].includes(k))return 1
  const score=s.energy*.5+s.mood*.2+s.habits[k]*.3+s.effortRoll-4*s.changes-strainOf(s.mind)-drag(s.vitals,k)
  return score<35?.65:score>=68?1.2:1
}
export const effortName = q=>q<1?'Вполсилы':q>1?'С отдачей':'В обычном темпе'
export function loseFocus(s) {
  s.checked=true
  const from=s.current
  const to=({work:'slow',slow:'stall',sport:'scroll',study:'scroll',book:'scroll',tidy:'rest'})[from]
  if(!to)return
  const risk=Math.max(5,Math.min(85,16+strainOf(s.mind)+Math.floor((100-s.habits[from])/5)+(s.energy<40?26:0)+s.changes*5+drag(s.vitals,from)))
  if(s.focusRoll>=risk)return
  s.drift={from,to,risk}
  s.current=to
}
export function pauseReason(s,mode) {
  if(!mode||s.done)return ''
  if(s.drift && s.current===s.drift.to)return 'Миша отвлёкся'
  if(mode==='plan'&&s.current!==s.intent)return 'Отклонение от плана'
  return ''
}
