// Times are minutes after midnight. A boundary belongs to both adjacent activities.
export const baseline = [420,450,510,540,780,840,1080,1140,1200,1290,1350,1380]
export const duration = 15000
export const stamp = n => [Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':')
export const lengthAt = (times,i) => times[i+1]-times[i]
export const minutesIn = s => lengthAt(s.times,s.i)
export const span = s => Math.round(duration*(.7+.3*minutesIn(s)/lengthAt(baseline,s.i)))
export const end = s => stamp(s.times[s.i+1])
export const nowAt = s => stamp(s.times[s.i]+Math.floor(minutesIn(s)*s.elapsed/span(s)))
export const clockLimits = (times,i) => [
  Math.max(baseline[i]-90, i ? times[i-1]+15 : 330),
  Math.min(baseline[i]+90, i===11 ? 1425 : times[i+1]-15)
]
export function moveBoundary(s,i,value) {
  if(!Number.isInteger(i)||i<0||i>=baseline.length||!Number.isInteger(value)||value%15) return false
  const [min,max]=clockLimits(s.nextTimes,i)
  if(value<min||value>max) return false
  s.nextTimes[i]=value
  return true
}
