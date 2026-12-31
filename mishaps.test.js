import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,tomorrow,upgradeSave,previewAction,duration} from './engine.js'
import {mishapChoice,toggleMishap,statement,reserved,basketOffer,buyBasket} from './economy.js'
import {simulate} from './lab.js'

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
function fourth(){
  const s=create()
  for(let i=0;i<3;i++){tick(s,1e6);tomorrow(s)}
  return s
}
function pause(){
  const s=fourth()
  s.market.pauseMishaps=true
  assert.equal(tick(s,1e6),'Непредвиденные расходы')
  assert.equal(s.i,2)
  assert.equal(s.elapsed,0)
  return s
}
test('Автопауза, просмотр и отмена не меняют решение, seed и баланс',()=>{
  const s=pause(),before=structuredClone(s)
  assert.equal(mishapChoice(s).price,520)
  assert.ok(mishapChoice(s).buy)
  previewAction(s,s.current)
  assert.ok(toggleMishap(s))
  assert.equal(s.will,before.will-1)
  const copy=reload(s)
  toggleMishap(copy)
  assert.deepEqual(copy,before)
  tick(copy,1e6)
  assert.ok(copy.done)
})
test('Платёж или силы списываются один раз даже после загрузки посреди этапа',()=>{
  for(const change of [false,true]){
    const s=pause()
    if(change)toggleMishap(s)
    const money=s.money,energy=s.energy,d=previewAction(s,s.current)
    tick(s,1200)
    const copy=reload(s)
    tick(copy,duration-1200)
    assert.equal(copy.money,money+d.money)
    assert.equal(copy.energy,Math.min(100,energy+d.energy))
    assert.equal(copy.log[2].incident.paid,change?0:520)
    assert.equal(copy.log[2].incident.energy,change?4:0)
    assert.equal(statement(copy).food,statement(s).food)
    assert.ok(!toggleMishap(copy))
    tick(copy,1e6);tick(s,1e6)
    assert.deepEqual(s,copy)
    const saved=reload(copy)
    tick(saved,1e6)
    assert.deepEqual(saved,copy)
    assert.equal(statement(s).net,s.money-s.opening.money)
    assert.deepEqual(statement(s),s.history[0].finance)
  }
})
test('Резерв защищён после покупки продуктов. За вынужденный отказ ✧ возвращается',()=>{
  const s=fourth()
  tick(s,duration)
  s.money=reserved(s)+1000
  tick(s,duration)
  assert.ok(!mishapChoice(s).buy)
  const will=s.will
  assert.ok(toggleMishap(s))
  assert.ok(mishapChoice(s).buy)
  assert.ok(buyBasket(s,basketOffer(s,'small')))
  assert.ok(mishapChoice(s).blocked)
  tick(s,duration)
  assert.equal(s.log[2].incident.paid,0)
  assert.equal(s.will,will)
})
test('Нулевой запас ✧ и нехватка денег не останавливают игру',()=>{
  const s=pause()
  s.will=0
  assert.ok(!toggleMishap(s))
  s.money=reserved(s)
  s.will=1
  assert.ok(!toggleMishap(s))
  tick(s,1e6)
  assert.ok(s.done)
  assert.equal(s.log[2].incident.paid,0)
})
test('При переносе v0.13 новый расход не возникает в начатый день',()=>{
  const old=fourth()
  delete old.market.mishapsEnabled
  delete old.market.mishap
  const s=reload(old)
  tick(s,1e6)
  assert.equal(s.history[0].finance.incident,null)
  tomorrow(s)
  assert.ok(s.market.mishapsEnabled)
})
test('За год расходы совпадают с лабораторией, новые случаи разделены шестью днями',()=>{
  let s=create(),last=-6,paid=0
  const seen=new Set()
  for(let day=1;day<=365;day++){
    if(day>1)tomorrow(s)
    tick(s,1e6)
    const f=statement(s)
    assert.equal(f.net,s.money-s.opening.money)
    if(f.incident){
      assert.ok(day-last>=6)
      last=day
      paid+=f.incident.paid
      seen.add(f.incident.title)
    }
  }
  assert.equal(seen.size,4)
  const lab=simulate({days:365})
  assert.equal(lab.unforeseen,paid)
  assert.equal(lab.net,s.money-15000)
})
