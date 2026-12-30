import test from 'node:test'
import assert from 'node:assert/strict'
import {create,intervene,cost,schedule,tick,tomorrow,upgradeSave,previewAction} from './engine.js'
import {duration,span,moveBoundary} from './schedule.js'
import {answerInvite,people,socialStage} from './social.js'
import {helpProgress,isRequest,requestReply,requestStory,requestSlot} from './requests.js'
import {requestPanel,requestNotice,friendsPage} from './social-ui.js'
import {statement} from './economy.js'
import {simulate} from './lab.js'

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
const result=s=>s.log[requestSlot].contacts.find(isRequest)
function secondDay(meet=false){
  const s=create()
  if(meet)assert.ok(answerInvite(s,'accept'))
  tick(s,1e6)
  tomorrow(s)
  return s
}
function evening(meet=false){
  const s=secondDay(meet)
  tick(s,requestSlot*duration)
  return s
}
test('Просьба не заменяет прогулку, не попадает в постоянный план и учитывает время этапа',()=>{
  const s=create()
  assert.equal(s.social.request,null)
  assert.equal(schedule(s,requestSlot,'help'),false)
  assert.ok(moveBoundary(s,requestSlot,1305))
  tick(s,1e6)
  tomorrow(s)
  const plan=s.plan.slice()
  assert.deepEqual(s.social.request,{id:'alex',story:0})
  assert.match(requestNotice(s),/21:45/)
  assert.equal(intervene(s,'help'),false)
  s.social.pauseRequests=true
  assert.equal(tick(s,1e6),'Просьба о помощи')
  assert.equal(s.i,requestSlot)
  assert.equal(s.elapsed,0)
  assert.notEqual(span(s),duration)
  assert.equal(s.intent,plan[requestSlot])
  assert.equal(tick(s,1e6),undefined)
  assert.ok(s.done)
  assert.equal(s.log.length,11)
  assert.deepEqual(s.plan,plan)
  assert.equal(s.social.request,null)
  assert.equal(intervene(s,'help'),false)
})
test('Вчерашняя встреча меняет выбор Миши. Усталость и стресс снижают приоритет помощи',()=>{
  const alone=evening(),together=evening(true)
  assert.equal(alone.auto,'scroll')
  assert.equal(cost(alone,'help'),1)
  assert.equal(together.auto,'help')
  assert.equal(cost(together,'scroll'),1)
  const tired=secondDay(true)
  tick(tired,8*duration)
  tired.energy=0
  tired.mind.stress=90
  tick(tired,duration)
  const rank=s=>s.ranking.find(r=>r.key==='help')
  assert.ok(rank(tired).state<rank(together).state)
  assert.notEqual(tired.auto,'help')
  assert.ok(rank(together).social>rank(alone).social)
})
test('Сохранение до выбора, вмешательство и возврат ✧ до запуска времени в обе стороны',()=>{
  for(const meet of [false,true]){
    const s=reload(evening(meet))
    const snapshot=structuredClone(s)
    const k=meet?'scroll':'help'
    assert.ok(intervene(s,k))
    assert.equal(s.will,snapshot.will-1)
    assert.equal(s.pending,1)
    assert.deepEqual(reload(s),s)
    assert.ok(intervene(s,s.auto))
    assert.deepEqual(s,snapshot)
    s.will=0
    assert.ok(!intervene(s,k))
    assert.match(requestPanel(s),/disabled/)
    tick(s,1e6)
    assert.ok(s.done)
    assert.equal(result(s).kind,meet?'help':'decline')
    assert.equal(s.will,0)
  }
})
test('Помощь и отказ дают разные итоги и утренние ответы без повторных начислений',()=>{
  const base=evening()
  const lines=[]
  for(const help of [false,true]){
    const s=reload(base)
    if(help)assert.ok(intervene(s,'help'))
    const expected=previewAction(s,s.current)
    tick(s,1450)
    const restored=reload(s)
    tick(restored,1e6)
    tick(s,1e6)
    assert.deepEqual(restored,s)
    const n=result(s)
    assert.equal(n.kind,help?'help':'decline')
    assert.equal(n.gain,help?8:0)
    assert.equal(s.social.friends.alex.points,base.social.friends.alex.points+n.gain)
    assert.equal(s.social.lonely,help?0:base.social.lonely)
    assert.equal(s.log[requestSlot].delta.energy,expected.energy)
    assert.equal(s.log[requestSlot].auto,base.auto)
    assert.equal(s.log[requestSlot].changed,help)
    assert.equal(s.history[0].social.notes.filter(isRequest).length,1)
    assert.equal(statement(s).net,s.money-s.opening.money)
    const done=reload(s)
    tick(s,1e6)
    assert.deepEqual(s,done)
    tomorrow(done)
    tomorrow(s)
    assert.deepEqual(done,s)
    const line=requestReply(n)
    lines.push(line)
    assert.equal(s.social.friends.alex.line,line)
    assert.ok(requestNotice(s).includes(line))
    assert.ok(friendsPage(s).includes(line))
    assert.equal(s.social.notes.filter(isRequest).length,1)
    assert.deepEqual(reload(s),s)
    tick(s,1e6)
    tomorrow(s)
    assert.equal(requestNotice(s),'')
  }
  assert.notEqual(lines[0],lines[1])
})
test('Ровно половины хватает. Цена уже начатого действия не возвращается, двойной награды нет',()=>{
  const s=evening()
  s.will=30
  s.mind.wish='chat'
  s.mind.satisfied=false
  s.social.friends.alex.points=98
  assert.ok(intervene(s,'chat'))
  tick(s,duration/2)
  assert.equal(helpProgress(s),'open')
  const before=s.will
  assert.ok(intervene(s,'help'))
  assert.equal(s.will,before-1)
  tick(s,duration/2)
  assert.equal(s.log[requestSlot].key,'help')
  assert.equal(result(s).gain,2)
  assert.equal(s.log[requestSlot].contacts.length,1)
  assert.equal(s.log[requestSlot].emotion.fulfilled,false)
  assert.equal(s.social.friends.alex.points,100)
  const other=evening()
  intervene(other,'help')
  tick(other,duration/2)
  assert.equal(helpProgress(other),'complete')
  intervene(other,'scroll')
  tick(other,1e6)
  assert.equal(result(other).kind,'help')
})
test('Прерванная помощь не приносит близости. Когда времени уже нет, вмешательство заблокировано',()=>{
  const s=evening()
  intervene(s,'help')
  tick(s,1000)
  intervene(s,'scroll')
  tick(s,duration/2+1)
  assert.equal(helpProgress(s),'late')
  const saved=structuredClone(s)
  assert.ok(!intervene(s,'help'))
  assert.deepEqual(s,saved)
  tick(s,1e6)
  assert.equal(result(s).gain,0)
  assert.match(result(s).line,/не успел/)
})
test('Отказ не считается общением и не продлевает давность контакта',()=>{
  const s=evening()
  s.social.notes=[]
  s.social.friends.alex.last=1
  s.social.lonely=42
  tick(s,1e6)
  assert.equal(result(s).kind,'decline')
  assert.equal(s.social.friends.alex.last,1)
  assert.equal(s.social.lonely,51)
  tomorrow(s)
  assert.equal(s.social.friends.alex.last,1)
})
test('Сохранение 0.11 в день просьбы не получает задним числом выбор или ответ',()=>{
  for(const time of [0,requestSlot*duration+4200,11*duration]){
    const old=secondDay()
    delete old.social.request
    delete old.social.pauseRequests
    delete old.habits.help
    tick(old,time)
    const copy=structuredClone(old)
    const s=reload(old)
    assert.deepEqual(old,copy)
    assert.deepEqual(s.ranking,old.ranking)
    assert.equal(s.social.request,null)
    assert.deepEqual(reload(s),s)
    tick(s,1e6)
    assert.equal(result(s),undefined)
    tomorrow(s)
    assert.equal(requestNotice(s),'')
    while(s.day<8){tick(s,1e6);tomorrow(s)}
    assert.ok(s.social.request)
  }
})
test('Просмотр вариантов и лаборатории не меняет seed, выбор или состояние. События совпадают с игрой',()=>{
  const live=evening()
  const before=structuredClone(live)
  const config={social:live.social,plan:live.plan}
  requestPanel(live)
  friendsPage(live)
  previewAction(live,'help')
  const lab=simulate(config)
  assert.deepEqual(lab,simulate(config))
  assert.deepEqual(live,before)
  const s=create()
  let helped=0
  for(let day=1;day<=30;day++){
    if(day>1)tomorrow(s)
    tick(s,1e6)
    if(result(s)?.kind==='help')helped++
    assert.equal(statement(s).net,s.money-s.opening.money)
  }
  const month=simulate()
  assert.equal(month.requests,5)
  assert.equal(month.helped,helped)
  assert.equal(month.net,s.money-15000)
})
test('Каждый знакомый присылает обе просьбы, у каждой есть два разных продолжения',()=>{
  const s=create()
  for(const id of ['pond','books','stage']){
    s.day=id==='pond'?1:id==='books'?2:3
    socialStage(s,'walk',true,{id,success:true})
  }
  s.day=1
  const stories=new Set()
  for(let i=1;i<=44;i++){
    if(i>1)tomorrow(s)
    const r=s.social.request
    tick(s,1e6)
    if(!r)continue
    assert.ok(Object.hasOwn(people,r.id))
    const n=result(s)
    assert.equal(n.id,r.id)
    assert.equal(n.story,r.story)
    stories.add(requestStory(n).title)
    assert.notEqual(requestReply({...n,kind:'help'}),requestReply({...n,kind:'decline'}))
  }
  assert.equal(stories.size,8)
})
test('Одинаковый seed даёт одинаковый день при ускорении, паузе и загрузке после решения',()=>{
  for(let seed=1;seed<=24;seed++){
    const a=create(seed)
    tick(a,1e6)
    tomorrow(a)
    const b=reload(a)
    b.social.pauseRequests=true
    assert.equal(tick(b,1e6),'Просьба о помощи')
    b.social.pauseRequests=false
    const c=reload(b)
    while(!c.done)tick(c,317)
    tick(a,1e6)
    assert.deepEqual(a,c)
  }
})
