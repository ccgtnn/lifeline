import test from 'node:test'
import assert from 'node:assert/strict'
import {create,intervene,tick,tomorrow,upgradeSave,duration} from './engine.js'
import {answerInvite,socialMorning,socialStage,preferCall,waitingFriend,nextCaller} from './social.js'
import {morningRequest} from './requests.js'
import {simulate} from './lab.js'

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
function miss(){
  const s=create()
  assert.ok(answerInvite(s,'accept'))
  tick(s,8*duration)
  assert.ok(intervene(s,'scroll'))
  tick(s,duration)
  return s
}
test('Пропуск встречи вызывает одну ссору. Звонок тем же вечером не отменяет её',()=>{
  const s=miss()
  assert.equal(s.log[8].contacts[0].gain,-5)
  assert.equal(s.log[8].contacts[0].conflict,true)
  const points=s.social.friends.alex.points
  intervene(s,'chat')
  tick(s,1e6)
  assert.equal(s.social.friends.alex.points,points)
  assert.equal(s.social.friends.alex.missedDay,1)
  assert.match(s.log[9].contacts[0].line,/завтра/)
  assert.deepEqual(s,reload(s))
})
test('Отмена заранее и отказ не приводят к ссоре',()=>{
  for(const answer of ['cancel','decline']){
    const s=create()
    if(answer==='cancel')answerInvite(s,'accept')
    answerInvite(s,answer)
    tick(s,1e6)
    assert.equal(waitingFriend(s),undefined)
    assert.ok(!s.social.notes.some(n=>n.conflict))
  }
})
test('Автопауза, перезагрузка и самостоятельное примирение без ✧ и двойного бонуса',()=>{
  const s=miss()
  tick(s,1e6);tomorrow(s)
  assert.equal(s.social.request,null)
  const points=s.social.friends.alex.points
  s.will=0
  s.social.pauseApology=true
  assert.equal(tick(s,1e6),'Можно помириться')
  assert.equal(s.current,'chat')
  const copy=reload(s)
  tick(s,1e6)
  tick(copy,1e6)
  assert.deepEqual(copy,s)
  assert.equal(s.social.friends.alex.points,points)
  assert.equal(waitingFriend(s),undefined)
  assert.equal(s.history[0].social.notes.filter(n=>n.reconciled).length,1)
  assert.deepEqual(reload(s),s)
})
test('Слишком короткий разговор оставляет ссору, общение с другим другом тоже',()=>{
  const s=miss()
  tick(s,1e6);tomorrow(s)
  tick(s,2*duration)
  tick(s,duration/4)
  assert.ok(intervene(s,'scroll'))
  tick(s,duration*.75)
  assert.equal(waitingFriend(s),'alex')
  socialStage(s,'walk',true,{success:true,id:'books'})
  preferCall(s,'sonya')
  socialStage(s,'chat',true)
  assert.equal(waitingFriend(s),'alex')
  assert.equal(nextCaller(s),'alex')
})
test('Друг не приглашает и не просит помощи до личного примирения',()=>{
  const s=miss()
  tick(s,1e6)
  s.day=8
  morningRequest(s)
  assert.equal(s.social.request,null)
  s.day=11
  s.i=8
  socialMorning(s)
  assert.equal(s.social.invite,null)
  const [n]=socialStage(s,'walk',true,{success:true,id:'park'})
  assert.equal(n.reconciled,true)
  assert.equal(n.gain,0)
  s.day=15
  socialMorning(s)
  assert.equal(s.social.invite.id,'alex')
})
test('Прежние пропущенные встречи не добавляют конфликт при переносе',()=>{
  const s=miss()
  delete s.social.friends.alex.missedDay
  delete s.log[8].contacts[0].conflict
  const copy=reload(s)
  assert.equal(waitingFriend(copy),undefined)
  assert.deepEqual(copy.log,s.log)
})
test('Лаборатория сохраняет оригинал и воспроизводит число ссор и примирений за год',()=>{
  const s=create()
  let conflicts=0,reconciled=0
  for(let d=1;d<=365;d++){
    if(d>1)tomorrow(s)
    tick(s,1e6)
    for(const n of s.history[0].social.notes){
      if(n.conflict)conflicts++
      if(n.reconciled)reconciled++
    }
    assert.ok(reconciled<=conflicts)
  }
  const r=simulate({days:365})
  assert.ok(conflicts>0&&reconciled>0)
  assert.equal(r.conflicts,conflicts)
  assert.equal(r.reconciled,reconciled)
  const t=miss(),before=structuredClone(t)
  simulate({social:t.social})
  assert.deepEqual(t,before)
})
