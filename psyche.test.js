import test from 'node:test'
import assert from 'node:assert/strict'
import {newMind,settleMind,motives,remember,wakeMind,enjoyment,closeMind,strainOf,dailyPenalty} from './psyche.js'
import {previewAction,create,tick,tomorrow,toggleReminder,wishSlot,upgradeSave,cost,intervene} from './engine.js'
import {duration,span} from './schedule.js'
import {simulate} from './lab.js'

function spend(p,key,minutes=60) {
  return settleMind(p,{day:1,index:6,minutes,chunks:[[key,duration]],duration,q:1})
}

test('Разовая пауза срабатывает на границе даже при ускорении и после перезагрузки',()=>{
  const s=create()
  assert.equal(wishSlot(s),2)
  toggleReminder(s)
  const restored=JSON.parse(JSON.stringify(s))
  assert.equal(tick(restored,300000),'Время для желания')
  assert.equal(restored.reminder,null)
  assert.equal(restored.i,2)
  assert.equal(restored.elapsed,0)
  tick(restored,300000)
  const auto=create()
  tick(auto,300000)
  assert.deepEqual(restored,auto)
})
test('Отмена напоминания не меняет случайность, оплату и выбор',()=>{
  const s=create()
  toggleReminder(s)
  toggleReminder(s)
  assert.deepEqual(s,create())
})
test('Желание можно исполнить за 1 ✧ после работы. Следующий звонок без повторного бонуса',()=>{
  const s=create()
  tick(s,6*duration)
  assert.equal(s.mind.wish,'chat')
  assert.equal(cost(s,'chat'),1)
  toggleReminder(s)
  assert.ok(intervene(s,'chat'))
  tick(s,duration)
  assert.equal(s.will,11)
  assert.equal(s.reminder,null)
  assert.equal(s.log[6].emotion.fulfilled,true)
  assert.equal(wishSlot(s),-1)
  assert.ok(s.mind.memory.some(m=>m.cause==='wish'))
  tick(s,duration)
  assert.ok(intervene(s,'chat'))
  tick(s,duration)
  assert.equal(s.log[8].emotion.fulfilled,false)
  assert.equal(s.log[8].emotion.event.cause,'repeat')
})
test('Слишком короткая попытка не исполняет желание, результат зависит от реального времени',()=>{
  const s=create()
  tick(s,6*duration)
  const auto=s.auto
  intervene(s,'chat')
  tick(s,duration*.25)
  intervene(s,auto)
  tick(s,duration*.75)
  assert.equal(s.mind.satisfied,false)
  assert.ok(s.mind.pleasure>0)
})
test('У каждого воспоминания есть знак, срок и влияние на оценку занятия',()=>{
  const p=newMind()
  spend(p,'chat')
  assert.equal(motives(p,'chat',1).memory,11)
  assert.ok(remember(p,'chat',4)<11)
  wakeMind(p,7,0)
  assert.equal(remember(p,'chat',7),0)
  assert.equal(p.memory.length,0)
  spend(p,'scroll')
  spend(p,'scroll')
  assert.ok(motives(p,'scroll',1).memory<0)
})
test('Однообразный досуг приедается, смена занятия снижает скуку',()=>{
  const p=newMind()
  const first=spend(p,'scroll')
  const second=spend(p,'scroll')
  const before=p.boredom
  assert.ok(second.pleasure<first.pleasure)
  assert.ok(enjoyment(p,'scroll',2)<0)
  spend(p,'book')
  assert.ok(p.boredom<before)
})
test('Перегрузка накапливается, отдых и смена нагрузки восстанавливают',()=>{
  const p=newMind()
  const initial=strainOf(p)
  for(let day=1;day<=8;day++){
    spend(p,'work',240)
    spend(p,'work',240)
    spend(p,'study',160)
    closeMind(p,120,false)
    if(day<8)wakeMind(p,day+1,120)
  }
  assert.ok(p.burnout>=45 && dailyPenalty(p)>0 && strainOf(p)>initial)
  const high=p.burnout
  wakeMind(p,9,0)
  spend(p,'rest',90)
  spend(p,'chat',60)
  closeMind(p,0,false)
  assert.ok(p.burnout<high)
})
test('Переход с 0.3 не меняет решение, состояние и историю до перехода',()=>{
  const old=create()
  tick(old,3*duration+716)
  delete old.mind
  delete old.reminder
  for(const a of old.ranking)delete a.mind
  for(const r of old.log)delete r.emotion
  const raw=structuredClone(old)
  const s=upgradeSave(raw)
  assert.deepEqual(raw,old)
  assert.deepEqual(s.vitals,old.vitals)
  assert.equal(s.current,old.current)
  assert.equal(s.seed,old.seed)
  assert.equal(s.elapsed,old.elapsed)
  assert.deepEqual(upgradeSave(s),s)
  tick(s,300000)
  assert.ok(s.history[0].mind)
})
test('За год показатели ограничены и память занимает до шести записей. Лаборатория повторяет первые 30 дней',()=>{
  const s=create()
  let stress=0,pleasure=0,met=0
  for(let i=1;i<=365;i++){
    while(!s.done)tick(s,span(s))
    const p=s.mind
    for(const k of ['pleasure','motivation','stress','boredom','burnout'])assert.ok(Number.isInteger(p[k])&&p[k]>=0&&p[k]<=100)
    assert.ok(p.memory.length<=6 && p.memory.every(m=>i-m.day<6))
    assert.ok(s.log.filter(r=>r.emotion.fulfilled).length<=1)
    stress+=p.stress
    pleasure+=p.pleasure
    met+=Number(p.satisfied)
    if(i===30){
      const lab=simulate()
      assert.equal(lab.stress,Math.round(stress/30))
      assert.equal(lab.pleasure,Math.round(pleasure/30))
      assert.equal(lab.wishesMet,met)
      assert.equal(lab.burnout,p.burnout)
    }
    tomorrow(s)
  }
})
test('Половины этапа хватает, даже если переключиться ровно в середине',()=>{
  const s=create()
  tick(s,6.5*duration)
  intervene(s,'chat')
  tick(s,.5*duration)
  assert.ok(s.mind.satisfied)
  assert.equal(s.log.at(-1).key,'chat')
})
test('Просмотр эмоций не меняет память, прогноз звонка совпадает с результатом',()=>{
  const s=create()
  tick(s,6*duration)
  const before=structuredClone(s)
  const prediction=previewAction(s,'chat')
  assert.deepEqual(s,before)
  intervene(s,'chat')
  tick(s,duration)
  assert.equal(prediction.mood,s.mood-before.mood)
  assert.equal(prediction.stress,s.mind.stress-before.mind.stress)
})
