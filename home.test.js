import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,tomorrow,intervene,previewNight,previewAction,gains,upgradeSave,nextCleaning,planCleaning} from './engine.js'
import {goods,activeItems,offer,transact,homeSnapshot,homeBias,comfort,useHome,closeHome} from './home.js'
import {simulate} from './lab.js'
import {duration} from './schedule.js'

const buy=(s,k)=>assert.ok(transact(s,offer(s,k)))
test('Покупка атомарна. Неверная цена, повтор и нехватка денег не меняют состояние',()=>{
  const s=create()
  const initial=structuredClone(s)
  const order=offer(s,'monitor')
  for(const q of [null,{}, {...order,id:'__proto__'},{...order,amount:0},{...order,action:'place'}])assert.equal(transact(s,q),false)
  assert.deepEqual(s,initial)
  assert.ok(transact(s,order))
  assert.equal(s.money,5400)
  const next=structuredClone(s)
  assert.equal(transact(s,order),false)
  assert.equal(transact(s,offer(s,'washer')),false)
  assert.deepEqual(s,next)
  tick(s,300000)
  assert.equal(transact(s,offer(s,'curtains')),false)
})
test('Расходы на дом, еду, аренду и заказы сходятся с балансом, чек остаётся в истории',()=>{
  const s=create()
  buy(s,'cooker')
  buy(s,'chair')
  tick(s,300000)
  const h=s.history[0]
  assert.equal(h.home.spent,8300)
  assert.equal(h.net,s.log.reduce((n,r)=>n+r.delta.money,0)-s.rent-h.home.spent)
  assert.equal(s.money,15000+h.net)
  tomorrow(s)
  assert.equal(s.home.receipts.length,0)
  assert.equal(h.home.receipts.length,2)
  assert.ok(activeItems(s.home).includes('chair'))
})
test('Новый прибор не пересчитывает уже начатую еду. Износ соответствует доле порции',()=>{
  const s=create()
  tick(s,duration*1.5)
  buy(s,'cooker')
  assert.equal(previewAction(s,'cook').money,-140)
  tick(s,duration*.5)
  assert.equal(s.home.owned.cooker,100)
  tick(s,duration*2)
  assert.equal(previewAction(s,'cook').money,-110)
  intervene(s,'cook')
  tick(s,duration*.5)
  intervene(s,'snack')
  tick(s,duration*.5)
  assert.equal(s.home.owned.cooker,99.5)
})
test('Кресло бережёт энергию, монитор увеличивает оплату в фокусе, прогноз соответствует выплате',()=>{
  const a=create(),b=create()
  buy(b,'chair')
  buy(b,'monitor')
  for(const s of [a,b]){
    tick(s,3*duration)
    s.focusRoll=100
    intervene(s,'work')
  }
  const left=previewAction(a,'work'),right=previewAction(b,'work')
  assert.equal(right.energy-left.energy,4)
  assert.ok(right.money>left.money)
  const start=b.money
  tick(b,duration)
  assert.equal(b.money-start,right.money)
  assert.equal(b.home.owned.monitor,98)
})
test('Спальня влияет на прогноз и фактическое утро',()=>{
  const s=create()
  const old=previewNight(s)
  s.vitals.screen=30
  s.vitals.load=80
  const tired=previewNight(s)
  buy(s,'curtains')
  buy(s,'mattress')
  const better=previewNight(s)
  assert.ok(better.quality>tired.quality && better.quality<=old.quality)
  assert.ok(better.morning>tired.morning && better.load<tired.load)
  tick(s,300000)
  const f=previewNight(s)
  tomorrow(s)
  assert.equal(s.energy,f.morning)
  assert.equal(s.vitals.quality,f.quality)
})
test('В углу одно место. Можно бесплатно заменить кресло скамьёй и вернуть обратно',()=>{
  const s=create()
  buy(s,'lamp')
  buy(s,'bench')
  const money=s.money
  assert.deepEqual(activeItems(s.home),['bench'])
  tick(s,duration)
  const form=gains(s,'sport')
  const reading=previewAction(s,'book').mood
  buy(s,'lamp')
  assert.equal(s.money,money)
  assert.deepEqual(activeItems(s.home),['lamp'])
  assert.equal(gains(s,'sport'),form)
  s.place=homeSnapshot(s.home)
  assert.equal(gains(s,'sport'),form-1)
  assert.ok(previewAction(s,'book').mood>reading)
  assert.ok(homeBias(s.place,'book')>0)
  assert.equal(homeBias(s.place,'sport'),0)
})
test('Разовая уборка не меняет типовой план и допускает отмену',()=>{
  const s=create()
  const plan=[...s.plan]
  assert.equal(nextCleaning(s),2)
  planCleaning(s)
  planCleaning(s)
  assert.equal(s.home.cleanAt,null)
  planCleaning(s)
  tick(s,duration*2)
  assert.equal(s.intent,'tidy')
  assert.equal(s.home.cleanAt,null)
  const before=s.home.clean
  intervene(s,'tidy')
  s.focusRoll=99
  tick(s,duration)
  assert.ok(s.home.clean>before)
  assert.deepEqual(s.plan,plan)
  tick(s,300000)
  assert.equal(nextCleaning(s),-1)
})
test('Посудомойка уменьшает грязь, робот работает вечером, уют и беспорядок влияют на стресс',()=>{
  const s=create()
  buy(s,'washer')
  tick(s,duration)
  assert.equal(previewAction(s,'cook').energy,13)
  tick(s,duration)
  assert.equal(s.log[1].order,0)
  const h=s.home
  h.owned.vacuum=100
  h.clean=76
  const stats=closeHome(h)
  assert.equal(stats.clean,81)
  assert.equal(h.owned.vacuum,98)
  assert.equal(stats.comfort,comfort(h))
  h.clean=1
  assert.ok(closeHome(h).stress>0)
  assert.ok(homeBias(homeSnapshot(h),'tidy')>0)
  h.clean=100
  assert.ok(closeHome(h).stress<0)
})
test('Сломанная техника не даёт бонус. Ремонт списывается ровно один раз',()=>{
  const s=create()
  buy(s,'cooker')
  const h=s.home
  h.owned.cooker=1
  useHome(h,homeSnapshot(h),{chunks:[['cook',duration]],duration,minutes:60,effort:1})
  assert.equal(h.owned.cooker,0)
  assert.ok(!activeItems(h).includes('cooker'))
  const repair=offer(s,'cooker')
  assert.equal(repair.amount,goods.cooker.price*.2)
  assert.ok(transact(s,repair))
  assert.equal(h.owned.cooker,100)
  assert.equal(transact(s,repair),false)
  assert.equal(s.money,15000-3400-680)
})
test('Лаборатория использует копию жилья. За год без присмотра игра продолжается',()=>{
  const s=create()
  buy(s,'vacuum')
  const old=structuredClone(s)
  const result=simulate({home:s.home,days:365})
  assert.deepEqual(s,old)
  let clean=0
  for(let i=0;i<365;i++){
    tick(s,300000)
    const h=s.history[0].home
    clean+=h.clean
    assert.ok(h.clean>=0 && h.clean<=100 && h.comfort<=100)
    tomorrow(s)
  }
  assert.equal(s.home.owned.vacuum,0)
  assert.equal(result.clean,Math.round(clean/365))
})
test('Сохранение 0.4 получает базовую квартиру без сброса денег, этапа и психики',()=>{
  const s=create()
  tick(s,34567)
  delete s.home
  delete s.place
  const next=upgradeSave(s)
  assert.deepEqual(next.mind,s.mind)
  assert.equal(next.money,s.money)
  assert.equal(next.elapsed,s.elapsed)
  assert.deepEqual(next.place.items,[])
  assert.deepEqual(upgradeSave(next),next)
  tick(next,300000)
  assert.ok(next.done)
})
