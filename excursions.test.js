import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,intervene,tomorrow,stageOptions,previewAction,upgradeSave} from './engine.js'
import {destinations,excursionQuote,travelDays,scheduleExcursion,syncExcursion} from './excursions.js'
import {excursionPage,excursionStatus} from './excursions-ui.js'
import {reserved,statement} from './economy.js'
import {bookLeave} from './time-off.js'
import {span} from './schedule.js'
import {simulate} from './lab.js'

function startWeek(){
  const s=create()
  s.timeOff.fiveDays=true
  s.trips.pause=true
  return s
}
function departure(s=startWeek(),id='lake',day=6){
  assert.ok(scheduleExcursion(s,id,day))
  while(s.day<day){tick(s,1e6);tomorrow(s)}
  assert.equal(tick(s,1e6),'Поездка за город')
  assert.equal(s.i,5)
  assert.equal(s.elapsed,0)
  return s
}
test('План доступен только в свободные дни. Смена графика отменяет поездку без оплаты',()=>{
  const s=create()
  assert.deepEqual(travelDays(s),[])
  assert.match(excursionPage(s),/нужен свободный день/)
  s.timeOff.fiveDays=true
  assert.deepEqual(travelDays(s).map(d=>d.day),[6,7])
  assert.ok(!scheduleExcursion(s,'lake',5))
  assert.ok(!scheduleExcursion(s,'lake',13))
  assert.ok(!scheduleExcursion(s,'unknown',6))
  assert.ok(scheduleExcursion(s,'rocks',6))
  assert.ok(scheduleExcursion(s,'mill',7))
  assert.deepEqual(s.trips.booking,{id:'mill',day:7})
  const before=structuredClone(s)
  assert.match(excursionPage(s),/День 7 · Старая мельница/)
  assert.deepEqual(s,before)
  s.timeOff.fiveDays=false
  syncExcursion(s)
  assert.equal(s.trips.booking,null)
  assert.equal(s.money,15000)
})
test('Дождь удлиняет дорогу в обе стороны. Оранжерея защищает от непогоды. На месте нужен час',()=>{
  const s=startWeek()
  for(const id of Object.keys(destinations)){
    const a=excursionQuote(s,id,6),b=excursionQuote(s,id,7)
    assert.equal(b.road,a.road+20)
    assert.equal(b.stay,a.stay-20)
    assert.equal(b.energy,a.energy+(id==='glass'?0:3))
    assert.equal(b.mood,a.mood-(id==='glass'?0:4))
  }
  s.nextTimes[6]-=60
  assert.ok(scheduleExcursion(s,'rocks',6))
  assert.ok(!scheduleExcursion(s,'rocks',7))
  s.nextTimes[6]-=15
  while(s.day<6){tick(s,1e6);tomorrow(s)}
  tick(s,1e6)
  assert.match(s.trips.active.reason,/180 мин/)
  assert.ok(!stageOptions(s).includes('excursion'))
  tick(s,1e6)
  assert.equal(s.history[0].finance.excursion,0)
})
test('Оплата при выезде, возвращение до вечера и отдельный городской проезд. Загрузка в пути не дублирует расходы',()=>{
  let s=departure()
  const cash=s.money
  assert.equal(s.current,'excursion')
  assert.equal(previewAction(s,'excursion').money,-420)
  assert.ok(!scheduleExcursion(s,'mill',6))
  tick(s,0)
  assert.equal(s.money,cash)
  tick(s,1)
  assert.match(excursionStatus(s),/прибытие в 14:35/)
  assert.equal(statement(s).excursion,420)
  assert.deepEqual(stageOptions(s),['excursion'])
  assert.equal(intervene(s,'rest'),false)
  tick(s,span(s)/2-1)
  assert.match(excursionStatus(s),/На месте · до 17:25/)
  s=upgradeSave(JSON.parse(JSON.stringify(s)))
  assert.equal(previewAction(s,'excursion').money,0)
  tick(s,span(s)-s.elapsed-1)
  assert.match(excursionStatus(s),/Дорога домой/)
  tick(s,1)
  assert.equal(s.i,6)
  assert.equal(s.money,cash-420)
  assert.equal(s.trips.active,null)
  assert.deepEqual(s.trips.visits,{lake:1})
  assert.equal(s.log[5].delta.money,-420)
  tick(s,1e6)
  const h=s.history[0]
  assert.equal(h.finance.excursion,420)
  assert.equal(h.finance.travel,80)
  assert.equal(h.net,h.finance.net)
  assert.equal(h.excursion.story,destinations.lake.stories[0])
})
test('До отправления можно передумать. Выбор занятия дома оставляет деньги и не открывает место',()=>{
  const s=departure()
  const cash=s.money
  assert.ok(intervene(s,'rest'))
  tick(s,1)
  assert.ok(!intervene(s,'excursion'))
  tick(s,span(s)-1)
  assert.equal(s.money,cash)
  assert.equal(s.log[5].key,'rest')
  assert.equal(s.log[5].excursion.paid,0)
  assert.deepEqual(s.trips.visits,{})
})
test('Повторная проверка денег сохраняет сумму счетов и проезд к принятой встрече',()=>{
  for(const [invite,left,paid] of [[false,419,0],[false,420,420],[true,499,0],[true,500,420]]){
    const s=departure()
    if(invite)s.social.invite={id:'vika',status:'accepted'}
    s.focusRoll=100
    s.money=reserved(s)+left
    tick(s,span(s))
    assert.equal(s.money,reserved(s)+left-paid)
    assert.equal(s.log[5].excursion.paid,paid)
    if(!paid){
      assert.match(s.log[5].excursion.reason,/Не хватит/)
      assert.equal(s.log[5].changed,false)
    }
  }
})
test('Можно отправиться в оплачиваемый отпуск или в праздник без потери выплаты и без стажа',()=>{
  for(const [day,kind,id] of [[2,'leave','rocks'],[10,'holiday','glass']]){
    const s=startWeek()
    if(day===2){
      s.timeOff.fiveDays=false
      s.career.progress.freelance.minutes=2400
      assert.ok(bookLeave(s,1))
    }else while(s.day<4){tick(s,1e6);tomorrow(s)}
    departure(s,id,day)
    assert.ok(intervene(s,'excursion'))
    tick(s,1e6)
    const h=s.history[0]
    assert.equal(h.workday.off.kind,kind)
    assert.equal(h.workday.practice,0)
    assert.ok(h.finance.allowance>0)
    assert.equal(h.finance.excursion,destinations[id].price)
    assert.equal(h.finance.net,h.net)
  }
})
test('Повторная поездка открывает другую историю. Можно выбрать маршрут утром того же дня',()=>{
  const s=departure(startWeek(),'mill')
  assert.ok(intervene(s,'excursion'))
  tick(s,1e6)
  tomorrow(s)
  departure(s,'mill',7)
  assert.ok(intervene(s,'excursion'))
  tick(s,1e6)
  assert.equal(s.trips.visits.mill,2)
  assert.notEqual(s.history[0].excursion.story,s.history[1].excursion.story)
  const html=excursionPage(s)
  for(const story of destinations.mill.stories)assert.ok(html.includes(story))
})
test('Сохранение 0.19 сохраняет текущий этап и историю. Лаборатория не меняет реальный план',()=>{
  const s=startWeek()
  tick(s,1e6);tomorrow(s);tick(s,100)
  delete s.trips
  delete s.habits.excursion
  const old=structuredClone(s)
  const loaded=upgradeSave(s)
  assert.equal(loaded.trips.booking,null)
  assert.deepEqual(loaded.history,s.history)
  assert.equal(loaded.elapsed,100)
  assert.equal(loaded.current,s.current)
  const config={days:7,tripId:'lake',timeOff:s.timeOff,guide:true}
  const result=simulate(config)
  assert.deepEqual(result,simulate(config))
  assert.equal(result.excursions,1)
  assert.equal(result.tripCost,420)
  assert.deepEqual(s,old)
})
