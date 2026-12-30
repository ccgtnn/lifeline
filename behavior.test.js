import test from 'node:test'
import assert from 'node:assert/strict'
import {create,intervene,cost,effects,tick,tomorrow} from './engine.js'
import {quality} from './behavior.js'
import {baseline,moveBoundary,duration,nowAt,span} from './schedule.js'
import {simulate} from './lab.js'

test('Первая инициатива Миши и пауза на отвлечении воспроизводимы',()=>{
  const s=create()
  assert.equal(tick(s,200000,'drift'),'Миша отвлёкся')
  assert.equal(s.log[2].reason,'initiative')
  assert.equal(s.log[2].key,'study')
  assert.equal(nowAt(s),'10:36')
  assert.equal(s.current,'slow')
  assert.equal(cost(s,'work'),2)
  const other=structuredClone(s)
  assert.ok(intervene(s,'work'))
  assert.equal(s.will,10)
  tick(s,span(s)-s.elapsed,'drift')
  tick(other,span(other)-other.elapsed,'drift')
  assert.equal(s.log[3].key,'work')
  assert.ok(s.money>other.money)
  assert.ok(s.log[3].changed)
  assert.equal(other.log[3].changed,false)
  assert.equal(other.will,12)
})
test('Пауза на отклонении не пропускает начало, продолжение не зацикливается',()=>{
  const s=create()
  assert.ok(tick(s,300000,'plan'))
  assert.equal(s.elapsed,0)
  assert.notEqual(s.current,s.intent)
  tick(s,100,'plan')
  assert.equal(s.elapsed,100)
})
test('Автопаузы и сохранение не меняют результаты без вмешательства',()=>{
  for(let seed=1;seed<=80;seed++){
    let s=create(seed)
    const other=create(seed)
    tick(other,300000)
    for(let n=0;!s.done && n<25;n++){
      tick(s,300000,'plan')
      s=JSON.parse(JSON.stringify(s))
    }
    assert.deepEqual(s,other)
  }
})
test('Распорядок без пересечений, с шагом 15 минут. Сегодняшний этап защищён',()=>{
  const s=create()
  for(const n of [419,450,451,0,Infinity,456])assert.equal(moveBoundary(s,0,n),false)
  assert.ok(moveBoundary(s,0,405))
  assert.equal(nowAt(s),'07:00')
  tick(s,300000)
  tomorrow(s)
  assert.equal(nowAt(s),'06:45')
  assert.ok(span(s)>duration)
  tick(s,span(s))
  assert.equal(nowAt(s),'07:30')
})
test('Рабочее время и качество меняют оплату. Прогноз совпадает с расчётом',()=>{
  const s=create()
  tick(s,duration*3)
  const regular=effects(s,'work').money
  s.times[4]-=60
  assert.ok(effects(s,'work').money<regular)
  s.energy=0
  s.effortRoll=-20
  const low=effects(s,'work').money
  assert.ok(quality(s,'work')<1)
  s.energy=100
  s.effortRoll=20
  s.focusRoll=99
  assert.ok(quality(s,'work')>1)
  const good=effects(s,'work').money
  assert.ok(good>low)
  const start=s.money
  tick(s,span(s))
  assert.equal(s.money-start,good)
})
test('Лента утром усиливает пропуск еды. Вмешательство повышает сопротивление',()=>{
  const s=create()
  intervene(s,'scroll')
  tick(s,duration)
  assert.ok(s.ranking.find(a=>a.key==='skip').chain>0)
  assert.equal(s.changes,1)
  tick(s,duration)
  assert.ok(s.ranking.find(a=>a.key===s.intent).strain>0)
})
test('Нулевой запас не мешает автопилоту. Отвлечение не приносит практику',()=>{
  const s=create()
  s.will=0
  tick(s,300000,'drift')
  assert.equal(intervene(s,s.drift.from),false)
  tick(s,300000)
  assert.ok(s.done)
  assert.equal(s.practice,0)
  assert.equal(s.will,0)
})
test('Лаборатория повторяема и не пишет в план, расписание или сохранение игрока',()=>{
  const s=create()
  moveBoundary(s,3,555)
  const before=structuredClone(s)
  const config={plan:Object.freeze(s.plan),times:Object.freeze(s.nextTimes)}
  const a=simulate(config)
  assert.equal(a.spent,0)
  assert.ok(simulate({...config,guide:true}).spent>0)
  assert.deepEqual(simulate(config),a)
  assert.deepEqual(s,before)
  assert.deepEqual(baseline,s.times)
  assert.throws(()=>simulate({days:366}))
})
