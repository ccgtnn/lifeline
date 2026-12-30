import test from 'node:test'
import assert from 'node:assert/strict'
import {create,cap,cost,slots,duration,tick,intervene,schedule,tomorrow} from './engine.js'

const full=duration*slots.length
test('День длится 165 секунд. Итоги и аренда проводятся один раз',()=>{
  const s=create()
  assert.equal(full,165000)
  tick(s,full-1)
  assert.ok(!s.done)
  tick(s,1)
  assert.ok(s.done)
  assert.equal(s.log.length,11)
  assert.equal(s.money,15000+s.log.reduce((n,r)=>n+r.delta.money,0)-800)
  const end=structuredClone(s)
  tick(s,full)
  assert.deepEqual(s,end)
})
test('Автопилот воспроизводим при любом ускорении и перезагрузке',()=>{
  const a=create(),b=create()
  tick(a,full)
  tick(b,41215)
  const restored=JSON.parse(JSON.stringify(b))
  for(let n=41215;n<full;n+=325)tick(restored,325)
  assert.deepEqual(restored,a)
})
test('Выбор в паузе можно отменить. Недопустимые действия ничего не списывают',()=>{
  const s=create()
  assert.equal(s.auto,'nap')
  assert.equal(cost(s,'wake'),4)
  assert.ok(intervene(s,'wake'))
  assert.equal(s.will,8)
  assert.ok(intervene(s,'nap'))
  assert.equal(s.will,12)
  assert.ok(!intervene(s,'work'))
  s.will=0
  assert.ok(!intervene(s,'wake'))
  assert.equal(s.current,'nap')
})
test('Смена после 2/3 этапа учитывает оба занятия, закрепляется преобладающее',()=>{
  const s=create()
  tick(s,10000)
  intervene(s,'wake')
  tick(s,5000)
  assert.equal(s.log[0].key,'nap')
  assert.deepEqual(s.log[0].delta,{energy:6,mood:1,money:0})
  assert.equal(s.habits.wake,30)
})
test('Правки влияют на будущие решения. Текущий выбор сохраняется',()=>{
  const s=create()
  assert.ok(!schedule(s,1,'sport'))
  assert.ok(schedule(s,0,'scroll'))
  assert.equal(s.intent,'wake')
  schedule(s,1,'order')
  tick(s,duration)
  assert.equal(s.intent,'order')
  assert.equal(s.ranking.find(r=>r.key==='order').plan,18)
  tick(s,full)
  tomorrow(s)
  assert.equal(s.intent,'scroll')
})
test('Два дня осознанного выполнения плана увеличивают запас',()=>{
  const s=create()
  for(let i=0;i<2;i++){
    assert.notEqual(s.auto,'wake')
    intervene(s,'wake')
    tick(s,full)
    tomorrow(s)
  }
  assert.equal(cap(s),13)
  assert.equal(s.habits.wake,38)
})
test('Самостоятельная жизнь на протяжении года не требует вмешательств',()=>{
  const s=create()
  for(let i=1;i<=365;i++){
    tick(s,full)
    assert.equal(s.day,i)
    assert.ok(s.done && s.history.length<=14)
    assert.ok(s.log.every(r=>r.key===(r.drift?.to??r.auto) && !r.changed))
    assert.equal(s.practice,0)
    assert.equal(s.will,s.opening.will)
    for(const v of [s.body,s.mood,s.energy,...Object.values(s.habits)])assert.ok(v>=0 && v<=100)
    tomorrow(s)
  }
})
test('Стартовая цель достижима без изменения начального состояния',()=>{
  const s=create()
  for(let i=0;i<30 && !s.goalDay;i++){
    while(!s.done){
      if([3,5,6].includes(s.i))intervene(s,s.intent)
      tick(s,duration)
    }
    tomorrow(s)
  }
  assert.ok(s.goalDay)
})
