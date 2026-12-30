// Game balance values only. This module knows nothing about UI, timers or saves.
const limit = (value, max=100) => Math.max(0,Math.min(value,max))
const dishes = {
  1:{cook:['Омлет с тостами',610,64],order:['Сырники и латте',840,58],snack:['Йогурт и банан',310,35]},
  4:{cook:['Гречка с курицей',820,80],order:['Бургер и картошка',1090,71],snack:['Сэндвич и чай',440,42]},
  7:{cook:['Рис с рыбой',770,73],order:['Пицца и лимонад',1060,64],snack:['Творог с фруктами',360,40]}
}
const specials=[
  {1:['Овсянка с орехами','Блины со сметаной','Кефир и яблоко'],4:['Борщ и бутерброды','Шаурма с картошкой','Лаваш с сыром'],7:['Паста с индейкой','Роллы с соусом','Хлебцы и творог']},
  {1:['Сырники с ягодами','Вафли с шоколадом','Орехи и груша'],4:['Плов с салатом','Пельмени со сметаной','Сэндвич с тунцом'],7:['Картофель с курицей','Лапша с говядиной','Овощи и хумус']}
]
export function dish(slot,key,day=1){
  const base=dishes[slot]?.[key]
  if(!base)return
  const idx=(day-1)%3
  if(!idx)return base
  const col=['cook','order','snack'].indexOf(key)
  const offset=idx===1?[35,-60,-40][col]:[-25,45,30][col]
  return [specials[idx-1][slot][col],base[1]+offset,base[2]+Math.round(offset/12)]
}
export function newVitals(){
  return {grams:86000,satiety:42,load:0,debt:0,night:480,quality:100,
    kcal:0,active:0,early:0,screen:0,nap:0,missed:0,lowFood:0}
}
export function condition(v){
  return {hungry:v.satiety<25, sleepy:v.debt>=60, sore:v.load>=55}
}
export function bodyBias(v,k){
  const {hungry,sleepy,sore}=condition(v)
  let score=0
  if(hungry){
    if(k==='skip')score-=65
    if(k==='cook'||k==='order')score+=18
    if(k==='snack')score-=8
  }
  if(sleepy && ['nap','rest','sleep'].includes(k))score+=22
  if(k==='sleep')score+=Math.min(75,Math.floor(v.debt/2.4))
  if(sore && k==='rest')score+=24
  if(sore && k==='sport')score-=24
  return score
}
export function drag(v,k){
  const {hungry,sleepy,sore}=condition(v)
  return (hungry?13:0)+(sleepy?10:0)+(sore && k==='sport'?22:0)
}
// Integrate the actual fractions of an activity, including abandoned workouts.
export function settleStage(v,{index,minutes,shares,effort,day=1}){
  let food=0,fill=0,burn=0,load=0
  const meals=[]
  for(const [key,f] of shares){
    const t=minutes*f
    const item=dish(index,key,day)
    if(item){
      const calories=Math.round(item[1]*f)
      food+=calories
      fill+=item[2]*f
      if(calories)meals.push({title:item[0],kcal:calories})
    }
    if(key==='walk')burn+=1.3*t
    if(key==='sport'){burn+=5*t*effort;load+=.97*t*effort}
    if(key==='tidy'||key==='wake')burn+=1.6*t
    if(key==='rest')load-=t*.3
    if(key==='nap'){
      v.nap+=Math.round(t)
      v.debt=limit(v.debt-Math.round(t*.7),480)
    }
    if(index===10 && key==='sleep')v.early+=Math.round(t)
    if(index===10 && key==='scroll')v.screen+=Math.round(t)
  }
  const missed=!!dishes[index] && !food
  if(missed)v.missed++
  v.kcal+=food
  v.active+=Math.round(burn)
  v.load=limit(Math.round(v.load+load-minutes*.018))
  const satietyBefore=v.satiety
  v.satiety=limit(Math.round(v.satiety+fill-minutes*.19-burn/26))
  if(satietyBefore<25 && !food)v.lowFood+=minutes
  return {meals,missed,food,burn:Math.round(burn),satiety:v.satiety}
}
export function settleWeight(v){
  const spent=Math.round(2190+(v.grams-86000)*.025+v.active)
  const balance=v.kcal-spent
  const start=v.grams
  // Keep the simplified model inside its supported game range.
  v.grams=Math.max(55000,Math.min(145000,start+Math.round(Math.max(-1200,Math.min(1200,balance))/8)))
  return {grams:v.grams,change:v.grams-start,kcal:v.kcal,spent,balance,missed:v.missed,lowFood:v.lowFood}
}
export function nightForecast(v,endTime,wakeTime,energy,bed={}){
  const night=1440-endTime+wakeTime+v.early
  const quality=limit(100-Math.min(15,Math.round(v.screen*.35))-(v.satiety<12?6:0)+(bed.quality||0))
  const effective=Math.round(night*quality/100)
  const debt=limit(Math.round(v.debt*.8)+465-effective,480)
  const load=limit(v.load-Math.round(effective/13)-(bed.recovery||0))
  const morning=limit(Math.round(energy*.36+(bed.energy||0)+Math.min(72,effective*.133)-debt*.055-load*.1))
  return {night,quality,debt,load,morning}
}
export function afterNight(v,forecast){
  const {night,quality,debt,load}=forecast
  return {...newVitals(),grams:v.grams,night,quality,debt,load,
    satiety:limit(v.satiety-Math.round((night-v.early)*.054))}
}
