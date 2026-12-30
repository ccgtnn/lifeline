import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,intervene,leaveNow,tomorrow,upgradeSave,duration} from './engine.js'
import {people,answerInvite,preferCall,personAt,socialMorning,socialStage,socialNight,considerInvite,available} from './social.js'
import {planVisit} from './city.js'
import {simulate} from './lab.js'

test('Лёха приглашает в первый день. Встреча не меняет ежедневный план и учитывается лишь раз',()=>{
  const s=create()
  const plan=s.plan.slice()
  assert.equal(s.social.invite.id,'alex')
  assert.ok(answerInvite(s,'accept'))
  assert.equal(answerInvite(s,'accept'),false)
  assert.equal(planVisit(s,'books'),false)
  s.social.pause=true
  assert.equal(tick(s,1e6),'Встреча с другом')
  assert.equal(s.current,'walk')
  assert.equal(s.city.route.id,'park')
  const copy=upgradeSave(JSON.parse(JSON.stringify(s)))
  tick(s,1e6)
  tick(copy,1e6)
  assert.deepEqual(s,copy)
  assert.deepEqual(s.plan,plan)
  assert.equal(s.social.invite.status,'met')
  assert.equal(s.social.friends.alex.meetings,1)
  assert.equal(s.log[8].contacts[0].gain,12)
  tick(s,1e6)
  assert.deepEqual(s,copy)
  tomorrow(s)
  assert.equal(s.city.once,null)
  assert.deepEqual(s.plan,plan)
})
test('Отказ, отмена и отмена при существующем маршруте безопасны',()=>{
  const s=create()
  planVisit(s,'pond')
  const old=structuredClone(s)
  assert.equal(answerInvite(s,'accept'),false)
  assert.deepEqual(s,old)
  planVisit(s,'park')
  answerInvite(s,'accept')
  assert.ok(answerInvite(s,'cancel'))
  assert.equal(s.city.once,'park')
  assert.ok(answerInvite(s,'decline'))
  assert.equal(answerInvite(s,'accept'),false)
  assert.equal(s.social.friends.alex.points,48)
  const t=create()
  answerInvite(t,'accept')
  answerInvite(t,'cancel')
  assert.equal(t.city.once,null)
  t.i=7
  t.social.lonely=100
  t.seed=0
  considerInvite(t)
  assert.equal(t.social.invite.status,'open')
})
test('Миша может сам согласиться за ужином. Пропущенная встреча снижает близость',()=>{
  const s=create()
  tick(s,6*duration)
  s.social.lonely=95
  s.energy=90
  s.seed=0
  tick(s,duration)
  assert.equal(s.social.invite.self,true)
  tick(s,duration)
  const old=s.social.friends.alex.points
  assert.equal(answerInvite(s,'cancel'),false)
  assert.ok(intervene(s,'scroll'))
  tick(s,duration)
  assert.equal(s.social.invite.status,'missed')
  assert.equal(s.social.friends.alex.points,old-5)
  assert.equal(s.log[8].contacts[0].kind,'missed')
})
test('Расписание, личная встреча и сообщение занятому собеседнику',()=>{
  const s=create()
  assert.equal(personAt('pond',1),'vika')
  assert.equal(personAt('books',1),undefined)
  assert.equal(personAt('books',2),'sonya')
  assert.equal(personAt('stage',3),'tim')
  assert.ok(!preferCall(s,'vika'))
  assert.ok(!preferCall(s,'__proto__'))
  planVisit(s,'pond')
  tick(s,8*duration)
  assert.ok(leaveNow(s,'pond'))
  tick(s,duration)
  assert.equal(s.log[8].contacts[0].kind,'new')
  assert.equal(s.social.friends.vika.points,15)
  assert.ok(preferCall(s,'vika'))
  assert.equal(available('vika',s.day,s.i),false)
  assert.ok(intervene(s,'chat'))
  tick(s,duration)
  assert.equal(s.log[9].contacts[0].kind,'text')
  assert.equal(s.social.friends.vika.points,17)
  assert.equal(s.social.preferred,null)
})
test('Короткий визит не даёт знакомства. У прерванного звонка нет награды',()=>{
  const s=create()
  planVisit(s,'pond')
  tick(s,8.25*duration)
  intervene(s,'scroll')
  tick(s,.75*duration)
  assert.equal(s.social.friends.vika,undefined)
  assert.ok(intervene(s,'chat'))
  tick(s,.25*duration)
  assert.ok(intervene(s,'rest'))
  tick(s,.75*duration)
  assert.deepEqual(s.log[9].contacts,[])
})
test('Собеседник начатого разговора не меняется, повтор не приносит очков',()=>{
  const s=create()
  tick(s,6*duration)
  socialStage(s,'walk',true,{success:true,id:'pond'})
  assert.ok(preferCall(s,'alex'))
  intervene(s,'chat')
  tick(s,.25*duration)
  preferCall(s,'vika')
  assert.equal(s.social.caller,'alex')
  tick(s,.75*duration)
  assert.equal(s.log[6].contacts[0].id,'alex')
  assert.equal(s.social.preferred,'vika')
  assert.equal(s.social.caller,'vika')
  preferCall(s,'alex')
  tick(s,duration)
  assert.ok(intervene(s,'chat'))
  tick(s,duration)
  assert.equal(s.log[8].contacts[0].gain,0)
})
test('Одиночество, затухание связи и поддержка близкого друга',()=>{
  const s=create(),friend=s.social.friends.alex
  for(let i=1;i<=5;i++){
    s.day=i
    socialMorning(s)
    socialNight(s)
  }
  assert.equal(friend.points,46)
  assert.equal(s.social.lonely,73)
  assert.equal(s.mind.stress,30)
  s.i=6
  friend.points=72
  const [result]=socialStage(s,'chat',true)
  assert.equal(result.line,people.alex.close)
  assert.equal(s.social.lonely,59)
  assert.equal(socialNight(s).stress,-4)
})
test('Сохранение v0.8 не получает вымышленных событий и не теряет начатое дело',()=>{
  const s=create()
  tick(s,8.25*duration)
  delete s.social
  for(const row of s.log)delete row.contacts
  const n=upgradeSave(s)
  assert.equal(n.social.invite,null)
  assert.deepEqual(n.social.notes,[])
  for(const k of ['money','current','elapsed','seed','i'])assert.equal(n[k],s[k])
  assert.deepEqual(n.city,s.city)
  assert.deepEqual(n,upgradeSave(n))
  tick(n,1e6)
  tomorrow(n)
  assert.ok(n.social.caller)
})
test('Год жизни без игрока. Лаборатория копирует отношения и не меняет сохранение',()=>{
  const s=create()
  for(let i=0;i<365;i++){
    tick(s,1e6)
    assert.ok(s.social.notes.length<=12)
    assert.ok(s.social.lonely>=0&&s.social.lonely<=100)
    for(const f of Object.values(s.social.friends))assert.ok(f.points>=1&&f.points<=100)
    tomorrow(s)
  }
  const snapshot=structuredClone(s)
  const a=simulate({social:s.social})
  assert.deepEqual(a,simulate({social:s.social}))
  assert.deepEqual(snapshot,s)
})
