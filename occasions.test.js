import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,tomorrow,intervene,upgradeSave,duration,leaveNow} from './engine.js'
import {ageAt,nextBirthday,startOccasion,occasionTitle,occasionAfter,pendingOccasion} from './occasions.js'
import {nextCaller,preferCall,socialStage,people} from './social.js'
import {occasionPanel,friendsPage} from './social-ui.js'
import {simulate} from './lab.js'

function morning(day){
  const s=create()
  while(s.day<day){tick(s,1e6);tomorrow(s)}
  return s
}
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
test('В календаре только знакомые. Возраст меняется раз в 365 дней',()=>{
  for(const [id,p] of Object.entries(people)){
    const first=nextBirthday(id,1)
    assert.equal(ageAt(id,p.age,first-1),p.age)
    assert.equal(ageAt(id,p.age,first),p.age+1)
    assert.equal(ageAt(id,p.age,first+364),p.age+1)
    assert.equal(ageAt(id,p.age,first+365),p.age+2)
    assert.equal(nextBirthday(id,first+1),first+365)
    const s=create()
    s.day=first+365
    startOccasion(s)
    if(id!=='alex')assert.equal(s.social.occasion,null)
    s.social.friends[id]={...s.social.friends.alex}
    startOccasion(s)
    assert.deepEqual(s.social.occasion,{id,type:'birthday'})
    assert.match(friendsPage(s),/День рождения · сегодня/)
  }
})
test('Автопауза и сохранение на середине поздравления. Только одно начисление за день',()=>{
  const s=morning(11)
  s.social.pauseOccasion=true
  assert.equal(tick(s,1e6),'Важный день у друга')
  const before=structuredClone(s)
  assert.match(occasionPanel(s),/Поздравить/)
  friendsPage(s)
  assert.deepEqual(s,before)
  assert.ok(intervene(s,'chat'))
  tick(s,duration/2)
  const copy=reload(s)
  for(const x of [s,copy]){
    const old=x.social.friends.alex.points
    tick(x,duration/2)
    assert.equal(x.social.occasion.via,'text')
    assert.equal(x.social.friends.alex.points,old+6)
    assert.equal(x.log[2].contacts[0].occasion,'День рождения')
    assert.equal(pendingOccasion(x),null)
    tick(x,3*duration)
    preferCall(x,'alex')
    assert.ok(intervene(x,'chat'))
    tick(x,duration)
    assert.equal(x.log[6].contacts[0].gain,0)
    tick(x,1e6)
    assert.equal(x.history[0].social.notes.filter(n=>n.occasion).length,1)
    assert.equal(x.history[0].social.occasion.via,'text')
  }
  assert.deepEqual(s,copy)
})
test('Короткое сообщение не засчитывается. Успешная встреча позволяет поздравить лично без покупки',()=>{
  const s=morning(11)
  tick(s,2*duration)
  assert.ok(intervene(s,'chat'))
  tick(s,1000)
  assert.ok(intervene(s,'rest'))
  tick(s,duration-1000)
  assert.ok(pendingOccasion(s))
  tick(s,3*duration)
  assert.ok(intervene(s,'rest'))
  tick(s,duration*2)
  assert.ok(leaveNow(s,'park'))
  const cash=s.money
  if(s.social.gift)s.social.gift.wanted=false
  tick(s,duration)
  assert.equal(s.money,cash)
  assert.equal(s.social.occasion.via,'meet')
  assert.equal(s.log[8].contacts.find(n=>n.occasion).id,'alex')
})
test('Выбранный собеседник и ссора приоритетнее события. Извинение не заменяет поздравление',()=>{
  const s=morning(11)
  s.i=2
  s.social.friends.vika={...s.social.friends.alex}
  preferCall(s,'vika')
  assert.equal(nextCaller(s),'vika')
  socialStage(s,'chat',true,null)
  assert.ok(pendingOccasion(s))
  s.social.friends.alex.missedDay=10
  assert.equal(pendingOccasion(s),null)
  s.social.caller=nextCaller(s)
  const [n]=socialStage(s,'chat',true,null)
  assert.ok(n.reconciled)
  assert.equal(n.gain,0)
  assert.ok(pendingOccasion(s))
  s.i=6
  const [later]=socialStage(s,'chat',true,null)
  assert.ok(later.occasion)
  assert.equal(s.social.occasion.via,'call')
})
test('Четыре истории открываются однократно и дают разные продолжения на следующее утро',()=>{
  const titles=new Set(),endings=new Set()
  for(const id of Object.keys(people)){
    const s=create()
    s.day=15
    s.social.friends={[id]:{...s.social.friends.alex,calls:3}}
    startOccasion(s)
    const e=s.social.occasion
    assert.equal(e.id,id)
    titles.add(occasionTitle(e))
    endings.add(occasionAfter(e))
    s.day++
    s.history=[{day:15,social:{occasion:e}}]
    startOccasion(s)
    assert.equal(s.social.occasion,null)
    assert.ok(occasionPanel(s).includes(occasionAfter(e)))
    s.day+=5
    startOccasion(s)
    assert.equal(s.social.occasion,null)
  }
  assert.equal(titles.size,4)
  assert.equal(endings.size,4)
})
test('Пропуск без отдельного штрафа, возраст и события не начисляются повторно после загрузки',()=>{
  const s=morning(11),copy=structuredClone(s)
  delete copy.social.occasion
  tick(s,1e6)
  tick(copy,1e6)
  assert.equal(s.social.occasion.via,undefined)
  assert.equal(s.social.friends.alex.points,copy.social.friends.alex.points)
  assert.equal(reload(s).history[0].social.occasion.id,'alex')
  assert.equal(occasionPanel(reload(copy)), '')
  tomorrow(copy)
  assert.equal(copy.social.occasion,null)
})
test('Лаборатория повторяет автономный год, просмотр не меняет состояние игры',()=>{
  const s=create()
  let count=0,marked=0
  for(let i=0;i<365;i++){
    if(i)tomorrow(s)
    tick(s,1e6)
    if(s.social.occasion)count++
    if(s.social.occasion?.via)marked++
  }
  const result=simulate({days:365})
  assert.ok(marked>0&&marked<=count)
  assert.equal(result.occasions,count)
  assert.equal(result.celebrated,marked)
  const before=structuredClone(s)
  simulate({social:s.social})
  assert.deepEqual(s,before)
})
test('Поддержка и ссора за один вечер сохраняются в итогах вместе. Ответ наутро зависит от участия',async()=>{
  const {socialRecap}=await import('./social-ui.js')
  const s=morning(15)
  tick(s,1e6)
  const e=s.history[0].social.occasion
  assert.equal(e.via,'call')
  const recap=socialRecap(s)
  assert.match(recap,/Ссора/)
  assert.ok(recap.includes(e.reply))
  assert.notEqual(occasionAfter(e),occasionAfter({...e,via:null}))
  tomorrow(s)
  assert.ok(occasionPanel(s).includes(occasionAfter(e)))
})
