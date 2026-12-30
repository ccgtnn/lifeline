import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,tomorrow,intervene,previewAction,leaveNow,upgradeSave,schedule} from './engine.js'
import {places,planVisit,cityDay,routeFor,canLeave} from './city.js'
import {duration,span} from './schedule.js'
import {statement} from './economy.js'
import {simulate} from './lab.js'

function evening(id='pond'){
  const s=create()
  assert.ok(planVisit(s,id))
  tick(s,8*duration)
  assert.equal(s.i,8)
  assert.ok(leaveNow(s,id))
  return s
}
test('Разовый выбор, отмена и автопауза сохраняют регулярный план',()=>{
  const s=create()
  const before=structuredClone(s)
  assert.equal(planVisit(s,'__proto__'),false)
  planVisit(s,'books')
  planVisit(s,'books')
  assert.deepEqual(s,before)
  s.city.pause=true
  planVisit(s,'pond')
  assert.equal(tick(s,1e6),'Вечер в городе')
  assert.equal(s.intent,'walk')
  assert.equal(s.plan[8],'study')
  assert.equal(s.city.once,null)
  assert.equal(s.current,'walk')
  assert.equal(s.city.trip,null)
  tick(s,1e6)
  assert.ok(s.done)
  tomorrow(s)
  assert.equal(s.plan[8],'study')
  assert.equal(s.city.route,null)
})
test('Проезд оплачивается при выходе ровно один раз даже при перезагрузке',()=>{
  const s=evening()
  const money=s.money
  const d=previewAction(s,'walk')
  assert.equal(d.money,-80)
  tick(s,1)
  assert.equal(s.money,money-80)
  assert.equal(statement(s).travel,80)
  assert.equal(statement(s).net,s.money-s.opening.money)
  const restored=upgradeSave(JSON.parse(JSON.stringify(s)))
  assert.equal(previewAction(restored,'walk').money,0)
  assert.equal(leaveNow(restored,'park'),false)
  tick(restored,duration-1)
  const r=restored.log[8]
  assert.equal(r.visit.stay,50)
  assert.equal(r.visit.event,'Парад огней')
  assert.equal(r.delta.money,-80)
  assert.equal(r.delta.energy,d.energy)
  assert.equal(r.delta.mood,d.mood)
  assert.equal(r.emotion.stress,d.stress)
  assert.equal(restored.money,money-80)
  assert.equal(restored.city.visits.pond,1)
  tick(restored,1e6)
  tick(s,1e6)
  assert.deepEqual(restored,s)
  assert.equal(s.history[0].finance.travel,80)
  assert.equal(s.history[0].finance.net,s.history[0].net)
})
test('Четыре маршрута учитывают дорогу, дождь, запас на счета и минимум 15 минут',()=>{
  const s=create()
  assert.equal(cityDay(2).weather,'Дождь')
  assert.equal(routeFor(s,'pond',2,90).stay,40)
  assert.equal(routeFor(s,'books',2,90).stay,70)
  for(const [id,p] of Object.entries(places)){
    assert.ok(routeFor(s,id,1,p.road+14).reason)
    assert.equal(routeFor(s,id,1,p.road+15).reason,'')
    const a=evening(id)
    tick(a,duration)
    assert.equal(a.log[8].visit.stay,90-p.road)
    assert.equal(a.log[8].visit.fare,p.fare)
    assert.ok(a.log[8].stage.burn>0)
  }
  s.money=s.rent+79
  assert.equal(planVisit(s,'stage'),false)
  assert.ok(planVisit(s,'park'))
})
test('Передумать до выхода бесплатно для кошелька. В пути билет не возвращается',()=>{
  const s=evening()
  const money=s.money
  assert.ok(intervene(s,'scroll'))
  tick(s,duration)
  assert.equal(s.money,money)
  assert.equal(s.log[8].visit,null)
  const a=evening()
  tick(a,duration/4)
  assert.ok(intervene(a,'scroll'))
  tick(a,1)
  assert.equal(canLeave(a),false)
  assert.equal(intervene(a,'walk'),false)
  tick(a,duration)
  assert.equal(a.log[8].visit.success,false)
  assert.equal(a.log[8].visit.mood,0)
  assert.equal(a.city.last,null)
  assert.equal(statement(a).travel,80)
})
test('Поздний выход и короткий вечер не позволяют телепортироваться',()=>{
  const s=create()
  tick(s,8.5*duration)
  const before=structuredClone(s)
  assert.equal(leaveNow(s,'stage'),false)
  assert.deepEqual(s,before)
  assert.ok(leaveNow(s,'park'))
  tick(s,duration/2)
  assert.equal(s.log[8].visit.stay,35)
  const b=create()
  b.times[9]=b.times[8]+15
  tick(b,8*duration)
  assert.equal(canLeave(b),false)
  assert.equal(leaveNow(b,'park'),false)
  tick(b,span(b))
  assert.equal(b.log[8].visit,null)
})
test('Короткий повторяющийся план предлагает сквер, сохраняя любимый маршрут',()=>{
  const s=create()
  schedule(s,8,'walk')
  s.city.favorite='stage'
  s.times[9]=s.times[8]+45
  tick(s,8*duration)
  assert.equal(s.city.route.id,'park')
  assert.equal(s.city.favorite,'stage')
})
test('Старый вечер v0.7 продолжается без новой случайности и расходов',()=>{
  const s=create()
  tick(s,8.25*duration)
  delete s.city
  delete s.habits.walk
  s.ranking=s.ranking.filter(a=>a.key!=='walk')
  const n=upgradeSave(s)
  assert.deepEqual(n.ranking,s.ranking)
  assert.equal(n.seed,s.seed)
  assert.equal(leaveNow(n,'books'),false)
  tick(n,1e6)
  assert.equal(n.history[0].finance.travel,0)
  assert.equal(n.history[0].visit,null)
  assert.deepEqual(upgradeSave(n),n)
})
test('Афиша меняется без игрока, лаборатория воспроизводит год и не меняет город',()=>{
  const s=create()
  assert.equal(new Set(Array.from({length:8},(_,i)=>cityDay(i+1).title)).size,8)
  s.city.favorite='pond'
  s.city.pause=true
  schedule(s,8,'walk')
  const before=structuredClone(s)
  const params={days:365,city:s.city,plan:s.plan,guide:true}
  const r=simulate(params)
  assert.ok(r.visits>0&&r.travel>0)
  assert.equal(r.net,r.pay-r.expenses)
  assert.deepEqual(r,simulate(params))
  assert.deepEqual(s,before)
})
