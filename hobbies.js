// Permanent progress is separate from the rolling seven-day happiness score.
export const interests={
  book:{name:'Чтение',pos:'left top',tip:'Почитай в свободное время или перед сном.',awards:[
    ['Первая закладка','Отложил телефон, открыл книгу. Когда потянулся за чаем, он уже остыл.'],
    ['Заметки на полях','Нашёл на полях свой старый вопрос. На этот раз ответил карандашом прямо под ним.'],
    ['Своя полка','Расставил книги в том порядке, в каком их читал. Вышло что-то вроде дневника.']]},
  sport:{name:'Тренировки',pos:'right top',tip:'Выдели время на тренировку до работы или вечером.',awards:[
    ['Первый подход','Думал, гантели так и останутся у дивана. Переложил их на коврик, чтобы завтра сразу начать.'],
    ['Свой ритм','Сегодня впервые не считал минуты до конца тренировки. Считал только повторы.'],
    ['Личный рекорд','Нашёл первую запись в блокноте. То, что тогда было целой тренировкой, теперь делаю за разминку.']]},
  study:{name:'Учёба',pos:'left bottom',tip:'Проходи уроки любого курса. При смене профессии опыт сохраняется.',awards:[
    ['Чистый лист','Завёл тетрадь для вопросов. Первый записал уже через пять минут.'],
    ['Без подсказки','Закрыл конспект и решил задачу заново. В этот раз даже короче получилось.'],
    ['Своими словами','Записал короткое объяснение для новичка. Переслушал и понял, как сильно мне самому его не хватало в начале.']]},
  walk:{name:'Прогулки',pos:'right bottom',tip:'Выйди вечером в город или съезди за город в свободный день.',awards:[
    ['Вне дома','Обычно на ходу смотрю в телефон. Сегодня поднял голову и заметил на крыше флюгер в виде рыбы.'],
    ['Любимая тропа','Узнал поворот по запаху тополей ещё до того, как увидел знакомую скамейку.'],
    ['Свой путеводитель','Отметил на карте, где лучше встречать закат, а где тихо даже в выходной. На обороте уже кончается место.']]}
}
export const hobbySteps=[{minutes:30,days:1},{minutes:240,days:5},{minutes:900,days:12}]
export function newHobbies(){
  const skills=Object.fromEntries(Object.keys(interests).map(id=>[id,{minutes:0,days:0,last:0,earned:[]}]))
  return {skills,focus:null,next:null}
}
export function pickHobby(s,id){
  if(id!==null&&!Object.hasOwn(interests,id))return false
  s.hobbies.next=id
  return true
}
export const hobbyBonus=skill=>6+4*skill.earned.length
export function hobbyBias(s,key){
  const id=s.hobbies?.focus
  if(!id||(key==='excursion'?'walk':key)!==id)return 0
  const skill=s.hobbies.skills[id]
  if(skill.last===s.day||s.i===10)return 0
  // Don't pull Misha away from existing commitments or time-sensitive offers.
  if(s.i===5&&s.trips.active&&!s.trips.active.reason&&key!=='excursion')return 0
  if(s.i===8&&s.social.invite?.status==='accepted'&&key!=='walk')return 0
  if(s.i===9&&(s.social.request||s.gig))return 0
  return hobbyBonus(skill)
}
export function recordHobby(s,row,minutes){
  const id=row.key==='excursion'?'walk':row.key
  if(!row.sustained||!Object.hasOwn(interests,id))return null
  let spent
  if(row.key==='excursion')spent=row.excursion?.paid?row.excursion.stay:0
  else if(id==='walk')spent=row.visit?.success?row.visit.stay:0
  else spent=Math.floor(minutes*row.chunks[0][1]/row.duration)
  if(!(spent>0))return null
  const skill=s.hobbies.skills[id]
  const first=skill.last!==s.day
  if(first){skill.days++;skill.last=s.day}
  skill.minutes+=spent
  const level=skill.earned.length
  const step=hobbySteps[level]
  const unlocked=step&&skill.minutes>=step.minutes&&skill.days>=step.days
  if(unlocked)skill.earned.push(s.day)
  return {id,minutes:spent,first,award:unlocked?level+1:0}
}
export function hobbyDay(log){
  const entries=log.map(r=>r.hobby).filter(Boolean)
  return {minutes:entries.reduce((sum,r)=>sum+r.minutes,0),awards:entries.filter(r=>r.award)}
}
