// Fictional game model. No clock, random calls, UI or storage in this module.
const meter = n => Math.max(0,Math.min(100,Math.round(n)))
const demanding = ['gig','work','study','sport','tidy']
const breaks = ['excursion','walk','rest','chat','book','sport']
const variety = [...breaks,'scroll','study','tidy']
const pressure = {gig:9,work:13,slow:6,stall:9,study:4,tidy:-3,chat:-13,rest:-12,
  book:-8,sport:-7,scroll:-4,skip:4,sleep:-5,order:-2,cook:-1}
const wishes = ['chat','book','sport','tidy','study','rest']

export function newMind(){
  return {stress:24,motivation:54,boredom:16,burnout:6,pleasure:0,
    memory:[],recent:{},wish:'chat',satisfied:false,effort:0,recovery:0}
}
export function wakeMind(p,day,debt){
  p.memory=p.memory.filter(m=>day-m.day<6)
  p.stress=meter(p.stress*.56+7+Math.min(17,debt/10))
  p.boredom=meter(p.boredom*.57)
  p.motivation=meter(52+(p.motivation-52)*.52-p.burnout*.065+Math.min(4,(p.pleasure-20)/5))
  for(const k of Object.keys(p.recent)) p.recent[k]*=.29
  const yesterday=p.wish
  const offset=(day-1)%wishes.length
  const options=wishes.slice(offset).concat(wishes.slice(0,offset))
  function priority(k){
    let n=-8*(p.recent[k]||0)-(yesterday===k?12:0)+remember(p,k,day)*.5
    if(k==='rest' && (p.stress>=50 || p.burnout>=45 || debt>=100)) n+=35
    if(k==='chat' && p.boredom>=50)n+=16
    if(k==='study' && p.motivation>=70)n+=10
    return n
  }
  p.wish=options.sort((a,b)=>priority(b)-priority(a))[0]
  p.satisfied=false
  p.effort=p.recovery=p.pleasure=0
}
export function remember(p,key,day){
  const m=p.memory.find(m=>m.key===key)
  return m?Math.round(m.value*Math.max(0,6-(day-m.day))/6):0
}
export function motives(p,key,day){
  const memory=remember(p,key,day)
  const wish=key===p.wish && !p.satisfied?19:0
  const repeat=p.recent[key]||0
  let feeling=0
  if(demanding.includes(key)){
    feeling+=Math.round((p.motivation-54)*.23-p.burnout*.26)
    if(p.stress>=60)feeling-=12
  }
  if(p.stress>=55 && ['rest','book','chat','slow'].includes(key))feeling+=13
  if(p.burnout>=40 && ['rest','sleep','slow'].includes(key))feeling+=12
  if(variety.includes(key)){
    if(repeat>=.65) feeling-=Math.min(36,Math.round(repeat*9+p.boredom*.25))
    else if(p.boredom>=35) feeling+=14
  }
  return {memory,wish,feeling,total:memory+wish+feeling}
}
export function strainOf(p){
  return Math.round(Math.max(0,p.stress-48)*.25+p.burnout*.16+(52-p.motivation)*.18)
}
export function dailyPenalty(p){
  return (p.stress>=70?1:0)+(p.burnout>=45?1:0)+(p.burnout>=75?1:0)
}
// Positive mood rewards fade under repetition. This preview is also used by the engine.
export function enjoyment(p,key,mood){
  if(mood<=0 || !variety.includes(key))return mood
  const repetitions=p.recent[key]||0
  const penalty=Math.min(mood+3,Math.floor(repetitions*2.5))
  return Math.round(mood*.75)-penalty
}
export function settleMind(p,{day,index,minutes,chunks,duration,changed,q,drift,lowEnergy,jobStress=0}){
  const [key,time]=chunks[0]
  const sustained=time>=duration/2
  const fulfilled=sustained && !p.satisfied && key===p.wish
  const wasStressed=p.stress
  let tension=0,interest=0,drive=0,delight=0
  for(const [k,t] of chunks){
    const share=t/duration
    const factor=['work','slow','stall'].includes(k)?minutes/240:Math.min(1.5,minutes/60)
    const units=share*factor
    const repeated=p.recent[k]||0
    const leisure=variety.includes(k)
    const relief=(pressure[k]||0)<0
    tension+=units*(pressure[k]||0)*(relief?1/(1+repeated*.8):1)
    if(demanding.includes(k)||k==='slow'){
      p.effort+=minutes*share*(k==='slow'?.55:k==='sport'?.4:1)
      drive+=units*(lowEnergy?-3:1)
    }
    if(breaks.includes(k))p.recovery+=Math.min(90,minutes)*share/(1+repeated)
    if(leisure){
      interest+=units*(repeated>=.65?11:-7)
      delight+=share*(k==='scroll'?6:9)/(1+repeated*1.5)
      p.recent[k]=Math.min(5,repeated+share)
    }else if(['work','slow','stall'].includes(k))interest+=5*units
  }
  if(changed)tension+=3
  if(drift && key===drift.to){drive-=4;tension+=3}
  if(fulfilled){p.satisfied=true;drive+=5;delight+=8;tension-=5}
  if(sustained && demanding.includes(key))drive+=q<1?-4:q>1?2:0
  p.stress=meter(p.stress+tension+jobStress)
  p.motivation=meter(p.motivation+drive-(p.stress>=65?2:0)-(p.boredom>=55?1:0))
  p.boredom=meter(p.boredom+interest)
  p.pleasure=meter(p.pleasure+delight)
  let event=null
  if(sustained){
    const repeated=(p.recent[key]||0)>=1.9
    const cause=fulfilled?'wish':drift && key===drift.to?'drift':
      repeated?'repeat':demanding.includes(key)&&q<1?'hard':
      demanding.includes(key)&&q>1?'success':breaks.includes(key)&&wasStressed>=40?'relief':null
    if(cause){
      const value={wish:11,drift:-5,repeat:-7,hard:-8,success:8,relief:7}[cause]
      event={key,day,index,cause,value}
      p.memory=[event,...p.memory.filter(m=>m.key!==key)].slice(0,6)
    }
  }
  return {fulfilled,stress:p.stress-wasStressed,pleasure:Math.round(delight),event,
    mood:(fulfilled?4:0)-(p.stress>=70?2:0)-(p.boredom>=60?1:0)}
}
export function closeMind(p,debt,insolvent){
  if(insolvent)p.stress=meter(p.stress+10)
  const before=p.burnout
  const pressureDays=Math.max(0,p.effort-330)/38+Math.max(0,p.stress-45)/7+Math.min(4,debt/60)
  p.burnout=meter(before+pressureDays-Math.min(9,p.recovery/15)-1)
  return {wish:p.wish,satisfied:p.satisfied,stress:p.stress,pleasure:p.pleasure,
    boredom:p.boredom,motivation:p.motivation,burnout:p.burnout,change:p.burnout-before}
}
