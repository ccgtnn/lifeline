import {capital,fxHome} from './housing.js'
import {comfort} from './home.js'

export const lifeTarget={wealth:500000,prestige:4,body:70,mind:70,friends:60,purpose:60,score:85,days:7}
const lifeMeter=n=>Math.max(0,Math.min(100,Math.round(n)))
// Count distinct days, so repeating one activity all evening gives no extra credit.
export function assessLife(s){
  const t=lifeTarget
  const hobbies=['book','sport','study','walk'].filter(k=>s.log.some(r=>r.key===k&&r.sustained))
  const week=[{hobbies,wish:s.mind.satisfied},...s.history.filter(h=>h.day<s.day&&h.day>s.day-7&&h.life).map(h=>h.life)]
  const counts=new Map()
  for(const day of week)for(const k of day.hobbies)counts.set(k,(counts.get(k)||0)+1)
  const [favorite,times]=[...counts].sort((a,b)=>b[1]-a[1])[0]||[null,0]
  const wishes=week.filter(h=>h.wish).length
  const wealth=capital(s),flat=fxHome(s),cozy=comfort(s.home,flat)
  const bond=Math.max(0,...Object.values(s.social.friends).map(f=>f.points))
  const parts={
    body:lifeMeter(s.body-s.vitals.debt/6-10*s.vitals.missed),
    mind:lifeMeter(100-.55*s.mind.stress-.75*s.mind.burnout),
    friends:lifeMeter((bond+100-s.social.lonely)/2),
    purpose:lifeMeter(Math.min(60,times*15)+Math.min(40,wishes*10)),
    home:lifeMeter(flat.prestige*10+cozy*.6),
    money:lifeMeter(100*Math.sqrt(Math.max(0,wealth)/t.wealth))
  }
  const score=lifeMeter(Object.values(parts).reduce((sum,x)=>sum+x,0)/6)
  const checks={body:parts.body>=t.body,mind:parts.mind>=t.mind,friends:parts.friends>=t.friends,
    purpose:parts.purpose>=t.purpose,home:flat.prestige>=t.prestige,money:wealth>=t.wealth,score:score>=t.score}
  const ok=Object.values(checks).every(Boolean)
  const prev=s.history.find(h=>h.day===s.day-1)?.life
  const streak=ok?(prev?.streak||0)+1:0
  return {score,parts,checks,streak,hobbies,wish:s.mind.satisfied,favorite,times,wishes,wealth,cozy,prestige:flat.prestige,
    bond,lonely:s.social.lonely,stress:s.mind.stress,burnout:s.mind.burnout,fitness:s.body,debt:s.vitals.debt,missed:s.vitals.missed}
}

export function recordLife(s){
  const h=s.history[0]
  if(!s.done||h?.day!==s.day||h.life)return
  h.life=assessLife(s)
  if(!s.victoryDay&&h.life.streak>=lifeTarget.days)s.victoryDay=s.day
}
