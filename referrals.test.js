import {people,isOut,preferCall} from './social.js'
import {planVisit} from './city.js'
import {pickHobby} from './hobbies.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,tomorrow,intervene,upgradeSave,previewAction,schedule} from './engine.js'
import {newReferrals,networks,nextReferral,morningReferral,referralDate,referralStory} from './referrals.js'
import {gigStatus,offerGig,gigBias} from './gigs.js'
import {setGoal,rankFor} from './career.js'
import {span} from './schedule.js'
import {simulate} from './lab.js'
import {statement} from './economy.js'
import {referralsPage,referralNote} from './referrals-ui.js'
import {gigLabel,gigPanel} from './career-ui.js'

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
function morning(){
  const s=create()
  for(let day=1;day<10;day++){tick(s,1e6);tomorrow(s)}
  return s
}
function evening(){
  const s=morning()
  s.pauseGigs=true
  assert.equal(tick(s,1e6),'Разовый заказ')
  assert.equal(s.i,9)
  assert.equal(s.gig.friend,'alex')
  return s
}
test('На десятое утро приходит первый заказ. Просмотры и отмена решения не меняют состояние',()=>{
  const s=morning()
  const original=structuredClone(s)
  assert.equal(s.referrals.today.title,'Собрать форму заявки на ремонт')
  assert.match(referralNote(s),/Лёха/)
  assert.match(referralsPage(s),/Веб-разработка/)
  assert.deepEqual(original,s)
  const b=evening()
  const before=structuredClone(b)
  assert.equal(b.auto,'scroll')
  assert.equal(previewAction(b,'gig').money,1200)
  assert.match(gigPanel(b),/Веб-разработка · \+2 балла/)
  offerGig(b)
  assert.ok(intervene(b,'gig'))
  const c=reload(b)
  assert.ok(intervene(c,c.auto))
  assert.deepEqual(c,before)
})
test('Проверяются знакомство, близость, ссора, уровень и длительность вечера. Просьба важнее подработки',()=>{
  const s=morning()
  const f=s.social.friends.alex
  assert.equal(nextReferral(s,'sonya'),null)
  assert.equal(nextReferral(s,'__proto__'),null)
  f.points=34
  morningReferral(s)
  assert.equal(s.referrals.today,null)
  f.points=35;f.missedDay=9
  morningReferral(s)
  assert.equal(s.referrals.today,null)
  delete f.missedDay
  s.hobbies.skills.study.earned=[]
  morningReferral(s)
  assert.equal(s.referrals.today,null)
  s.hobbies.skills.study.earned=[8]
  s.social.request={id:'alex',story:0}
  morningReferral(s)
  assert.equal(s.referrals.today,null)
  s.social.request=null
  s.times[10]=s.times[9]+30
  morningReferral(s)
  assert.equal(s.referrals.today,null)
  s.times[10]+=15
  morningReferral(s)
  assert.equal(s.referrals.today.friend,'alex')
})
test('Точная граница в 45 минут, перезагрузка в процессе и однократная выплата денег и баллов',()=>{
  for(const short of [0,1]){
    let s=evening()
    const cash=s.money,skill=s.skill,practice=s.career.progress.freelance.minutes
    assert.ok(intervene(s,'gig'))
    tick(s,span(s)*.75-short)
    assert.equal(gigStatus(s),short?'open':'complete')
    assert.equal(s.skill,skill)
    assert.equal(s.money,cash)
    assert.ok(intervene(s,'scroll'))
    s=reload(s)
    tick(s,span(s)-s.elapsed)
    const g=s.log[9].gig
    assert.equal(g.paid,short?0:1200)
    assert.equal(s.money,cash+g.paid)
    assert.equal(s.skill,skill+(short?0:2))
    assert.equal(s.career.progress.dev.points,short?0:2)
    assert.equal(s.career.progress.freelance.minutes,practice)
    assert.equal(s.career.progress.dev.minutes,0)
    assert.equal(s.referrals.portfolio.length,short?0:1)
    assert.equal(s.referrals.today,null)
    assert.equal(referralDate(s),20)
    assert.equal(gigLabel(g).includes('Веб-разработка'),!short)
    tick(s,1e6)
    const h=s.history[0]
    assert.equal(h.net,h.finance.net)
    assert.equal(h.workday.pay,h.finance.pay)
    assert.equal(h.workday.study,s.skill-s.opening.skill)
    assert.deepEqual(statement(s),h.finance)
    const copy=reload(s)
    tick(copy,1e6)
    assert.deepEqual(copy,s)
    tomorrow(copy)
    assert.equal(referralNote(copy).includes('фотографию'),!short)
    assert.equal(copy.career.target,'freelance')
  }
})
test('Смена цели повышает интерес к подходящей работе. Баллы идут только за указанный курс',()=>{
  const s=evening(),initial=gigBias(s)
  setGoal(s.career,'dev')
  assert.equal(gigBias(s),initial+10)
  setGoal(s.career,'design')
  assert.ok(intervene(s,'gig'))
  tick(s,1e6)
  assert.equal(s.career.progress.design.points,0)
  assert.equal(s.career.progress.dev.points,2)
  assert.equal(s.career.target,'design')
})
test('После отказа заказ может вернуться. Обычные заказы и рекомендации соблюдают разные интервалы',()=>{
  const s=evening()
  tick(s,1e6)
  assert.deepEqual(s.referrals.portfolio,[])
  assert.equal(nextReferral(s,'alex').step,0)
  assert.equal(referralDate(s),20)
  s.history.unshift({day:18,finance:{gig:{title:'Обычный заказ'}}})
  s.log=[]
  assert.equal(referralDate(s),23)
  s.day=22
  morningReferral(s)
  assert.equal(s.referrals.today,null)
  s.day=23
  morningReferral(s)
  assert.equal(s.referrals.today.step,0)
})
test('Два проекта Лёхи открывают вакансию. До подтверждения Миша остаётся на текущей работе',()=>{
  const s=morning()
  for(let d=10;d<=21;d++){
    if(d>10)tomorrow(s)
    if(s.referrals.today){
      s.pauseGigs=true
      tick(s,1e6)
      assert.ok(intervene(s,'gig'))
      s.pauseGigs=false
    }
    tick(s,1e6)
  }
  assert.deepEqual(s.referrals.portfolio.map(r=>r.day),[10,21])
  assert.equal(nextReferral(s,'alex'),null)
  assert.equal(s.career.progress.dev.points,6)
  assert.equal(rankFor(s.career,'dev'),0)
  assert.match(referralsPage(s),/Доступна вакансия · Младший разработчик/)
  const b=reload(s)
  assert.ok(setGoal(b.career,'dev'))
  tomorrow(s);tomorrow(b)
  assert.equal(s.career.job,'freelance')
  assert.equal(b.career.job,'dev')
  assert.equal(b.career.last.change,'hire')
})
test('Все восемь заказов уникальны и достижимы, второй требует успешного первого, 60 близости и второй уровень',()=>{
  const s=morning(),titles=new Set(),replies=new Set()
  for(const [id,net] of Object.entries(networks)){
    s.social.friends[id]={...s.social.friends.alex,points:60}
    const skill=s.hobbies.skills[net.interest]
    skill.earned=[1]
    const first=nextReferral(s,id)
    assert.equal(first.step,0)
    s.referrals.portfolio.push({friend:id,step:0})
    assert.equal(nextReferral(s,id).ready,false)
    skill.earned=[1,6]
    s.social.friends[id].points=59
    assert.equal(nextReferral(s,id).ready,false)
    s.social.friends[id].points=60
    const second=nextReferral(s,id)
    assert.ok(second.ready)
    assert.equal(second.minutes,60)
    for(const item of [first,second]){
      titles.add(item.title)
      replies.add(referralStory(item)[2])
    }
    s.referrals.portfolio.push({friend:id,step:1})
    assert.equal(nextReferral(s,id),null)
  }
  assert.equal(titles.size,8)
  assert.equal(replies.size,8)
})
test('Обновление V0.22 не добавляет новый заказ задним числом и не меняет текущее решение',()=>{
  const s=morning()
  delete s.referrals
  const original=structuredClone(s)
  const b=reload(s)
  assert.deepEqual(s,original)
  assert.deepEqual(b.referrals,newReferrals())
  assert.deepEqual(b.ranking,s.ranking)
  tick(b,1e6)
  assert.equal(b.log[9].gig?.friend,undefined)
  assert.equal(b.career.progress.dev.points,0)
})
test('Лаборатория сохраняет портфолио и правильно разделяет общий доход, подработки и рекомендации',()=>{
  const s=create()
  const config={days:365,referrals:s.referrals}
  const before=structuredClone(s)
  const result=simulate(config)
  assert.deepEqual(s,before)
  let last=0,count=0,paid=0,total=0,points=0
  for(let day=1;day<=365;day++){
    if(day>1)tomorrow(s)
    tick(s,1e6)
    const h=s.history[0],g=h.finance.gig
    assert.equal(h.finance.net,h.net)
    if(!g?.friend)continue
    assert.ok(day-last>=10)
    last=day;count++
    if(g.paid){paid++;total+=g.paid;points+=g.points}
  }
  assert.ok(paid>0)
  assert.equal(result.recommended,count)
  assert.equal(result.contracts,paid)
  assert.equal(result.referralPay,total)
  assert.equal(result.courseBonus,points)
  assert.ok(result.gigPay>=total)
  assert.equal(s.referrals.portfolio.length,paid)
  assert.equal(result.net,s.money-15000)
})

