import {homeSnapshot} from './home.js'
import {previewNight} from './engine.js'
import {create,intervene,tick,tomorrow} from './engine.js'
import {span} from './schedule.js'

// Scenario inputs are copied. No access to the live state, timers or storage.
export function simulate({seed=2,days=30,plan,times,home,guide=false}={}) {
  if(!Number.isInteger(days) || days<1 || days>365)throw RangeError('1–365 дней')
  const s=create(seed,{plan,times})
  if(home){
    s.home=structuredClone(home)
    s.home.receipts=[]
    s.home.cleanAt=null
    s.place=homeSnapshot(s.home)
  }
  let clean=0,chores=0
  let stress=0,pleasure=0,wishesMet=0,minutes=0,missed=0,debtDays=0,trained=0,interruptions=0,matched=0,spent=0,initiatives=0
  for(let i=0;i<days;i++){
    if(i)tomorrow(s)
    while(!s.done) {
      if(guide)intervene(s,s.intent)
      tick(s,span(s))
    }
    const h=s.history[0]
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
  return {clean:Math.round(clean/days),chores,stress:Math.round(stress/days),pleasure:Math.round(pleasure/days),wishesMet,burnout:s.mind.burnout,sleep:Math.round(minutes/days),missed,debtDays,weight:s.vitals.grams,trained,interruptions,matched,spent,initiatives,net:s.money-15000,body:s.body,skill:s.skill}
}
