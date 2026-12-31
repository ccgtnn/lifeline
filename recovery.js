// Fictional balance values. A morning check uses the saved seed without
// consuming a roll or changing yesterday's actions.
export const newRecovery=()=>({level:0,rest:0,cooldown:0})
export const restShift=(s,i=s.i)=>!s.timeOff?.today&&s.recovery.level>0&&(i===3||i===5)
export function coldRisk(s,night){
  if(s.day<3||s.recovery.level||s.recovery.cooldown)return 0
  return Math.min(35,5+Math.floor(night.debt/20)+4*s.vitals.missed+Math.floor(s.mind.stress/15))
}
export function recoveryForecast(s,night){
  const r=s.recovery
  const risk=coldRisk(s,night)
  const sleep=Number(Math.round(night.night*night.quality/100)>=420)
  const breaks=Math.min(2,Math.floor(r.rest/60))
  const level=r.level?Math.max(0,r.level-1-sleep-breaks):((s.seed>>>5)%100<risk?4:0)
  const cooldown=r.level&&!level?7:Math.max(0,r.cooldown-1)
  return {level,rest:0,cooldown}
}
export function recoveryBias(s,k){
  const level=s.recovery.level
  if(!level)return 0
  if(k==='rest')return 7*level
  if(k==='sport'||k==='work')return -5*level
  if(k==='sleep'||k==='slow')return 3*level
  return 0
}
export function recordRest(s,duration,minutes){
  if(!s.recovery.level)return
  s.recovery.rest+=minutes*(s.parts.rest||0)/duration
}