test('Восемь работ можно собрать обычными игровыми действиями. Портфолио не теряется при смене дней',()=>{
  let s=create()
  schedule(s,8,'walk')
  let attempts=0
  for(let d=1;d<=365;d++){
    if(d>1)tomorrow(s)
    const visitor=Object.keys(people).filter(k=>isOut(k,d)).sort((a,b)=>(s.social.friends[a]?.points||0)-(s.social.friends[b]?.points||0))[0]
    if(visitor)planVisit(s,people[visitor].place)
    const caller=Object.keys(s.social.friends).sort((a,b)=>s.social.friends[a].points-s.social.friends[b].points)[0]
    preferCall(s,caller)
    schedule(s,2,d%2?'study':'book')
    pickHobby(s,d%2?'sport':'study')
    while(!s.done){
      if(s.gig?.friend){attempts++;intervene(s,'gig')}
      else if(!s.referrals.today||s.will>6)intervene(s,s.intent)
      tick(s,span(s))
    }
    if(d%10===0)s=reload(s)
    if(s.referrals.portfolio.length===8)break
  }
  assert.ok(attempts>=8)
  assert.equal(s.referrals.portfolio.length,8)
  assert.equal(new Set(s.referrals.portfolio.map(r=>r.friend+'-'+r.step)).size,8)
  assert.equal(s.referrals.portfolio.reduce((n,r)=>n+r.price,0),12600)
  assert.equal(s.referrals.portfolio.reduce((n,r)=>n+r.points,0),24)
  const after=reload(s)
  assert.match(referralsPage(after),/Все заказы выполнены/)
  assert.equal(simulate({days:90,social:after.social,hobbies:after.hobbies,referrals:after.referrals}).recommended,0)
})
