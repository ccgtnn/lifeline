import test from 'node:test'
import assert from 'node:assert/strict'
import {create,intervene,tick,tomorrow,upgradeSave} from './engine.js'
import {span} from './schedule.js'
import {bookMove,moveQuote} from './housing.js'
import {transact,offer} from './home.js'
import {assessLife,recordLife} from './life.js'
import {simulate} from './lab.js'

function happy(){
  const s=create()
  s.money=500000
  s.body=95
  s.housing.id='loft'
  s.rent=1380
  s.social.friends.alex.points=100
  s.social.lonely=0
  s.mind.satisfied=true
  s.home.clean=100
  s.log=[{key:'sport',sustained:true}]
  s.day=4
  for(let d=1;d<=3;d++)s.history.unshift({day:d,life:{hobbies:['sport'],wish:true,streak:0}})
  return s
}
test('Предпросмотр не меняет состояние, повтор занятия в один день не даёт лишних баллов',()=>{
  const s=create()
  s.day=8
  s.history=[{day:1,life:{hobbies:['book'],wish:true}}]
  s.log=[{key:'study',sustained:false},...Array(3).fill({key:'book',sustained:true})]
  const before=structuredClone(s)
  assert.equal(assessLife(s).parts.purpose,15)
  assert.equal(assessLife(s).favorite,'book')
  recordLife(s)
  assert.deepEqual(s,before)
})
test('Деньги не компенсируют выгорание, одиночество, недосып или отсутствие увлечения',()=>{
  for(const change of [s=>s.mind.burnout=90,s=>s.social.lonely=100,s=>s.vitals.debt=240,s=>s.history=[],s=>s.housing.id='yard']){
    const s=happy()
    s.money=2000000
    assert.equal(assessLife(s).streak,1)
    change(s)
    assert.equal(assessLife(s).streak,0)
  }
})
test('Цель сравнивает реальный капитал с порогом даже при округлённой оценке 100',()=>{
  const s=happy()
  assert.equal(assessLife(s).streak,1)
  s.money--
  assert.equal(assessLife(s).parts.money,100)
  assert.equal(assessLife(s).streak,0)
  s.housing.owned=true
  s.money=149000
  assert.equal(assessLife(s).wealth,500000)
  assert.equal(assessLife(s).streak,1)
})
test('Один вечер засчитывается один раз, разрыв серии не отнимает победу',()=>{
  const s=happy()
  s.done=true
  for(;s.day<=10;s.day++){
    assert.equal(s.victoryDay,undefined)
    s.history.unshift({day:s.day})
    recordLife(s)
    recordLife(s)
    assert.equal(s.history[0].life.streak,s.day-3)
  }
  assert.equal(s.victoryDay,10)
  s.money=0
  s.history.unshift({day:11})
  recordLife(s)
  assert.equal(s.history[0].life.streak,0)
  assert.equal(upgradeSave(s).victoryDay,10)
})
test('Перенос v0.10 оставляет прошлые вечера без выдуманных оценок',()=>{
  const s=create()
  tick(s,1e6)
  delete s.history[0].life
  const next=upgradeSave(s)
  tomorrow(next)
  tick(next,1e6)
  assert.equal(next.history[1].life,undefined)
  assert.equal(next.history[0].life.times<=1,true)
  assert.equal(next.history[0].life.streak,0)
})
test('Оценка в лаборатории совпадает с итогом игрового дня',()=>{
  const s=create()
  tick(s,1e6)
  assert.equal(simulate({days:1}).happiness,s.history[0].life.score)
})
test('Можно победить за год через обычные действия без изменения ресурсов',()=>{
  const s=create()
  for(let d=1;d<=365&&!s.victoryDay;d++){
    if(d>1)tomorrow(s)
    if(s.money>30000)for(const k of ['monitor','vacuum','curtains','mattress','cooker','chair','washer','bench']){
      if(s.money>18000)transact(s,offer(s,k))
    }
    if(s.money>520000&&s.housing.id==='yard')bookMove(s,moveQuote(s,'loft',true))
    while(!s.done){
      intervene(s,s.intent)
      tick(s,span(s))
    }
  }
  assert.ok(s.victoryDay)
  assert.equal(s.history[0].life.streak,7)
  assert.ok(s.history.slice(0,7).every(h=>h.life.score>=85))
})
