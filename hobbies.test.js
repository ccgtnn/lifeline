import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,tomorrow,upgradeSave,intervene,schedule} from './engine.js'
import {interests,hobbySteps,hobbyBias,pickHobby,recordHobby,hobbyDay} from './hobbies.js'
import {hobbiesPage,hobbyNotice,hobbyLog,hobbyHistory} from './hobbies-ui.js'
import {span} from './schedule.js'
import {assessLife} from './life.js'
import {simulate} from './lab.js'
import {scheduleExcursion} from './excursions.js'

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
const session=(key='book',part=100)=>({key,sustained:part>=50,duration:100,chunks:[[key,part]]})
function beforeReading(){
  const s=create()
  tick(s,30000)
  assert.ok(intervene(s,'book'))
  s.focusRoll=100
  return s
}
test('Увлечение меняет решение только со следующего утра, не расходует ✧ и не меняет случайные числа',()=>{
  const s=create(6)
  tick(s,1e6)
  const b=structuredClone(s)
  assert.equal(pickHobby(b,'__proto__'),false)
  assert.equal(pickHobby(b,'work'),false)
  assert.ok(pickHobby(b,'sport'))
  assert.ok(pickHobby(b,null))
  assert.deepEqual(b,s)
  assert.ok(pickHobby(b,'book'))
  assert.equal(b.hobbies.focus,null)
  for(const x of [s,b]){tomorrow(x);tick(x,30000)}
  assert.equal(s.auto,'scroll')
  assert.equal(b.auto,'book')
  assert.equal(b.ranking[0].interest,6)
  assert.equal(s.seed,b.seed)
  assert.equal(s.will,b.will)
  assert.deepEqual(s.plan,b.plan)
  pickHobby(b,'walk')
  assert.equal(b.hobbies.focus,'book')
  tick(b,1e6);tomorrow(b)
  assert.equal(b.hobbies.focus,'walk')
})
test('Опыт дают полные минуты главного занятия. Несколько этапов за день не заменяют разные дни',()=>{
  const s=create()
  assert.equal(recordHobby(s,session('book',49),60),null)
  assert.equal(recordHobby(s,session('scroll'),30),null)
  assert.deepEqual(recordHobby(s,session('book',50),45),{id:'book',minutes:22,first:true,award:0})
  assert.deepEqual(recordHobby(s,session('book'),15),{id:'book',minutes:15,first:false,award:1})
  for(let n=0;n<6;n++)assert.equal(recordHobby(s,session(),240).award,0)
  assert.equal(s.hobbies.skills.book.days,1)
  for(let d=2;d<=15;d++){
    s.day=d
    assert.equal(recordHobby(s,session(),30).award,d===5?2:d===12?3:0)
  }
  assert.deepEqual(s.hobbies.skills.book.earned,[1,5,12])
})
test('У всех четырёх навыков три достижения. Важны обе границы, даже когда давно набраны дни',()=>{
  const s=create(),titles=new Set()
  for(const [id,info] of Object.entries(interests)){
    s.day=1
    s.hobbies.focus=id
    const row=session(id)
    if(id==='walk')row.visit={success:true,stay:15}
    for(let d=1;d<=60;d++){
      s.day=d
      const before=s.hobbies.skills[id].earned.length
      assert.equal(hobbyBias(s,id),6+4*before)
      const r=recordHobby(s,row,15)
      if(r.award)titles.add(info.awards[r.award-1][0])
      assert.equal(hobbyBias(s,id),0)
    }
    assert.deepEqual(s.hobbies.skills[id].earned,hobbySteps.map(x=>x.minutes/15))
  }
  assert.equal(titles.size,12)
})
test('Приоритет не вытесняет обязательства, не оттягивает сон и поддерживает выбранную поездку',()=>{
  const s=create()
  s.hobbies.focus='book'
  s.i=10
  assert.equal(hobbyBias(s,'book'),0)
  s.i=9
  s.social.request={id:'alex'}
  assert.equal(hobbyBias(s,'book'),0)
  s.social.request=null
  s.gig={price:100}
  assert.equal(hobbyBias(s,'book'),0)
  s.i=8
  s.social.invite={status:'accepted',id:'alex'}
  assert.equal(hobbyBias(s,'book'),0)
  s.i=5
  s.trips.active={id:'lake',reason:''}
  assert.equal(hobbyBias(s,'book'),0)
  s.hobbies.focus='walk'
  assert.equal(hobbyBias(s,'excursion'),6)
})
test('Прогулки учитывают время на месте. Отмена, короткий визит и прерванная прогулка не дают опыта',()=>{
  const s=create()
  assert.equal(recordHobby(s,{...session('walk'),visit:{success:false,stay:10}},90),null)
  assert.equal(recordHobby(s,{...session('walk',40),visit:{success:true,stay:25}},90),null)
  assert.equal(recordHobby(s,{...session('excursion'),excursion:{paid:0,stay:170}},240),null)
  assert.equal(recordHobby(s,{...session('walk'),visit:{success:true,stay:50}},90).minutes,50)
  const x=create()
  x.timeOff.fiveDays=true
  x.trips.pause=true
  assert.ok(scheduleExcursion(x,'lake',6))
  for(let i=1;i<6;i++){tick(x,1e6);tomorrow(x)}
  tick(x,1e6)
  assert.ok(intervene(x,'excursion'))
  const minutes=x.hobbies.skills.walk.minutes
  tick(x,span(x))
  assert.equal(x.hobbies.skills.walk.minutes-minutes,170)
  assert.equal(x.log[5].hobby.id,'walk')
  assert.ok(!assessLife(x).hobbies.includes('walk'))
})
test('Загрузка посреди чтения и после награды не дублирует прогресс. Карточки и журнал не меняют состояние',()=>{
  let s=beforeReading()
  tick(s,7500)
  assert.equal(s.hobbies.skills.book.minutes,0)
  s=reload(s)
  tick(s,7500)
  assert.equal(s.log[2].hobby.award,1)
  s=reload(s)
  const before=structuredClone(s)
  assert.match(hobbyNotice(s),/Первая закладка/)
  assert.match(hobbyLog(s.log[2].hobby),/30 мин/)
  assert.match(hobbiesPage(s,'book'),/Заметки на полях/)
  assert.deepEqual(s,before)
  tick(s,1e6)
  assert.match(hobbyHistory(s.history[0].hobbies),/Первая закладка/)
  assert.deepEqual(hobbyDay(s.log),s.history[0].hobbies)
  assert.deepEqual(reload(s).hobbies.skills.book.earned,[1])
})
test('Перенос V0.21 не добавляет наград за прошлые этапы и не трогает недельный расчёт счастья',()=>{
  const s=beforeReading()
  tick(s,1e6);tomorrow(s);tick(s,30000)
  delete s.hobbies
  for(const h of s.history)delete h.hobbies
  for(const r of s.log)delete r.hobby
  const before=structuredClone(s)
  const b=upgradeSave(s)
  assert.deepEqual(b.hobbies,create().hobbies)
  assert.deepEqual(b.history,s.history)
  assert.deepEqual(b.log,s.log)
  assert.deepEqual(b.ranking,s.ranking)
  assert.deepEqual(assessLife(b),assessLife(s))
  assert.equal(hobbyHistory(b.history[0].hobbies),'')
  assert.deepEqual(s,before)
})
test('Лаборатория учитывает только новые достижения и не изменяет уровни игрока',()=>{
  const s=create()
  pickHobby(s,'book')
  recordHobby(s,session(),60)
  const snapshot=structuredClone(s)
  const options={hobbies:s.hobbies,days:30,guide:true}
  const result=simulate(options)
  const game=create()
  game.hobbies=structuredClone(s.hobbies)
  game.hobbies.focus='book'
  game.hobbies.skills.book.last=0
  let awards=0,minutes=0
  for(let day=1;day<=30;day++){
    if(day>1)tomorrow(game)
    while(!game.done){intervene(game,game.intent);tick(game,span(game))}
    const h=game.history[0]
    awards+=h.hobbies.awards.length
    minutes+=h.hobbies.minutes
  }
  assert.ok(awards>0&&awards<=11)
  assert.equal(result.achievements,awards)
  assert.equal(result.hobbyMinutes,minutes)
  assert.equal(result.net,game.money-15000)
  assert.deepEqual(s,snapshot)
})
test('Все достижения доступны за игровой год с обычным планом. Расходы, минуты и награды сходятся',()=>{
  let s=create(),earned=0,minutes=0
  s.timeOff.fiveDays=true
  schedule(s,8,'walk')
  schedule(s,9,'study')
  for(let day=1;day<=365;day++){
    if(day>1)tomorrow(s)
    pickHobby(s,Object.keys(interests)[Math.floor((day-1)/7)%4])
    while(!s.done){
      intervene(s,s.intent)
      tick(s,span(s))
    }
    const h=s.history[0]
    assert.equal(h.finance.net,h.net)
    earned+=h.hobbies.awards.length
    minutes+=h.hobbies.minutes
    if(day%7===0)s=reload(s)
  }
  assert.equal(earned,12)
  const totals=Object.values(s.hobbies.skills)
  assert.equal(minutes,totals.reduce((n,r)=>n+r.minutes,0))
  assert.ok(totals.every(r=>r.earned.length===3))
})
