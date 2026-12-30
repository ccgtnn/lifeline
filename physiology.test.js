import test from 'node:test'
import assert from 'node:assert/strict'
import {newVitals,dish,settleStage,settleWeight,condition,bodyBias,drag,nightForecast,afterNight} from './physiology.js'
import {create,intervene,tick,tomorrow,previewNight,upgradeSave,gains} from './engine.js'
import {moveBoundary,span,duration} from './schedule.js'
import {simulate} from './lab.js'

test('Разделённый завтрак расходуется пропорционально. Время и повторный рендер не добавляют порций',()=>{
  const s=create()
  tick(s,duration)
  assert.equal(s.auto,'cook')
  tick(s,duration/2)
  assert.ok(intervene(s,'snack'))
  assert.equal(s.vitals.kcal,0)
  tick(s,duration/2)
  assert.equal(s.vitals.kcal,460)
  assert.deepEqual(s.log[1].stage.meals.map(m=>m.kcal),[305,155])
  assert.equal(s.log[1].delta.money,-107)
  assert.notEqual(dish(1,'cook',1)[0],dish(1,'cook',2)[0])
})
test('Голод после пропуска снижает концентрацию и влияет на следующий выбор',()=>{
  const v=newVitals()
  const result=settleStage(v,{index:1,minutes:60,shares:[['skip',1]],effort:1})
  assert.equal(result.missed,true)
  assert.equal(v.missed,1)
  settleStage(v,{index:3,minutes:240,shares:[['work',1]],effort:1})
  assert.equal(condition(v).hungry,true)
  assert.ok(bodyBias(v,'skip')<0 && bodyBias(v,'cook')>0)
  assert.ok(drag(v,'work')>0)
})
test('Еда и движение меняют вес в разные стороны. Подведение итогов выполняется один раз',()=>{
  const a=newVitals(),b=newVitals()
  for(const index of [1,4,7]){
    settleStage(a,{index,minutes:60,shares:[['order',1]],effort:1})
    settleStage(b,{index,minutes:60,shares:[['cook',1]],effort:1})
  }
  settleStage(b,{index:8,minutes:60,shares:[['sport',1]],effort:1})
  assert.ok(settleWeight(a).change>0)
  assert.ok(settleWeight(b).change<0)
  const s=create()
  tick(s,300000)
  const first=structuredClone(s)
  tick(s,300000)
  assert.deepEqual(s,first)
  assert.equal(s.history[0].nutrition.grams,s.vitals.grams)
})
test('Ранняя ночь и телефон учитываются только в реально потраченной доле',()=>{
  const v=newVitals()
  settleStage(v,{index:10,minutes:60,shares:[['sleep',.75],['scroll',.25]],effort:1})
  const f=nightForecast(v,1380,420,56)
  assert.equal(f.night,525)
  assert.equal(f.quality,95)
  assert.ok(f.morning>nightForecast({...v,early:0,screen:60},1380,420,56).morning)
})
test('Изменение подъёма пересчитывает прогноз. Утро совпадает с ним на 100 сценариях',()=>{
  for(let seed=1;seed<=100;seed++){
    const s=create(seed)
    tick(s,300000)
    const old=previewNight(s)
    assert.ok(moveBoundary(s,0,360))
    const f=previewNight(s)
    assert.equal(old.night-f.night,60)
    assert.deepEqual(previewNight(s),f)
    tomorrow(s)
    assert.equal(s.energy,f.morning)
    for(const k of ['night','quality','load','debt'])assert.equal(s.vitals[k],f[k])
    assert.equal(s.vitals.kcal,0)
    assert.equal(s.vitals.grams,s.history[0].nutrition.grams)
  }
})
test('Недосып накапливается, удлинение ночи и утренний сон уменьшают долг',()=>{
  const v=newVitals()
  const tired=afterNight(v,nightForecast(v,1425,330,60))
  const worse=afterNight(tired,nightForecast(tired,1425,330,60))
  assert.ok(worse.debt>tired.debt && condition(tired).sleepy)
  assert.ok(nightForecast(worse,1290,435,60).debt<worse.debt)
  const debt=tired.debt
  settleStage(tired,{index:0,minutes:30,shares:[['nap',1]],effort:1})
  assert.ok(tired.debt<debt)
})
test('Повторная тренировка менее эффективна, отдых и сон снижают нагрузку',()=>{
  const s=create()
  tick(s,6*duration)
  const normal=gains(s,'sport')
  settleStage(s.vitals,{index:6,minutes:60,shares:[['sport',1]],effort:1})
  assert.ok(gains(s,'sport')<normal)
  const load=s.vitals.load
  settleStage(s.vitals,{index:8,minutes:60,shares:[['rest',1]],effort:1})
  assert.ok(s.vitals.load<load)
  assert.ok(nightForecast(s.vitals,1380,420,72).load<s.vitals.load)
})
test('Импорт 0.2 сохраняет активный выбор, деньги и расписание, не меняя источник',()=>{
  for(const at of [0,2*duration+1200,11*duration]){
    const s=create()
    tick(s,at)
    delete s.vitals
    for(const row of s.log)delete row.stage
    const saved=structuredClone(s)
    const next=upgradeSave(s)
    assert.deepEqual(s,saved)
    for(const k of ['money','day','i','elapsed','current','will','seed'])assert.equal(next[k],s[k])
    assert.deepEqual(next.times,s.times)
    assert.equal(next.vitals.kcal,next.log.reduce((n,r)=>n+r.stage.food,0))
    assert.deepEqual(upgradeSave(next),next)
    tick(next,300000)
    tomorrow(next)
    assert.equal(next.day,2)
  }
})
test('За год физиология ограничена. Лаборатория использует тот же движок',()=>{
  const s=create()
  let sleep=0,missed=0
  for(let i=0;i<365;i++){
    tick(s,300000)
    assert.equal(s.done,true)
    for(const k of ['satiety','load','quality'])assert.ok(s.vitals[k]>=0&&s.vitals[k]<=100)
    assert.ok(s.vitals.grams>=55000 && s.vitals.grams<=145000)
    sleep+=previewNight(s).night
    missed+=s.vitals.missed
    tomorrow(s)
    assert.equal(span(s),duration)
  }
  const a=simulate({days:365})
  assert.equal(a.weight,s.vitals.grams)
  assert.equal(a.sleep,Math.round(sleep/365))
  assert.equal(a.missed,missed)
})
