import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,intervene,tomorrow,upgradeSave,stageOptions,plannedActivity,wishSlot,nextCleaning} from './engine.js'
import {openTimeOff,bookLeave,upcomingDays,leaveBalance,planFreeBlock,offOptions} from './time-off.js'
import {weekPanel} from './time-off-ui.js'
import {rates,setGoal} from './career.js'
import {span} from './schedule.js'
import {statement} from './economy.js'
import {simulate} from './lab.js'
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
function morning(day){
  const s=create()
  s.timeOff.fiveDays=true
  while(s.day<day){tick(s,1e6);tomorrow(s)}
  return s
}
function until(s,i){
  while(!s.done&&s.i<i)tick(s,span(s)-s.elapsed)
}
test('График меняется с утра. Суббота и воскресенье освобождают две смены без потери рабочего плана',()=>{
  const s=morning(5)
  assert.equal(s.timeOff.today,null)
  const plan=s.plan.slice()
  assert.deepEqual(upcomingDays(s).map(d=>d.off?.kind||'-'),['weekend','weekend','-','-','holiday','-','-'])
  assert.ok(planFreeBlock(s,3,'study'))
  assert.ok(planFreeBlock(s,5,'chat'))
  assert.equal(planFreeBlock(s,3,'work'),false)
  assert.equal(planFreeBlock(s,4,'study'),false)
  tick(s,1e6)
  for(const day of [6,7]){
    tomorrow(s)
    assert.equal(s.day,day)
    assert.equal(s.timeOff.today.kind,'weekend')
    until(s,3)
    assert.equal(s.intent,'study')
    assert.deepEqual(stageOptions(s),offOptions)
    assert.ok(!intervene(s,'work'))
    assert.ok(intervene(s,'study'))
    s.focusRoll=100
    until(s,5)
    assert.equal(s.intent,'chat')
    assert.ok(s.log[3].career.study>0)
    tick(s,1e6)
    const h=s.history[0]
    assert.equal(h.workday.practice,0)
    assert.equal(h.finance.allowance,0)
    assert.equal(h.finance.pay,h.finance.gig?.paid||0)
    assert.equal(h.net,h.finance.net)
  }
  tomorrow(s)
  until(s,3)
  assert.equal(s.intent,plan[3])
  assert.deepEqual(s.plan,plan)
  assert.ok(stageOptions(s).includes('work'))
})
test('Отпуск копится по фактической практике в разных профессиях. Нельзя уйти в минус',()=>{
  const s=create()
  s.career.progress.dev.minutes=1800
  s.career.progress.freelance.minutes=599
  assert.deepEqual(leaveBalance(s),{available:0,remaining:1})
  for(const n of [-1,1,1.5,NaN,'0',4])assert.equal(bookLeave(s,n),false)
  s.career.progress.freelance.minutes++
  assert.ok(bookLeave(s,1))
  assert.equal(bookLeave(s,2),false)
  assert.equal(s.timeOff.booked,1)
  assert.ok(bookLeave(s,0))
  assert.equal(leaveBalance(s).available,1)
  assert.equal(s.timeOff.today,null)
})
test('Праздник не расходует отпуск. Деньги зачисляются один раз даже при загрузке и сокращении смен',()=>{
  const s=morning(9)
  tick(s,1e6)
  assert.equal(leaveBalance(s).available,1)
  assert.ok(bookLeave(s,1))
  const before=structuredClone(s)
  assert.match(weekPanel(s),/Дни отпуска · 11/)
  assert.deepEqual(s,before)
  s.nextTimes[3]+=60
  s.nextTimes[5]+=45
  for(const kind of ['holiday','leave']){
    const cash=s.money
    tomorrow(s)
    const pay=2*rates(s.career).slow
    assert.equal(s.timeOff.today.kind,kind)
    openTimeOff(s)
    assert.equal(s.money,cash+pay)
    assert.equal(statement(s).net,pay)
    assert.equal(s.timeOff.booked,kind==='holiday'?1:0)
    until(s,3)
    tick(s,span(s)/2)
    const copy=reload(s)
    tick(s,1e6);tick(copy,1e6)
    assert.deepEqual(s,copy)
    const h=s.history[0]
    assert.equal(h.workday.practice,0)
    assert.equal(h.finance.allowance,pay)
    assert.equal(h.workday.pay,pay+(h.finance.gig?.paid||0))
    assert.equal(h.finance.net,s.money-cash)
    assert.deepEqual(statement(s),h.finance)
  }
  assert.equal(leaveBalance(s).available,0)
})
test('Три дня отпуска обходят выходные, отменить можно только остаток',()=>{
  const s=morning(4)
  s.career.progress.freelance.minutes=7200
  assert.ok(bookLeave(s,3))
  assert.deepEqual(upcomingDays(s).filter(d=>d.off?.kind==='leave').map(d=>d.day),[5,8,9])
  tick(s,1e6);tomorrow(s)
  assert.equal(s.timeOff.used,1)
  assert.equal(s.timeOff.booked,2)
  const amount=s.money
  assert.ok(bookLeave(s,0))
  assert.equal(s.money,amount)
  assert.equal(leaveBalance(s).available,2)
  assert.equal(s.timeOff.today.kind,'leave')
  s.timeOff.fiveDays=false
  assert.equal(upcomingDays(s)[0].off,null)
  tick(s,1e6);tomorrow(s)
  assert.equal(s.timeOff.today,null)
})
test('Ставка на утро учитывает новую работу, выходной позволяет отдыхать при простуде, учиться и убираться',()=>{
  const s=create()
  s.career.progress.freelance.minutes=2400
  bookLeave(s,1)
  setGoal(s.career,'support')
  tick(s,1e6)
  tomorrow(s)
  assert.equal(s.timeOff.today.pay,2300)
  s.recovery.level=2
  until(s,2)
  s.mind.wish='rest';s.mind.satisfied=false
  assert.equal(wishSlot(s),3)
  assert.equal(nextCleaning(s),3)
  until(s,3)
  assert.equal(stageOptions(s).filter(k=>k==='rest').length,1)
  const start=s.recovery.rest
  assert.ok(intervene(s,'rest'))
  tick(s,span(s))
  assert.equal(s.recovery.rest,start+240)
  assert.equal(s.log[3].career.pay,0)
  assert.equal(plannedActivity(s,5),'book')
})
test('Старое сохранение сохраняет начатую смену, доход и накопленный стаж',()=>{
  const s=morning(12)
  until(s,3)
  tick(s,span(s)/3)
  delete s.timeOff
  const copy=reload(s)
  assert.equal(copy.timeOff.today,null)
  assert.equal(copy.timeOff.fiveDays,false)
  assert.equal(copy.elapsed,s.elapsed)
  assert.deepEqual(copy.history,s.history)
  assert.deepEqual(copy.ranking,s.ranking)
  assert.deepEqual(copy.money,s.money)
  assert.ok(leaveBalance(copy).available>=1)
  assert.deepEqual(copy,reload(copy))
})
test('Автономный год по графику 5/2 совпадает с лабораторией без изменения входных данных',()=>{
  const s=morning(1)
  const t=structuredClone(s.timeOff)
  let freeDays=0,allowance=0
  for(let i=0;i<365;i++){
    if(i)tomorrow(s)
    tick(s,1e6)
    const h=s.history[0]
    assert.equal(h.net,h.finance.net)
    assert.equal(h.finance.pay,h.workday.pay)
    if(h.workday.off)freeDays++
    allowance+=h.finance.allowance
  }
  const a=simulate({days:365,timeOff:t})
  assert.deepEqual(t,{...create().timeOff,fiveDays:true})
  assert.equal(a.freeDays,freeDays)
  assert.equal(a.freeDays,117)
  assert.equal(a.allowance,allowance)
  assert.equal(a.net,s.money-15000)
})
