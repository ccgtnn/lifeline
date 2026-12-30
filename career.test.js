import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,professions,setGoal,rankFor,nextPosition,startWorkday,rates,shiftProgress} from './career.js'
import {create,tick,tomorrow,previewAction,intervene,upgradeSave,duration} from './engine.js'
import {offer,transact} from './home.js'
import {simulate} from './lab.js'

test('Вакансия без подготовки, отмена и защита от неверной цели',()=>{
  const c=newCareer()
  for(const id of ['freelance','toString','__proto__','other'])assert.equal(setGoal(c,id),false)
  assert.deepEqual(c,newCareer())
  assert.ok(setGoal(c,'support'))
  assert.deepEqual(nextPosition(c),{job:'support',rank:0,change:'hire'})
  assert.equal(c.job,'freelance')
  setGoal(c,'freelance')
  startWorkday(c,2)
  assert.deepEqual(c,newCareer())
})
test('До допуска остаётся прежняя работа. Стаж и должность сохраняются при возвращении',()=>{
  const c=newCareer()
  for(const [id,min] of [['design',3],['dev',6]]){
    setGoal(c,id)
    c.progress[id].points=min-1
    startWorkday(c,2)
    assert.equal(c.job,'freelance')
    c.progress[id].points++
    assert.equal(nextPosition(c).job,id)
    assert.equal(c.job,'freelance')
    startWorkday(c,3)
    assert.equal(c.job,id)
    setGoal(c,'freelance')
    startWorkday(c,4)
  }
  c.progress.support={points:4,minutes:1440}
  for(const id of ['support','design','support']){
    setGoal(c,id)
    startWorkday(c,5)
    assert.equal(c.rank,id==='support'?1:0)
  }
  assert.deepEqual(c.progress.support,{points:4,minutes:1440})
})
test('Для каждой ступени нужны и уроки, и практика. Ставка меняется с утра',()=>{
  for(const [id,j] of Object.entries(professions)){
    const c=newCareer()
    setGoal(c,id)
    const p=c.progress[id]
    j.grades.forEach(([,points,hours],i)=>{
      p.points=points
      p.minutes=hours*60
      if(hours){
        p.minutes--
        assert.equal(rankFor(c,id),i-1)
        p.minutes++
        p.points--
        assert.equal(rankFor(c,id),i-1)
        p.points++
        assert.equal(c.rank,i-1)
        assert.equal(nextPosition(c).change,'raise')
      }
      assert.equal(rankFor(c,id),i)
      startWorkday(c,i+2)
      assert.equal(c.rank,i)
      assert.equal(nextPosition(c).change,null)
    })
  }
  assert.equal(rates(newCareer(900)).work,1750)
})
test('Отвлечение в 10:36 делит оплату и стаж по времени',()=>{
  const s=create()
  tick(s,4*duration)
  const r=s.log[3]
  assert.deepEqual(r.chunks,[['slow',9000],['work',6000]])
  assert.equal(r.career.pay,Math.round(1275*.4)+Math.round(830*.6))
  assert.equal(s.career.progress.freelance.minutes,190)
  assert.equal(shiftProgress(s.career,[['stall',1]],1,240).practice,0)
  tick(s,10*duration)
  const h=s.history[0].workday
  assert.equal(h.pay,r.delta.money+s.log[5].delta.money)
  assert.equal(h.practice,s.career.progress.freelance.minutes)
  const end=structuredClone(s)
  tick(s,1e6)
  assert.deepEqual(s,end)
})
test('Смена цели посреди урока не переводит его баллы на другой курс',()=>{
  const s=create()
  setGoal(s.career,'dev')
  tick(s,2.5*duration)
  assert.equal(s.current,'study')
  setGoal(s.career,'design')
  const copy=upgradeSave(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(copy,s)
  tick(copy,.5*duration)
  assert.equal(copy.career.progress.dev.points,1)
  assert.equal(copy.career.progress.design.points,0)
  assert.equal(copy.skill,1)
  assert.equal(copy.course,'design')
})
test('Длинный урок с отдачей даёт два балла, брошенный до половины — ноль',()=>{
  for(const quit of [false,true]){
    const s=create()
    tick(s,8*duration)
    s.focusRoll=100
    s.effortRoll=100
    assert.ok(intervene(s,'study'))
    tick(s,duration*.4)
    if(quit)assert.ok(intervene(s,'scroll'))
    const before=s.skill
    tick(s,duration*.6)
    assert.equal(s.log[8].career.study,quit?0:2)
    assert.equal(s.skill-before,quit?0:2)
  }
})
test('Прогноз по вакансии учитывает монитор, нагрузку и стресс. Выплата совпадает',()=>{
  const forecast={}
  for(const id of Object.keys(professions)){
    const s=create()
    s.career.progress[id].points=professions[id].grades[0][1]
    setGoal(s.career,id)
    startWorkday(s.career,1)
    assert.ok(transact(s,offer(s,'monitor')))
    tick(s,3*duration)
    s.focusRoll=100
    s.effortRoll=-5
    assert.ok(intervene(s,'work'))
    const d=forecast[id]=previewAction(s,'work')
    tick(s,duration)
    const r=s.log[3]
    assert.equal(d.money,Math.round(rates(s.career).work*r.q*1.15))
    assert.equal(r.career.pay,d.money)
    assert.equal(r.delta.energy,d.energy)
    assert.equal(r.emotion.stress,d.stress)
  }
  assert.ok(forecast.design.stress<forecast.support.stress)
  assert.ok(forecast.dev.energy<forecast.freelance.energy)
})
test('Переход с v0.5 сохраняет навык и активный этап, не начисляет прошлый стаж',()=>{
  const old=create()
  tick(old,4.5*duration)
  delete old.career
  delete old.course
  for(const r of old.log)delete r.career
  const s=upgradeSave(old)
  assert.equal(old.career,undefined)
  assert.deepEqual(s.career,newCareer(old.skill))
  assert.equal(s.elapsed,old.elapsed)
  assert.deepEqual(s.home,old.home)
  assert.deepEqual(upgradeSave(s),s)
  setGoal(s.career,'support')
  tick(s,1e6)
  assert.equal(s.history[0].workday.pay,old.log[3].delta.money+s.log[5].delta.money)
  tomorrow(s)
  assert.equal(s.career.job,'support')
  assert.equal(s.career.last.day,2)
  assert.equal(s.history[0].workday.job,'freelance')
})
test('Лаборатория воспроизводит месяц и моделирует год без изменения реальной карьеры',()=>{
  for(const id of Object.keys(professions)){
    const career=newCareer()
    setGoal(career,id)
    const initial=structuredClone(career)
    const month=simulate({career})
    assert.deepEqual(month,simulate({career}))
    assert.equal(month.job,id)
    assert.equal(month.rank,1)
    assert.equal(month.promotions,1)
    const year=simulate({career,days:365})
    assert.equal(year.rank,2)
    assert.equal(year.promotions,2)
    assert.ok(year.pay>month.pay)
    assert.deepEqual(career,initial)
  }
})
