import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,tomorrow,previewNight,upgradeSave} from './engine.js'
import {moveQuote,bookMove,cancelMove,capital,homes,dailyCost,dailyMargin} from './housing.js'
import {routeFor} from './city.js'
import {statement} from './economy.js'
import {offer,transact,bedding,closeHome,comfort} from './home.js'
import {simulate} from './lab.js'

function rich(){
  const s=create()
  s.money=s.opening.money=1000000
  return s
}
function book(s,id,owned=false){
  assert.ok(bookMove(s,moveQuote(s,id,owned)))
}
function finish(s){
  tick(s,1e6)
  assert.ok(s.done)
  assert.equal(statement(s).net,s.money-s.opening.money)
}

test('An old save retains the starting lease, possessions and active decision',()=>{
  const s=create()
  transact(s,offer(s,'lamp'))
  tick(s,5000)
  const old=structuredClone(s)
  delete old.housing
  assert.deepEqual(upgradeSave(old),s)
  assert.equal(old.housing,undefined)
})
test('Quotes are pure and cannot be reused after cancellation or a change of balance',()=>{
  const s=create(),before=structuredClone(s)
  const q=moveQuote(s,'loft',false)
  assert.equal(q.after,3400)
  assert.deepEqual(s,before)
  assert.equal(moveQuote(s,'yard',false),null)
  assert.equal(moveQuote(s,'constructor',true),null)
  assert.equal(bookMove(s,moveQuote(s,'garden',true)),false)
  assert.equal(bookMove(s,{...q,fee:0}),false)
  assert.ok(bookMove(s,q))
  assert.equal(bookMove(s,q),false)
  assert.ok(cancelMove(s))
  assert.equal(bookMove(s,q),false)
  assert.equal(s.money,before.money)
  const fresh=moveQuote(s,'loft',false)
  transact(s,offer(s,'lamp'))
  assert.equal(bookMove(s,fresh),false)
})
test('Rent changes once after sleep and the route changes even in rain',()=>{
  let s=rich()
  transact(s,offer(s,'monitor'))
  assert.equal(routeFor(s,'pond',2,120).road,50)
  book(s,'loft')
  assert.equal(routeFor(s,'pond',1,120).road,40)
  assert.equal(routeFor(s,'pond',2,120).road,10)
  s=upgradeSave(JSON.parse(JSON.stringify(s)))
  finish(s)
  assert.equal(statement(s).rent,800)
  const cash=s.money,night=previewNight(s),items=structuredClone(s.home.owned)
  tomorrow(s)
  tomorrow(s)
  assert.equal(s.energy,night.morning)
  assert.equal(s.money,cash-10800)
  assert.deepEqual(s.home.owned,items)
  assert.equal(routeFor(s,'pond',2,120).fare,0)
  assert.equal(statement(s).move,10800)
  finish(s)
  assert.equal(statement(s).rent,1380)
  tomorrow(s)
  assert.equal(statement(s).move,0)
})
test('Buying in place has no moving fee and a later sale pays 90% exactly once',()=>{
  const s=rich()
  finish(s)
  book(s,'yard',true)
  tomorrow(s)
  assert.equal(statement(s).purchase,215000)
  assert.equal(statement(s).move,0)
  assert.equal(capital(s),s.money+193500)
  finish(s)
  assert.equal(statement(s).rent,160)
  book(s,'factory')
  tomorrow(s)
  assert.equal(statement(s).sale,193500)
  assert.equal(statement(s).move,2400)
  assert.equal(capital(s),s.money)
  finish(s)
  tomorrow(s)
  assert.equal(statement(s).sale,0)
  assert.equal(dailyMargin(s,540).amount-dailyMargin(s,800).amount,260)
})
test('If cash falls short at settlement the old apartment stays owned',()=>{
  const s=rich()
  book(s,'yard',true)
  finish(s)
  tomorrow(s)
  finish(s)
  book(s,'garden',true)
  s.money=400000
  tomorrow(s)
  assert.ok(s.housing.last.failed)
  assert.equal(s.housing.id,'yard')
  assert.ok(s.housing.owned)
  assert.equal(s.money,400000)
  assert.equal(statement(s).sale,0)
  assert.equal(s.housing.pending,null)
})
test('Day seven requires a reserve for the phone as well as the new rent',()=>{
  const s=create()
  finish(s)
  s.day=6
  s.money=2400+540+350-1
  assert.equal(moveQuote(s,'factory',false).short,1)
  s.money++
  book(s,'factory')
  tomorrow(s)
  assert.equal(s.money,890)
  finish(s)
  assert.equal(statement(s).phone,350)
})
test('Local noise, comfort and stress apply independently of furniture',()=>{
  const {home}=create(),{factory,garden}=homes
  assert.equal(comfort(home,garden)-comfort(home,factory),26)
  assert.equal(bedding(home,factory).quality,-6)
  assert.equal(bedding(home,garden).quality,7)
  assert.ok(closeHome(structuredClone(home),garden).stress<closeHome(home,factory).stress)
})
test('Every tenure balances for a simulated year without executing live orders',()=>{
  for(const id of Object.keys(homes))for(const owned of [false,true]){
    const housing={id,owned,pending:{id:'loft',day:2}}
    const before=structuredClone(housing)
    const r=simulate({housing,days:365})
    assert.equal(r.housingCost,365*dailyCost(housing))
    assert.equal(r.pay-r.expenses,r.net)
    assert.deepEqual(housing,before)
  }
})
