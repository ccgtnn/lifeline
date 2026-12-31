import {isRequest} from './requests.js'
import {dailyCost} from './housing.js'
import {socialMorning,nextCaller} from './social.js'
import {openMarket} from './economy.js'
import {homeSnapshot} from './home.js'
import {previewNight} from './engine.js'
import {create,intervene,tick,tomorrow} from './engine.js'
import {span} from './schedule.js'

// Scenario inputs are copied. No access to the live state, timers or storage.
export function simulate({seed=2,days=30,plan,times,home,career,market,city,social,housing,guide=false}={}) {
  if(!Number.isInteger(days) || days<1 || days>365)throw RangeError('1–365 дней')
  const s=create(seed,{plan,times})
  if(housing){
    s.housing.id=housing.id
    s.housing.owned=housing.owned
    s.rent=dailyCost(s.housing)
  }
  if(social){
    s.social.lonely=social.lonely
    s.social.friends=structuredClone(social.friends)
    for(const f of Object.values(s.social.friends)){f.last=1;delete f.lastRequest}
    socialMorning(s)
    s.social.caller=nextCaller(s)
  }
  if(city){
    s.city.favorite=city.favorite
    s.city.visits=structuredClone(city.visits)
  }
  if(market){
    s.market=structuredClone(market)
    s.market.pause=false
    openMarket(s)
  }
  if(career){
    s.career=structuredClone(career)
    s.course=s.career.target
    s.skill=Object.values(s.career.progress).reduce((n,p)=>n+p.points,0)
    s.opening.skill=s.skill
  }
  if(home){
    s.home=structuredClone(home)
    s.home.receipts=[]
    s.home.cleanAt=null
    s.place=homeSnapshot(s.home)
  }
  let requests=0,helped=0,happiness=0,meetings=0,calls=0,loneliness=0,visits=0,travel=0,pay=0,promotions=0,food=0,fun=0,expenses=0
  let clean=0,chores=0
  let stress=0,pleasure=0,wishesMet=0,minutes=0,missed=0,debtDays=0,trained=0,interruptions=0,matched=0,spent=0,initiatives=0
  for(let i=0;i<days;i++){
    if(i)tomorrow(s)
    while(!s.done) {
      if(guide)intervene(s,s.intent)
      tick(s,span(s))
    }
    const h=s.history[0]
    happiness+=h.life.score
    const request=h.social.notes.find(isRequest)
    if(request)requests++
    if(request?.kind==='help')helped++
    meetings+=h.social.notes.filter(n=>n.kind==='new'||n.kind==='meet').length
    calls+=h.social.notes.filter(n=>n.kind==='call').length
    loneliness+=h.social.lonely
    visits+=Number(!!h.visit?.success)
    travel+=h.finance.travel
    pay+=h.workday.pay
    food+=h.finance.food+h.finance.baskets
    fun+=h.finance.fun
    expenses+=h.finance.cost
    if(i>0&&s.career.last?.day===s.day&&s.career.last.change==='raise')promotions++
    clean+=h.home.clean
    chores+=s.log.filter(r=>r.key==='tidy'&&r.sustained).length
    stress+=h.mind.stress
    pleasure+=h.mind.pleasure
    wishesMet+=Number(h.mind.satisfied)
    const next=previewNight(s)
    minutes+=next.night
    missed+=h.nutrition.missed
    if(next.debt>=60)debtDays++
    matched+=h.count
    trained+=Number(h.trained)
    interruptions+=s.log.filter(r=>r.drift).length
    initiatives+=s.log.filter(r=>r.reason==='initiative').length
    spent+=s.opening.will-s.will
  }
  return {requests,helped,happiness:Math.round(happiness/days),housingCost:s.rent*days,meetings,calls,lonely:Math.round(loneliness/days),visits,travel,food,fun,expenses,pay,promotions,job:s.career.job,rank:s.career.rank,clean:Math.round(clean/days),chores,stress:Math.round(stress/days),pleasure:Math.round(pleasure/days),wishesMet,burnout:s.mind.burnout,sleep:Math.round(minutes/days),missed,debtDays,weight:s.vitals.grams,trained,interruptions,matched,spent,initiatives,net:s.money-15000,body:s.body,skill:s.skill}
}
