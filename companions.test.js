import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,tomorrow,intervene,upgradeSave} from './engine.js'
import {destinations,scheduleExcursion,syncExcursion} from './excursions.js'
import {companionBlock,inviteCompanion,favoriteTrip,tripGain,sharedMemory} from './companions.js'
import {excursionPage,excursionPanel} from './excursions-ui.js'
import {people,answerInvite} from './social.js'
import {friendsPage,contactLabel} from './social-ui.js'
import {span} from './schedule.js'
import {reserved} from './economy.js'
import {simulate} from './lab.js'

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
function morning(){
  const s=create()
  s.timeOff.fiveDays=true
  s.trips.pause=true
  for(let n=1;n<6;n++){tick(s,1e6);tomorrow(s)}
  return s
}
function plan(route='lake'){
  const s=morning()
  assert.ok(scheduleExcursion(s,route,6))
  assert.ok(inviteCompanion(s,'alex'))
  return s
}
function leave(s){
  assert.equal(tick(s,1e6),'Поездка за город')
  assert.ok(intervene(s,'excursion'))
}
test('Спутник нужен только для совместной поездки. Проверяются дружба, ссора и календарь',()=>{
  const s=morning(),a=s.social.friends.alex
  assert.equal(inviteCompanion(s,'alex'),false)
  assert.ok(scheduleExcursion(s,'mill',6))
  assert.equal(inviteCompanion(s,'tim'),false)
  assert.equal(inviteCompanion(s,'__proto__'),false)
  a.points=34
  assert.match(companionBlock(s,'alex',6),/34\/35/)
  assert.equal(inviteCompanion(s,'alex'),false)
  a.points=35
  a.missedDay=5
  assert.equal(inviteCompanion(s,'alex'),false)
  delete a.missedDay
  assert.ok(inviteCompanion(s,'alex'))
  assert.ok(!inviteCompanion(s,'vika'))
  assert.equal(s.trips.booking.friend,'alex')
  assert.ok(inviteCompanion(s,null))
  assert.deepEqual(s.trips.booking,{id:'mill',day:6})
  assert.ok(inviteCompanion(s,'alex'))
  assert.ok(scheduleExcursion(s,'lake',7))
  assert.equal(inviteCompanion(s,'alex'),false)
  assert.match(excursionPage(s),/Свободные дни/)
  s.timeOff.fiveDays=false
  syncExcursion(s)
  assert.equal(s.trips.booking,null)
})
test('На озере с Лёхой один билет и одна встреча. Утренний ответ не меняет баланс и отношения',()=>{
  let s=reload(plan())
  leave(s)
  const cash=s.money,lonely=s.social.lonely
  const before=structuredClone(s.social.friends.alex)
  tick(s,span(s)/2)
  assert.deepEqual(s.social.friends.alex,before)
  assert.equal(s.money,cash-420)
  s=reload(s)
  assert.match(excursionPanel(s),/Лёха/)
  tick(s,span(s)/2)
  assert.equal(s.money,cash-420)
  const r=s.log[5]
  assert.equal(r.contacts.length,1)
  assert.match(contactLabel(r.contacts[0]),/Вместе за город/)
  assert.equal(r.contacts[0].gain,12)
  assert.equal(s.social.friends.alex.meetings,before.meetings+1)
  assert.equal(s.social.lonely,Math.max(0,lonely-22))
  assert.match(r.excursion.story,/лодке/)
  assert.deepEqual(s.social.friends.alex.outings,{lake:1})
  assert.match(friendsPage(s),/Поездок вместе · 1/)
  tick(s,1e6)
  const h=s.history[0]
  assert.equal(h.net,h.finance.net)
  assert.equal(h.finance.excursion,420)
  assert.ok(!excursionPage(s).includes(h.excursion.reply))
  tomorrow(s)
  const next=reload(s)
  const copy=structuredClone(next)
  assert.ok(excursionPanel(next).includes(h.excursion.reply))
  assert.ok(excursionPage(next).includes(h.excursion.reply))
  assert.deepEqual(next,copy)
  tick(next,span(next))
  assert.ok(!excursionPanel(next).includes(h.excursion.reply))
})
test('Если дружба прервалась до отъезда, Миша может отправиться один',()=>{
  const s=plan()
  s.social.friends.alex.missedDay=6
  leave(s)
  assert.match(excursionPanel(s),/помириться/)
  tick(s,span(s))
  assert.equal(s.log[5].excursion.friend,undefined)
  assert.equal(s.log[5].excursion.story,destinations.lake.stories[0])
  assert.equal(s.log[5].contacts.length,0)
  assert.equal(s.social.friends.alex.missedDay,6)
})
test('Отказ Миши и нехватка денег не дают встречи, штрафа или утреннего сообщения',()=>{
  for(const refuse of [true,false]){
    const s=plan()
    leave(s)
    if(refuse)assert.ok(intervene(s,'rest'))
    else s.money=reserved(s)+419
    const before=structuredClone(s.social.friends.alex),cash=s.money
    tick(s,span(s))
    assert.equal(s.money,cash)
    assert.deepEqual(s.social.friends.alex,before)
    assert.equal(s.log[5].contacts.length,0)
    assert.equal(s.log[5].excursion.reply,undefined)
    tick(s,1e6)
    tomorrow(s)
    assert.doesNotMatch(excursionPanel(s),/postcard/)
  }
})
test('Встреча за городом учитывает важную дату один раз и не заменяет вечернее приглашение',()=>{
  const s=plan('rocks')
  s.social.occasion={id:'alex',type:'birthday'}
  s.social.invite={id:'alex',status:'open',added:false}
  assert.ok(answerInvite(s,'accept'))
  while(s.i<5){
    if(s.current==='chat')assert.ok(intervene(s,'rest')||intervene(s,'book'))
    tick(s,span(s))
  }
  assert.ok(intervene(s,'excursion'))
  tick(s,span(s))
  const contact=s.log[5].contacts[0]
  assert.equal(contact.gain,8+4)
  assert.equal(contact.occasion,'День рождения')
  assert.equal(s.social.invite.status,'accepted')
  assert.equal(s.city.once,'park')
  while(s.i<8)tick(s,span(s))
  assert.ok(intervene(s,'walk'))
  tick(s,1e6)
  assert.equal(s.social.invite.status,'met')
  assert.equal(s.history[0].social.notes.filter(n=>n.occasion).length,1)
  assert.equal(s.history[0].finance.excursion,680)
})
test('Для каждого из четырёх друзей есть любимый маршрут и два воспоминания на каждом направлении',()=>{
  const s=create(),stories=new Set(),replies=new Set()
  for(const id of Object.keys(people)){
    s.social.friends[id]={}
    for(const route of Object.keys(destinations)){
      const q={friend:id,id:route}
      const a=sharedMemory(s,q),b=sharedMemory(s,q)
      assert.deepEqual(sharedMemory(s,q),a)
      assert.equal(a.gain,tripGain(id,route))
      assert.equal(a.gain,favoriteTrip(id)===route?12:8)
      for(const m of [a,b]){stories.add(m.story);replies.add(m.reply)}
    }
  }
  assert.equal(stories.size,32)
  assert.equal(replies.size,32)
})
test('После общей поездки первая одиночная история не пропускается. Сохранение 0.20 остаётся одиночным',()=>{
  let s=plan()
  leave(s)
  tick(s,1e6)
  tomorrow(s)
  assert.ok(scheduleExcursion(s,'lake',7))
  s=reload(s)
  assert.deepEqual(s.trips.booking,{id:'lake',day:7})
  leave(s)
  tick(s,1e6)
  assert.equal(s.history[0].excursion.story,destinations.lake.stories[0])
  assert.equal(s.trips.visits.lake,2)
})
test('Лаборатория использует общий свободный день, учитывает один билет и не меняет исходные связи',()=>{
  const s=create()
  s.timeOff.fiveDays=true
  const original=structuredClone(s)
  const config={days:7,tripId:'lake',tripFriend:'alex',timeOff:s.timeOff,social:s.social,guide:true}
  const result=simulate(config)
  assert.equal(result.tripCost,420)
  assert.equal(result.sharedTrips,1)
  assert.equal(result.excursions,1)
  assert.deepEqual(result,simulate(config))
  assert.equal(simulate({...config,tripFriend:'tim'}).sharedTrips,0)
  assert.deepEqual(s,original)
})
test('Год выходных с друзьями. Расходы сходятся, встречи не дублируются, воспоминания переживают загрузку',()=>{
  let s=create(),shared=0
  s.timeOff.fiveDays=true
  for(let day=1;day<=365;day++){
    if(day>1)tomorrow(s)
    if(s.timeOff.today){
      const id=Object.keys(destinations)[day%4]
      assert.ok(scheduleExcursion(s,id,day))
      const who=Object.keys(s.social.friends).find(k=>!companionBlock(s,k,day))
      if(who)assert.ok(inviteCompanion(s,who))
    }
    tick(s,1e6)
    const h=s.history[0],q=h.excursion
    assert.equal(h.net,h.finance.net)
    const outings=h.social.notes.filter(n=>n.outing)
    assert.equal(outings.length,Number(!!(q?.paid&&q.friend)))
    if(q?.paid){
      assert.ok(q.story)
      assert.equal(q.paid,destinations[q.id].price)
      if(q.friend){shared++;assert.ok(q.reply)}
    }
    if(day%30===0)s=reload(s)
  }
  assert.ok(shared>0)
  const counts=Object.values(s.social.friends).flatMap(f=>Object.values(f.outings||{}))
  assert.equal(shared,counts.reduce((sum,n)=>sum+n,0))
})
