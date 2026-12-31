import test from 'node:test'
import assert from 'node:assert/strict'
import {create,tick,tomorrow,intervene,schedule,cost,upgradeSave,previewAction,duration} from './engine.js'
import {gigStatus,offerGig,gigBias} from './gigs.js'
import {statement} from './economy.js'
import {simulate} from './lab.js'
import {professions} from './career.js'
import {gigPanel} from './career-ui.js'

function morning(){
  const s=create()
  for(let i=0;i<4;i++){tick(s,1e6);tomorrow(s)}
  return s
}
function evening(){
  const s=morning()
  s.pauseGigs=true
  assert.equal(tick(s,1e6),'Разовый заказ')
  assert.equal(s.i,9)
  assert.equal(s.elapsed,0)
  return s
}
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)))
test('Предложение фиксируется один раз. Просмотр и отмена не расходуют seed и ✧',()=>{
  const s=evening(),before=structuredClone(s)
  assert.equal(s.gig.price,700)
  assert.equal(s.gig.minutes,45)
  assert.equal(cost(s,'gig'),1)
  assert.equal(schedule(s,9,'gig'),false)
  assert.equal(previewAction(s,'gig').money,700)
  gigPanel(s)
  offerGig(s)
  assert.ok(intervene(s,'gig'))
  const copy=reload(s)
  assert.ok(intervene(copy,copy.auto))
  assert.deepEqual(copy,before)
  copy.will=0
  assert.equal(intervene(copy,'gig'),false)
  tick(copy,1e6)
  assert.ok(copy.done)
  assert.equal(copy.history[0].finance.gig.paid,0)
})
test('Ровно 45 минут оплачиваются один раз после завершения этапа. Неполный заказ не оплачивается',()=>{
  for(const short of [0,1]){
    const s=evening()
    const cash=s.money
    const practice=s.career.progress.freelance.minutes
    intervene(s,'gig')
    tick(s,duration*.75-short)
    assert.equal(gigStatus(s),short?'open':'complete')
    assert.equal(s.money,cash)
    intervene(s,'scroll')
    const copy=reload(s)
    tick(copy,duration*.25+short)
    const amount=short?0:700
    assert.equal(copy.money,cash+amount)
    assert.equal(copy.log[9].gig.paid,amount)
    assert.equal(copy.log[9].gig.spent,short?44:45)
    assert.equal(copy.career.progress.freelance.minutes,practice)
    assert.equal(copy.gig,null)
    tick(copy,1e6)
    const h=copy.history[0]
    assert.equal(h.finance.pay,h.workday.pay)
    assert.equal(h.finance.net,copy.money-copy.opening.money)
    assert.deepEqual(statement(copy),h.finance)
    const done=reload(copy)
    tick(done,1e6)
    assert.deepEqual(done,copy)
  }
})
test('Перерыв учитывается по фактической длительности, пропущенный срок блокирует оплату и вмешательство',()=>{
  const s=evening()
  tick(s,duration/4)
  assert.equal(gigStatus(s),'open')
  const late=reload(s)
  tick(late,1)
  assert.equal(gigStatus(late),'late')
  const saved=structuredClone(late)
  assert.ok(!intervene(late,'gig'))
  assert.deepEqual(late,saved)
  intervene(s,'gig')
  tick(s,1e6)
  assert.equal(s.log[9].gig.paid,700)
  const b=evening()
  intervene(b,'gig')
  tick(b,duration*.5)
  intervene(b,'scroll')
  tick(b,duration*.25)
  intervene(b,'gig')
  tick(b,1e6)
  assert.equal(b.log[9].gig.paid,700)
})
test('Заказ зависит от профессии и нагрузки. Короткие вечера и просьбы друзей исключены',()=>{
  const s=evening(),titles=new Set()
  s.seed=673202356
  for(const job of Object.keys(professions)){
    s.gig=null
    s.career.job=job
    offerGig(s)
    titles.add(s.gig.title)
  }
  assert.equal(titles.size,4)
  const usual=gigBias(s)
  s.recovery.level=4
  assert.ok(gigBias(s)<usual)
  s.gig=null
  s.social.request={id:'alex',story:0}
  offerGig(s)
  assert.equal(s.gig,null)
  s.social.request=null
  s.times[10]=s.times[9]+30
  offerGig(s)
  assert.equal(s.gig,null)
})
test('Перенос из 0.15 не добавляет предложение в начатый день',()=>{
  const s=morning()
  delete s.gig
  delete s.habits.gig
  const saved=reload(s)
  tick(saved,1e6)
  assert.equal(saved.log[9].gig,null)
  tomorrow(saved)
  assert.equal(saved.gig,null)
})
test('За год нет наложений, все гонорары совпадают с выпиской и лабораторией',()=>{
  let s=create(),last=0,gigs=0,gigPay=0
  for(let d=1;d<=365;d++){
    if(d>1)tomorrow(s)
    tick(s,1e6)
    const f=statement(s)
    assert.equal(f.net,s.money-s.opening.money)
    if(!f.gig)continue
    assert.ok(d-last>=5)
    last=d
    assert.equal(s.log[9].contacts.some(n=>n.story!=null),false)
    if(f.gig.paid){gigs++;gigPay+=f.gig.paid}
  }
  assert.ok(gigPay>0)
  const r=simulate({days:365})
  assert.equal(r.gigPay,gigPay)
  assert.equal(r.gigs,gigs)
  assert.equal(r.net,s.money-15000)
})
