import test from 'node:test'
import assert from 'node:assert/strict'
import {basketOffer,buyBasket,statement,treatChoice,toggleTreat,setLimit,todaysTreat,reserved} from './economy.js'
import {create,tick,tomorrow,upgradeSave,previewAction,intervene,duration} from './engine.js'
import {offer,transact} from './home.js'
import {simulate} from './lab.js'

const buy=(s,id)=>assert.ok(buyBasket(s,basketOffer(s,id)))
const endDay=s=>tick(s,1e6)
test('Продукты. Защита от повтора, подмены цены, переполнения и покупки после закрытия',()=>{
  const s=create(),q=basketOffer(s,'small')
  for(const invalid of [null,{}, {...q,id:'toString'},{...q,price:0},{...q,day:0}]){
    assert.equal(buyBasket(s,invalid),false)
    assert.deepEqual(s,create())
  }
  assert.ok(buyBasket(s,q))
  assert.equal(buyBasket(s,q),false)
  buy(s,'large')
  assert.equal(s.market.stock,1680)
  assert.equal(s.money,13650)
  assert.equal(buyBasket(s,basketOffer(s,'small')),false)
  endDay(s)
  assert.equal(buyBasket(s,basketOffer(s,'small')),false)
  tomorrow(s)
  assert.equal(buyBasket(s,q),false)
})
test('Запас расходуется один раз. Мультиварка, неполная порция и докупка остатка',()=>{
  const s=create()
  buy(s,'small')
  assert.ok(transact(s,offer(s,'cooker')))
  tick(s,duration)
  assert.equal(previewAction(s,'cook').money,0)
  tick(s,duration/2)
  assert.ok(intervene(s,'snack'))
  tick(s,duration/2)
  assert.equal(s.log[1].used,55)
  assert.equal(s.log[1].delta.money,-37)
  assert.equal(s.market.stock,365)
  s.market.stock=10
  tick(s,2*duration)
  assert.ok(intervene(s,'cook'))
  assert.equal(previewAction(s,'cook').money,-100)
  tick(s,duration)
  assert.equal(s.log[4].delta.money,-100)
  assert.equal(s.market.stock,0)
  assert.equal(statement(s).food,137)
})
test('Автозакупка оплачивается с утра и не повторяется при загрузке. Деньги на счета защищены',()=>{
  const s=create()
  s.market.auto=true
  endDay(s)
  const before=s.money
  tomorrow(s)
  assert.equal(s.money,before-990)
  assert.equal(s.market.stock,1260)
  assert.deepEqual(upgradeSave(s),s)
  assert.equal(s.market.receipts[0].automatic,true)
  endDay(s)
  tomorrow(s)
  assert.equal(s.market.receipts.length,0)
  endDay(s)
  s.market.stock=0
  s.money=1150+989
  s.day=6
  tomorrow(s)
  assert.equal(reserved(s),1150)
  assert.equal(s.market.stock,0)
  assert.equal(buyBasket(s,basketOffer(s,'large')),false)
})
test('Пауза только на намерении потратиться. При отмене вмешательства возвращается 1 ✧',()=>{
  const s=create()
  s.market.pause=true
  assert.equal(tick(s,1e6),'Миша собирается потратиться')
  assert.equal(s.i,6)
  assert.equal(s.elapsed,0)
  assert.equal(treatChoice(s).buy,true)
  const before=structuredClone(s)
  assert.ok(toggleTreat(s))
  assert.equal(s.will,11)
  assert.equal(treatChoice(s).buy,false)
  assert.ok(toggleTreat(s))
  assert.deepEqual(s,before)
  const forecast=previewAction(s,s.current)
  const balance=s.money
  tick(s,duration)
  assert.equal(s.money,balance-390)
  assert.equal(s.money-balance,forecast.money)
  assert.equal(s.market.habit,46)
  assert.equal(s.market.spent,390)
  assert.equal(toggleTreat(s),false)
  endDay(s)
  assert.equal(s.history[0].finance.fun,390)
})
test('Отказ сохраняется посреди этапа, совместим со звонком, при нуле ✧ доступна автономная игра',()=>{
  const s=create()
  tick(s,6.25*duration)
  assert.ok(toggleTreat(s))
  const copy=upgradeSave(JSON.parse(JSON.stringify(s)))
  assert.ok(intervene(copy,'chat'))
  assert.equal(copy.will,10)
  tick(copy,.75*duration)
  assert.equal(copy.market.spent,0)
  assert.equal(copy.market.habit,40)
  assert.ok(copy.mind.satisfied)
  assert.ok(toggleTreat(s))
  s.will=0
  assert.equal(toggleTreat(s),false)
  endDay(s)
  assert.equal(s.market.spent,390)
})
test('Нельзя купить сверх лимита и в долг. Смена лимита действует со следующего утра',()=>{
  const s=create()
  for(const n of [NaN,-1,1e5,'700'])assert.equal(setLimit(s.market,n),false)
  assert.ok(setLimit(s.market,0))
  assert.equal(s.market.limit,1400)
  tick(s,6*duration)
  s.money=reserved(s)+todaysTreat(s).price-1
  assert.equal(treatChoice(s).buy,false)
  assert.equal(toggleTreat(s),false)
  endDay(s)
  assert.equal(statement(s).fun,0)
  tomorrow(s)
  assert.equal(s.market.limit,0)
  tick(s,6*duration)
  assert.ok(treatChoice(s).blocked)
  assert.equal(toggleTreat(s),false)
  endDay(s)
  assert.equal(statement(s).fun,0)
})
test('Связь списывается каждый седьмой вечер, лимит сбрасывается следующим утром',()=>{
  const s=create()
  for(let i=1;i<=15;i++){
    endDay(s)
    assert.equal(statement(s).phone,i%7===0?350:0)
    assert.equal(s.history[0].net,statement(s).net)
    assert.ok(s.market.spent<=1400)
    const spent=s.market.spent
    tomorrow(s)
    assert.equal(s.market.spent,i%7===0?0:spent)
  }
})
test('Старые сохранения не получают задним числом покупку, подписку или новый выбор',()=>{
  const s=create()
  tick(s,6*duration)
  delete s.market
  const n=upgradeSave(s)
  assert.equal(treatChoice(n),null)
  assert.equal(s.money,n.money)
  endDay(n)
  assert.equal(n.history[0].finance.fun,0)
  n.day=n.history[0].day=7
  delete n.market
  delete n.history[0].finance
  const restored=upgradeSave(n)
  assert.equal(statement(restored).phone,0)
  assert.equal(statement(restored).net,n.history[0].net)
})
test('За год все операции сходятся с остатком на каждом этапе, включая покупки для дома',()=>{
  const s=create()
  s.market.auto=true
  assert.ok(transact(s,offer(s,'cooker')))
  buy(s,'small')
  for(let day=1;day<=365;day++){
    while(!s.done){
      tick(s,duration)
      assert.equal(statement(s).net,s.money-s.opening.money)
      assert.ok(s.market.stock>=0&&s.market.stock<=1680)
    }
    const h=s.history[0]
    assert.equal(h.net,h.finance.net)
    assert.deepEqual(statement(s),h.finance)
    assert.equal(h.finance.pay,h.workday.pay)
    assert.ok(s.market.habit>=15&&s.market.habit<=80)
    tomorrow(s)
  }
})
test('Лаборатория копирует запасы и лимиты. Не обрабатывает паузы и не меняет оригинал',()=>{
  const s=create()
  buy(s,'small')
  s.market.pause=true
  s.market.auto=true
  setLimit(s.market,0)
  const market=structuredClone(s.market)
  const r=simulate({market})
  assert.deepEqual(s.market,market)
  assert.equal(r.fun,0)
  assert.equal(r.net,r.pay-r.expenses)
  assert.deepEqual(r,simulate({market}))
  assert.ok(r.food<simulate({market:{...market,auto:false}}).food)
})
