import test from 'node:test'
import assert from 'node:assert/strict'
import {create,intervene,tick,tomorrow,upgradeSave,leaveNow,previewAction} from './engine.js'
import {giftCatalog,giftChoice,toggleGift,planGift} from './gifts.js'
import {giftPanel} from './social-ui.js'
import {statement,reserved} from './economy.js'
import {span} from './schedule.js'
import {routeFor} from './city.js'
import {people} from './social.js'
import {simulate} from './lab.js'

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
function morning(day=8){
  const s=create()
  while(s.day<day){tick(s,1e6);tomorrow(s)}
  return s
}
function evening(){
  const s=morning()
  s.social.pauseGift=true
  assert.equal(tick(s,1e6),'Подарок к встрече')
  assert.equal(s.i,8)
  return s
}
const gifts=s=>s.log.flatMap(r=>r.contacts||[]).filter(n=>n.kind==='gift')
test('Предложение на восьмой день фиксировано. Просмотр, отказ и отмена без смены seed',()=>{
  const s=evening(),before=structuredClone(s),q=giftChoice(s)
  assert.equal(q.id,'alex')
  assert.equal(q.price,190)
  assert.equal(q.buy,false)
  assert.match(giftPanel(s),/Набор латок/)
  assert.ok(toggleGift(s))
  assert.equal(s.will,before.will-1)
  assert.equal(giftChoice(s).buy,true)
  const copy=reload(s)
  assert.ok(toggleGift(copy))
  assert.deepEqual(copy,before)
  copy.will=0
  assert.equal(toggleGift(copy),false)
})
test('Выбранный подарок вручается только при встрече, с одной проводкой в бюджете и журнале',()=>{
  const s=evening(),cash=s.money,price=giftChoice(s).price
  assert.ok(toggleGift(s))
  assert.ok(intervene(s,'walk'))
  assert.equal(previewAction(s,'walk').money,-price)
  tick(s,span(s)*.6)
  assert.equal(s.money,cash)
  const copy=reload(s)
  for(const x of [s,copy]){
    tick(x,span(x))
    assert.equal(gifts(x).length,1)
    const [n]=gifts(x)
    assert.equal(n.price,price)
    assert.equal(n.gain,6)
    assert.equal(x.money,cash-price)
    assert.equal(x.social.gift,null)
    assert.equal(x.social.friends.alex.lastGift.day,8)
    assert.equal(statement(x).gifts,price)
    assert.equal(statement(x).net,x.money-x.opening.money)
    tick(x,1e6)
    assert.equal(gifts(x).length,1)
    assert.equal(x.history[0].finance.gifts,price)
    assert.equal(x.history[0].net,x.history[0].finance.net)
  }
  assert.deepEqual(s,copy)
})
test('Отмена прогулки, уход раньше времени и смена маршрута возвращают стоимость вмешательства',()=>{
  for(const reason of ['home','short','route']){
    const s=evening(),cash=s.money
    assert.ok(toggleGift(s))
    if(reason==='short'){
      assert.ok(intervene(s,'walk'))
      tick(s,1000)
      assert.ok(intervene(s,s.auto))
      tick(s,span(s))
    }else if(reason==='route'){
      assert.ok(leaveNow(s,'books'))
      assert.notEqual(s.social.gift?.id,'alex')
      assert.equal(s.will,12-s.pending)
      tick(s,span(s))
    }else tick(s,span(s))
    assert.equal(gifts(s).length,0)
    assert.equal(statement(s).gifts,0)
    assert.equal(s.money,cash-statement(s).travel)
    assert.equal(s.social.friends.alex.lastGift,undefined)
    if(reason!=='route')assert.equal(s.will,reason==='short'?8:12)
  }
})
test('Ссора, малый запас средств, проезд и десятидневный перерыв ограничивают подарки',()=>{
  const s=evening(),f=s.social.friends.alex
  f.missedDay=7
  planGift(s,'alex')
  assert.equal(giftChoice(s),null)
  delete f.missedDay
  f.lastGift={day:7,item:0}
  planGift(s,'alex')
  assert.equal(giftChoice(s),null)
  s.day=17
  planGift(s,'alex')
  assert.equal(giftChoice(s).item,1)
  s.city.route=routeFor(s,'park')
  s.money=reserved(s)+giftChoice(s).price-1
  assert.ok(giftChoice(s).reason)
  assert.equal(toggleGift(s),false)
  const copy=evening()
  const price=giftChoice(copy).price
  copy.money=reserved(copy)+price
  assert.ok(toggleGift(copy))
  assert.ok(intervene(copy,'walk'))
  const will=copy.will
  copy.money--
  tick(copy,span(copy))
  assert.equal(statement(copy).gifts,0)
  assert.equal(copy.log[8].contacts[0].kind,'meet')
  assert.equal(copy.will,will+1)

})
test('Все восемь подарков имеют личные реакции и не повторяются подряд у одного друга',()=>{
  const s=evening()
  for(const [id,items] of Object.entries(giftCatalog)){
    const f=s.social.friends[id]={points:60}
    assert.equal(items.length,2)
    for(const index of [0,1]){
      s.city.route=routeFor(s,people[id].place)
      f.lastGift={day:s.day-10,item:index}
      planGift(s,id)
      const q=giftChoice(s)
      assert.equal(q.item,1-index)
      assert.equal(q.title,items[1-index].title)
      assert.ok(q.line&&q.price>0)
    }
  }
})
test('Импорт V0.16 посреди дня не создаёт подарки задним числом',()=>{
  const s=morning()
  delete s.social.gift
  const copy=reload(s)
  tick(copy,8*15000)
  assert.equal(copy.i,8)
  assert.equal(giftChoice(copy),null)
  tick(copy,1e6)
  tomorrow(copy)
  assert.equal(copy.social.gift,null)
})
test('Год автономной жизни учитывает подарки в доходах и расходах, лаборатория детерминирована',()=>{
  const s=evening(),before=structuredClone(s)
  const a=simulate({days:365,social:s.social})
  assert.ok(a.gifts>0&&a.giftCost>0)
  assert.equal(a.pay-a.expenses,a.net)
  assert.deepEqual(a,simulate({days:365,social:s.social}))
  assert.deepEqual(s,before)
})

test('Автономное решение можно отменить. Подарок сохраняет отдельную стоимость проезда',()=>{
  const s=evening()
  // Deliberately choose a distant meeting with a known friend on their day out.
  s.day=9
  s.social.invite=null
  s.social.friends.vika={points:60,last:9,calls:0,meetings:1,line:'',trusted:false}
  assert.ok(leaveNow(s,'pond'))
  assert.equal(giftChoice(s).id,'vika')
  assert.ok(s.city.route.fare>0)
  s.social.gift.wanted=true
  const original=structuredClone(s)
  assert.ok(toggleGift(s))
  assert.equal(giftChoice(s).buy,false)
  assert.ok(toggleGift(s))
  assert.deepEqual(s,original)
  const cash=s.money,price=giftChoice(s).price,fare=s.city.route.fare
  assert.equal(previewAction(s,'walk').money,-price-fare)
  tick(s,span(s))
  assert.equal(s.money,cash-price-fare)
  assert.equal(gifts(s)[0].id,'vika')
  assert.equal(statement(s).travel,fare)
  assert.equal(statement(s).gifts,price)
  assert.equal(statement(s).net,s.money-s.opening.money)
})
