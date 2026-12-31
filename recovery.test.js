import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,tomorrow,upgradeSave,previewNight,intervene,schedule,cost,duration} from './engine.js'
import {coldRisk,recoveryForecast} from './recovery.js'
import {simulate} from './lab.js'
import {statement} from './economy.js'

function dayTen(){
  const s=create()
  for(let i=1;i<10;i++){tick(s,1e6);tomorrow(s)}
  return s
}
const restore=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
test('Первые три дня защищены. Риск зависит от сна, еды и стресса и ограничен',()=>{
  const s=create()
  assert.equal(coldRisk(s,{debt:120}),0)
  s.day=3
  const a=coldRisk(s,{debt:0})
  s.vitals.missed=1
  s.mind.stress+=15
  assert.equal(coldRisk(s,{debt:20}),a+6)
  assert.equal(coldRisk(s,{debt:999}),35)
})
test('Прогноз сохраняет seed, совпадает с утром и учитывает качество сна',()=>{
  const s=dayTen()
  assert.equal(s.recovery.level,4)
  const saved=structuredClone(s)
  assert.equal(recoveryForecast(s,{night:420,quality:100}).level,2)
  assert.equal(recoveryForecast(s,{night:420,quality:90}).level,3)
  previewNight(s)
  assert.deepEqual(saved,s)
  tick(s,1e6)
  const n=previewNight(s)
  const copy=restore(s)
  tomorrow(s);tomorrow(copy)
  assert.deepEqual(copy,s)
  assert.deepEqual(s.recovery,n.recovery)
  assert.equal(n.morning,s.energy)
  assert.equal(s.recovery.rest,0)
})
test('Отдых во время смены доступен только при простуде. План и отмена сохраняются',()=>{
  const healthy=create()
  tick(healthy,3*duration)
  assert.equal(intervene(healthy,'rest'),false)
  const s=dayTen()
  tick(s,3*duration)
  const before=structuredClone(s)
  assert.equal(schedule(s,3,'rest'),false)
  assert.equal(cost(s,'rest'),2)
  assert.ok(intervene(s,'rest'))
  assert.equal(s.will,before.will-2)
  assert.ok(intervene(s,s.auto))
  assert.deepEqual(s,before)
})
test('Час работы и три часа отдыха. Зарплата, стаж, журнал и выписка совпадают',()=>{
  const s=dayTen()
  tick(s,3*duration)
  const start=s.recovery.rest
  assert.ok(intervene(s,'work'))
  tick(s,duration/4)
  assert.ok(intervene(s,'rest'))
  const reloaded=restore(s)
  tick(s,duration*.75)
  assert.equal(s.recovery.rest,start+180)
  const r=s.log[3]
  assert.equal(r.key,'rest')
  assert.equal(r.career.practice,60)
  assert.ok(r.delta.money>0)
  assert.equal(r.career.pay,r.delta.money)
  tick(s,1e6);tick(reloaded,1e6)
  assert.deepEqual(s,reloaded)
  assert.equal(s.history[0].workday.pay,statement(s).pay)
  assert.equal(s.history[0].net,statement(s).net)
  assert.equal(previewNight(s).recovery.level,0)
})
test('Отдых всю смену не даёт оплаты и стажа. После выздоровления семь защищённых утр',()=>{
  const s=dayTen()
  tick(s,3*duration)
  intervene(s,'rest')
  tick(s,1e6)
  assert.equal(s.log[3].career.pay,0)
  assert.equal(s.log[3].career.practice,0)
  tomorrow(s)
  for(let i=7;i>0;i--){
    assert.equal(s.recovery.cooldown,i)
    tick(s,1e6)
    assert.equal(coldRisk(s,previewNight(s)),0)
    tomorrow(s)
    assert.equal(s.recovery.level,0)
  }
})
test('Перенос старого дня сохраняет текущую смену и не дописывает историю',()=>{
  const s=create()
  tick(s,1e6);tomorrow(s);tick(s,3.5*duration)
  delete s.recovery
  delete s.history[0].recovery
  const migrated=restore(s)
  assert.deepEqual(migrated.history,s.history)
  assert.deepEqual(migrated.ranking,s.ranking)
  assert.equal(migrated.recovery.level,0)
  assert.deepEqual(restore(migrated),migrated)
})
test('Автопилот с нулём ✧ и лаборатория воспроизводят один месяц',()=>{
  const s=create()
  let sick=0
  for(let i=0;i<30;i++){
    if(i)tomorrow(s)
    s.will=0
    if(s.recovery.level)sick++
    tick(s,1e6)
    assert.ok(s.done)
    assert.equal(statement(s).pay,s.history[0].workday.pay)
  }
  assert.ok(sick>0)
  assert.equal(sick,simulate().sickDays)
  assert.equal(s.money-15000,simulate().net)
})
