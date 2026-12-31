import {referralsPage,referralNote,courseCredit} from './referrals-ui.js'
let referralBack=5
import {pickHobby,interests} from './hobbies.js'
import {hobbiesPage,hobbyNotice,hobbyLink,hobbyHistory,hobbyLog} from './hobbies-ui.js'
let hobbyBack=2,selectedHobby=null
import {inviteCompanion} from './companions.js'
import {excursionLabel,excursionStatus,excursionLink,excursionPage,excursionPanel} from './excursions-ui.js'
import {destinations,scheduleExcursion,syncExcursion} from './excursions.js'
let tripBack=1,selectedTripDay=null
import {coldRisk,restShift} from './recovery.js'
import {timeOffNotice,weekPanel,offLabel} from './time-off-ui.js'
import {dayBlock,freeBlock,upcomingDays,offOptions,bookLeave,planFreeBlock} from './time-off.js'
import {stageOptions,plannedActivity} from './engine.js'
import {lifeCard,lifeSheet} from './life-ui.js'
import {fxHome,moveQuote,bookMove,cancelMove} from './housing.js'
import {housingPage,moveSheet,moveNotice} from './housing-ui.js'
let housingBack=4,ownMode=false,pendingMove=null
import {toggleGift} from './gifts.js'
import {activeRequest,helpProgress} from './requests.js'
import {occasionPanel,occasionPause,occasionHistory,giftPanel,giftPause,giftHistory,conflictNotice,conflictHistory,requestPause,requestPanel,requestNotice,requestHistory,friendsPage,socialLink,socialRecap,contactLabel} from './social-ui.js'
import {canApologize,people,available,answerInvite,preferCall} from './social.js'
let friendsPrevious=0
import {cityChip,cityThought,travelStatus,cityPage,walkNote} from './city-ui.js'
import {places,canLeave,planVisit} from './city.js'
import {leaveNow} from './engine.js'
let cityPrevious=0
import {toggleMishap,basketOffer,buyBasket,setLimit,toggleTreat,statement} from './economy.js'
import {mishapPause,mishapPanel,incidentLabel,foodSupply,basketSheet,marketReceipts,budgetPage,treatPanel,expenseRows} from './economy-ui.js'
let pendingBasket=null
import {professions,setGoal,topic,isShift,nextPosition} from './career.js'
import {gigStatus} from './gigs.js'
import {gigPanel,gigLabel,careersPage,careerLink,vacancy,jobTitle,jobEvent} from './career-ui.js'
import {offer,transact,goods} from './home.js'
import {planCleaning} from './engine.js'
import {homeView,itemSheet,homeGuide} from './home-ui.js'
import {remember} from './psyche.js'
import {dish,condition} from './physiology.js'
import {previewAction,wishSlot,toggleReminder,previewNight,upgradeSave,create,cap,slots,activities,intervene,schedule,tick,tomorrow,cost,effects,gains} from './engine.js'
import {nowAt,stamp,span,end,lengthAt,moveBoundary,clockLimits} from './schedule.js'
import {quality,effortName,pauseReason} from './behavior.js'
import {simulate} from './lab.js'
let previousTab=0, homeRoom='bed', pendingPurchase=null
const icons={
  house:'M2 11 12 3l10 8m-18-1v11h6v-7h4v7h6V10',
  heart:'M20.8 4.7a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l8.8 8.6 8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  plan:'M5 5h14q2 0 2 2v13H3V7q0-2 2-2M7 3v4m10-4v4M3 10h18M7 14h3m4 0h3M7 17h3',
  user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 1 1 16 0',
  log:'M5 3h14v18H5zM3 7h4m-4 5h4m-4 5h4M10 8h5m-5 4h5',
  will:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
  energy:'M14 2L4 14h7l-1 8 10-12h-7z',
  mood:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 5 8 0M9 9v1m6-1v1',
  play:'M6 3l14 9-14 9z',pause:'M5 4h4v16H5zM15 4h4v16h-4z',
  check:'M4 12l5 5L20 6', info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.5'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`
const $=q=>document.querySelector(q)
const name=k=>activities[k][0]
const rub=n=>n.toLocaleString('ru-RU')+' ₽'
const sign=n=>n>0?'+'+n:String(n)
const row=(a,b)=>`<div class="row"><span>${a}</span><span>${b}</span></div>`
const tabs=[['sun','Сегодня'],['plan','План'],['user','Герой'],['log','Журнал'],['house','Дом']]
const key='lifeline-0.23'
const modes=[['','Выкл.'],['drift','Отвлечения'],['plan','Все отклонения']]
let stopped=''
let s=create(), tab=0, playing=false, speed=1, resume=false
try {
  const data=JSON.parse(localStorage.getItem(key)??localStorage.getItem('lifeline-0.22')??localStorage.getItem('lifeline-0.21')??localStorage.getItem('lifeline-0.20')??localStorage.getItem('lifeline-0.19')??localStorage.getItem('lifeline-0.18')??localStorage.getItem('lifeline-0.17')??localStorage.getItem('lifeline-0.16')??localStorage.getItem('lifeline-0.15')??localStorage.getItem('lifeline-0.14')??localStorage.getItem('lifeline-0.13')??localStorage.getItem('lifeline-0.12')??localStorage.getItem("lifeline-0.11")??localStorage.getItem("lifeline-0.10")??localStorage.getItem("lifeline-0.9")??localStorage.getItem("lifeline-0.8")??localStorage.getItem("lifeline-0.7")??localStorage.getItem("lifeline-0.6")??localStorage.getItem("lifeline-0.5")??localStorage.getItem("lifeline-0.4")??localStorage.getItem("lifeline-0.3")??localStorage.getItem("lifeline-0.2"))
  if(data && data.plan?.length===slots.length && data.ranking) s=upgradeSave(data)
} catch { $('#warning').hidden=false }
function save(){
  try {localStorage.setItem(key,JSON.stringify(s))}
  catch {$('#warning').hidden=false}
}
function metric(iconName,label,value,limit,color) {
  return `<div class="metric" style="--color:${color}"><small>${label}</small>
    <b>${icon(iconName)} ${value}${limit!==100?'<small>/ '+limit+'</small>':''}</b>
    <div class="track"><i style="width:${100*value/limit}%"></i></div></div>`
}
function stats(){
  return `<button class="group" data-act="stats">
    ${metric('will','Самосознание',s.will,cap(s),'#82ebc7')}
    ${metric('energy','Энергия',s.energy,100,'#ffbc86')}
    ${metric('mood','Настроение',s.mood,100,'#b8afff')}</button>`
}
const hours=n=>[Math.floor(n/60)?Math.floor(n/60)+' ч':'',n%60?n%60+' мин':''].filter(Boolean).join(' ')||'0 мин'
const weight=g=>(g/1000).toFixed(1).replace('.',',')+' кг'
function recoveryCard(){
  const {level,cooldown}=s.recovery
  if(!level&&cooldown!==7)return ''
  const next=previewNight(s).recovery
  const title=level?'Простуда · '+level+'/4':'Миша выздоровел'
  const detail=!level?'Силы вернулись. Снова обычный режим.':s.done?
    (next.level?'К утру останется '+next.level+' из 4':'К утру пройдёт'):
    s.timeOff.today?'Сегодня без смен. Каждый час отдыха помогает восстановиться.':restShift(s)?'Можно отдохнуть вместо работы. За отдых нет оплаты и стажа.':'Вместо работы можно выбрать отдых. Каждый час помогает восстановиться.'
  return `<button class="mindLink" data-act="health"><b>${title} ›</b><span>${detail}</span></button>`
}
function recoveryDetails(){
  const r=s.recovery,n=previewNight(s)
  if(!r.level)return `<h3>${r.cooldown===7?'Миша выздоровел':'Простуды нет'}</h3>
    <p class="note">${r.cooldown?'Утренних проверок без риска · '+r.cooldown:'Риск на завтра · '+coldRisk(s,n)+'%. В игре риск растёт из-за недосыпа, пропусков еды и стресса.'}</p>`
  return `<h3>Простуда · ${r.level}/4</h3>
    ${row('Утренняя энергия','−'+5*r.level)}
    ${row('Отдых за завершённые этапы',hours(Math.floor(r.rest)))}
    ${row(s.done?'К утру':'Если лечь по плану',n.recovery.level?n.recovery.level+'/4':'Пройдёт')}
    <p class="note">Каждую ночь простуда слабеет на 1. Сон от 7 часов с учётом качества даёт ещё 1. Каждый час занятия «Отдохнуть» даёт 1, максимум 2 за день. Можно пропустить часть смены, сохранив оплату за отработанное время.</p>`
}
function physicalNote(){
  if(s.recovery.level)return 'Простуда · '+s.recovery.level+'/4'
  const {hungry,sleepy,sore}=condition(s.vitals)
  if(hungry)return 'Голод отвлекает'
  if(sleepy)return 'Не выспался'
  if(sore)return 'Мышцы устали'
  if(!s.i)return 'Спал '+hours(s.vitals.night)
  return s.vitals.satiety>=65?'Сыт':'Самочувствие'
}
function bodyCard(){
  const v=s.vitals
  return `<button class="bodyCard" data-act="health">
    <span><b>${hours(v.night)}</b>Сон</span>
    <span><b>${v.satiety}%</b>Сытость</span>
    <span><b>${100-v.load}%</b>Готовность</span>
    <span><b>${weight(v.grams)}</b>Вес</span></button>`
}
function weightTrend(){
  const records=s.history.filter(h=>h.nutrition).slice().reverse()
  if(!records.length)return '<p class="note">Первая отметка появится вечером.</p>'
  const w=records.map(h=>h.nutrition.grams)
  w.unshift(w[0]-records[0].nutrition.change)
  const min=Math.min(...w),diff=Math.max(200,Math.max(...w)-min)
  const points=w.map((g,i)=>[6+268*i/(w.length-1),66-(g-min)*58/diff])
  return `<div class="sub"><span>До · ${weight(w[0])}</span><span>${sign(w.at(-1)-w[0])} г</span><span>Сейчас · ${weight(w.at(-1))}</span></div>
    <svg class="trend" viewBox="0 0 280 74" role="img" aria-label="Вес Миши по дням">
    <path d="M6 8H274M6 37H274M6 66H274" stroke="#304246" stroke-width="1"/>
    <polyline points="${points.map(p=>p.join(',')).join(' ')}"/>${points.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="2.3" fill="currentColor"/>`).join('')}</svg>
    <div class="sub">${records.length===1?'День '+records[0].day:'Дни '+records[0].day+'–'+records.at(-1).day} · ${records.length} из 14</div>`
}
function health(){
  const v=s.vitals
  const food=s.log.map((r,i)=>{
    if(!r.stage)return ''
    if(r.stage.missed)return row(slots[i][1],'Пропущен')
    return r.stage.meals.map(m=>row(m.title,m.kcal+' ккал')).join('')
  }).join('')
  return `<h2>Самочувствие Миши</h2>${recoveryDetails()}
    <h3>Сон и восстановление</h3>
    ${row('Прошлая ночь',hours(v.night))}${row('Качество сна',v.quality+'%')}${v.nap?row('Доспал утром',hours(v.nap)):''}
    ${row('Накопленный недосып',hours(v.debt))}${row('Готовность мышц',100-v.load+'%')}
    <p class="note">От часа недосыпа Миша чаще отвлекается. За каждые 60 минут долга утром теряет 1 ✧, до 3 ✧. Сон и отдых помогают восстановиться. При готовности 45% и ниже тренировки дают меньше формы.</p>
    <h3>Питание за сегодня</h3>${food||'<p class="note">Миша пока не ел.</p>'}
    ${row('Сытость',v.satiety+'%')}${row('Получено',v.kcal+' ккал')}${row('Расход на движение',v.active+' ккал')}
    ${s.done?row('Общий расход',s.history[0].nutrition.spent+' ккал'):''}
    <p class="note">При сытости ниже 25% Мише сложнее сосредоточиться. Итоги каждого занятия учитываются после его завершения.</p>
    <h3>Вес · ${weight(v.grams)}</h3>${weightTrend()}
    <p class="note">За день учитываются еда, базовый расход и активность. Значения условные, для баланса игры.</p>`
}
function bedtime(){
  const v=s.vitals, f=previewNight(s)
  const reason=[v.screen?'Вечерняя лента мешает выспаться.':'',v.satiety<12?'Миша ложится голодным.':'',v.early?'Лёг пораньше и выиграл '+hours(v.early)+'.':''].filter(Boolean).join(' ')
  return `<section class="night"><b>К подъёму в ${stamp(s.nextTimes[0])}</b>
  <div class="sub"><span>Сон ${hours(f.night)}</span><span>Качество ${f.quality}%</span><span>Энергия ${f.morning}</span></div>
  ${reason?'<small>'+reason+'</small>':''}</section>`
}
const wishThoughts={
  chat:'Хочется поболтать с кем-нибудь из своих.',
  sport:'Хочу снова почувствовать, что гантели стали чуть легче.',
  book:'Вчера остановился на самом интересном месте. Хочу узнать, что дальше.',
  study:'Может, сегодня наконец разберусь с этой задачей из курса?',
  rest:'Хочется хоть немного тишины. Без экрана и звонков.',
  tidy:'Надоело искать кружку под бумагами. Хочу разобрать стол.'
}
const wishResults={
  chat:'Хорошо, что нашёл время пообщаться.',
  sport:'Последний подход дался легче, чем я ожидал.',
  book:'Вот это поворот! Хорошо, что нашёл время почитать.',
  study:'А ведь получилось. Теперь попробую применить это в заказе.',
  rest:'Полежал в тишине. Наконец перестал мысленно отвечать заказчику.',
  tidy:'Нашёл под бумагами старую фотографию. И стол снова мой.'
}
const memoryText={
  wish:'Получилось сделать то, чего хотелось.',
  hard:'Далось тяжело. Боюсь опять вымотаться.',
  success:'В прошлый раз всё получилось. Хочется повторить.',
  repeat:'Опять одно и то же. Уже приелось.',
  drift:'Отвлёкся и пожалел, что бросил начатое.',
  relief:'Тогда мне стало заметно легче.'
}
function inMind(p){
  if(p.burnout>=45)return 'Даже после отдыха тяжело взяться за дело.'
  if(p.stress>=65)return 'Голова забита делами. Хочется передохнуть.'
  if(p.boredom>=50)return 'Дни похожи друг на друга. Пора что-нибудь поменять.'
  if(p.motivation<32)return 'Знаю, что надо делать. Вот только начать сложно.'
  if(p.motivation>=70)return 'Пока есть запал, можно взяться за сложное.'
  if(p.satisfied)return wishResults[p.wish]
  return wishThoughts[p.wish]
}
function mindMeter(title,value,color){
  return `<div class="mindMeter"><span>${title}</span><span class="track"><i style="width:${value}%;background:${color}"></i></span><b>${value}</b></div>`
}
function wishControl(){
  const p=s.mind
  if(p.satisfied)return '<p class="value">Желание исполнилось</p>'
  if(s.done)return '<p class="note">Сегодня не получилось. Завтра у Миши будет новое желание.</p>'
  const next=wishSlot(s)
  let text=''
  if(stageOptions(s).includes(p.wish)){
    const price=cost(s,p.wish)
    const enough=(s.parts[p.wish]||0)+span(s)-s.elapsed>=span(s)/2
    if(!enough)text='<p class="note">На этом этапе осталось слишком мало времени.</p>'
    else if(s.current===p.wish)text='<p class="value">Миша уже этим занят</p>'
    else text=`<button class="wide" data-act="follow" ${price>s.will+s.pending?'disabled':''}>${price>s.will+s.pending?'Не хватает ✧':name(p.wish)+' · '+(price?price+' ✧':'бесплатно')}</button>`
  }
  if(next>=0)text+=`<button class="link" data-act="remind">${s.reminder===next?'Отменить паузу':'Остановить время'} в ${stamp(s.times[next])}</button>`
  if(!text)return '<p class="note">На сегодня свободных этапов больше нет.</p>'
  return text+'<p class="note">Желание исполнится в конце этапа, если уделить ему хотя бы половину времени. За день бонус даётся один раз.</p>'
}
function mindView(){
  const p=s.mind
  return `<h2>Что у Миши на душе</h2>
    <div class="wishBox"><small>${p.satisfied?'Получилось':'Хочется сегодня'} · ${name(p.wish)}</small>
    <p>«${p.satisfied?wishResults[p.wish]:wishThoughts[p.wish]}»</p>${wishControl()}</div>
    ${mindMeter('Стресс',p.stress,'#ffb785')}${mindMeter('Мотивация',p.motivation,'#82ebc7')}
    ${mindMeter('Скука',p.boredom,'#dfb98d')}${mindMeter('Удовольствие',p.pleasure,'#b8afff')}
    ${mindMeter('Выгорание',p.burnout,'#f28d90')}
    <details><summary>Как это влияет на день?</summary>
    <p class="note">Стресс и выгорание мешают сосредоточиться. Мотивация помогает браться за сложные дела. Если повторять одно и то же, скука растёт, а удовольствие и прибавка к настроению уменьшаются.</p>
    <p class="note">Удовольствие за день влияет на мотивацию следующим утром. Выгорание накапливается к вечеру из-за перегрузки, стресса и недосыпа. Общение, чтение и отдых помогают восстановиться. При стрессе от 70 и выгорании от 45 и 75 утренний запас уменьшается на 1 ✧ за каждый порог.</p></details>
    <h3>Что запомнилось</h3>
    ${p.memory.map(m=>row(`<small>День ${m.day} · ${slots[m.index][1]}</small><b>${name(m.key)}</b><small>${memoryText[m.cause]}</small>`,sign(remember(p,m.key,s.day)))).join('')||'<p class="note">Здесь появятся впечатления, которые повлияют на следующие решения.</p>'}
    <small>Баллы показывают, насколько Мишу сейчас тянет повторить занятие. Влияние исчезает через шесть дней.</small>`
}

function taskLabel(i,job=s.career.job,off=s.timeOff.today){
  if(off){
    if(i===2)return 'Утро'
    if(i===3)return 'До обеда'
    if(i===5)return 'После обеда'
    if(i===6)return 'Ранний вечер'
  }
  if(job!=='freelance' && (i===3||i===5))return i===3?'Утренняя смена':'Дневная смена'
  return slots[i][1]
}
function thought(){
  if(s.current==='walk')return cityThought(s)
  if(s.current==='chat'&&s.social.friends[s.social.caller].missedDay){
    return s.social.friends[s.social.caller].missedDay===s.day?'Надо было предупредить. Сейчас хотя бы объясню, куда пропал.':'Я подвёл человека. Извинюсь, пока опять не отложил.'
  }
  if(s.current==='chat')return available(s.social.caller,s.day,s.i)?'Есть время поговорить. Интересно, что нового у друзей?':'Сейчас неудобно звонить. Лучше напишу пару строк.'
  if(s.current==='study')return 'Сегодня разбираю тему «'+topic(s.career,s.course)+'». Попробую сразу на практике.'
  if(s.current==='work' && s.career.job!=='freelance'){
    const tasks=professions[s.career.job].tasks
    return tasks[((s.day-1)*2+(s.i===5?1:0))%tasks.length]
  }
  if(s.current==='tidy' && s.home.clean<45)return 'Всё, пора разобрать этот завал. С чего бы начать?'
  if(s.current==='work' && s.place.items.includes('monitor'))return 'На одном экране заказ, на другом все материалы. Вот так удобнее.'
  if(s.current==='cook' && s.place.items.includes('cooker'))return 'Пока мультиварка готовит, успею немного передохнуть.'
  const p=s.mind, k=s.current
  if(!p.satisfied && p.wish===k)return wishThoughts[k]
  if(k==='scroll' && p.recent.scroll>=.9)return 'Опять те же ролики. Даже не помню, зачем открыл ленту.'
  if(k==='stall'&&p.burnout>=45)return 'Открываю задачу и сразу хочу закрыть ноутбук.'
  if(k==='slow'&&p.stress>=55)return 'Уже третий раз читаю одну строчку. Пожалуй, сделаю перерыв.'
  if(k==='work'&&p.motivation>=70)return 'Кажется, понял, как это сделать быстрее. Попробую сейчас.'
  if(k==='rest'&&p.stress>=55)return 'Даже звонок телефона раздражает. Включу беззвучный режим.'
  if(p.memory.some(m=>m.key===k&&m.cause==='relief'))return 'В прошлый раз мне это помогло выдохнуть. Попробую ещё раз.'

  const item=dish(s.i,s.current,s.day)
  if(item)return ({cook:'Приготовлю дома. Сегодня в меню — ',order:'Не хочу возиться на кухне. Закажу себе кое-что. ',snack:'На перекус у меня '})[s.current]+(s.current==='order'?item[0]:item[0].toLowerCase())+'.'
  if(s.current==='nap' && s.vitals.debt>=60)return 'Что-то я совсем не выспался. Ещё немного полежу.'
  if(s.current==='rest' && s.vitals.load>=55)return 'После тренировки руки гудят. Дам мышцам отдохнуть.'
  if(s.current==='slow' && s.vitals.satiety<25)return 'Уже думаю только про еду. Пойду заварю чаю.'
  return activities[s.current][1]
}
function dayView(){
  if(s.done) return summary()
  const keys=stageOptions(s).filter(k=>k!=='gig'||gigStatus(s)==='complete')
  const options=activeRequest(s)&&helpProgress(s)==='complete'?[...keys,'help']:keys
  const conflict=conflictNotice(s)
  const label=taskLabel(s.i)
  const room=[0,2,0,1,2,1,3,2,3,3,0][s.i]
  const outside=s.current==='walk'
  const away=s.current==='excursion'
  const pos=away?destinations[s.trips.active.id].pos:outside?places[s.city.route.id].pos:['left top','right top','left bottom','right bottom'][room]
  const tint=s.i===10?'#15134899':s.i===7?'#78361740':'transparent'
  const sorted=[s.current,...options.filter(k=>k!==s.current&&(k!=='walk'||s.city.route&&s.ranking.some(a=>a.key==='walk')))].sort((a,b)=>priority(b)-priority(a))
  function priority(k){return k===s.current?4:k===s.drift?.from?3.5:!s.mind.satisfied&&k===s.mind.wish?3:k===s.intent?2:k===s.auto?1:0}
  const natural=s.drift?.to??s.auto
  const origin=s.current!==natural?'Твоё решение':s.drift?'Новый выбор':s.initiative?'Своя идея':s.reason==='chain'?'По привычке':'Выбор Миши'
  const q=quality(s,s.current)
  const why=s.drift && s.current===natural?'Бросил дело на полпути':!s.drift && s.reason==='chain'&&s.current===natural?'После «'+name(s.log.at(-1).key)+'»':''
  const first=!s.elapsed && !s.i && !playing
  return `<section class="scene${away?' away':outside?' outside':''}" style="--pos:${pos};--tint:${tint}">
    <button class="wishTag" data-act="mind">${icon(s.mind.satisfied?'check':'heart')}<span><small>${s.mind.satisfied?'Исполнилось':s.reminder!=null?'Пауза в '+stamp(s.times[s.reminder]):'Желание дня'}</small>${name(s.mind.wish)}</span></button>
    ${cityChip(s)}
    <div class="timebar">
      <div><div class="clock"></div><small>${label}<br>до ${end(s)}</small></div>
      <button class="pill" data-act="play">${playing?icon('pause')+'Пауза':icon('play')+(first?'Начать день':'Продолжить')}</button>
      <button class="pill speed" aria-label="Скорость времени" data-act="speed">×${speed}</button>
    </div></section><div class="track"><i id="progress"></i></div>
    <div class="pad">${stats()}
    <div class="line"><button class="feeling" data-act="health"><b>Миша</b> <span>${physicalNote()} ›</span></button><button class="link" data-act="why">${icon('info')}Почему так?</button></div>
    ${stopped?'<div class="alert">Автопауза · '+stopped+'</div>':''}
    ${hobbyNotice(s)}
    ${excursionPanel(s)}
    ${s.trips.active?'':s.gig?gigPanel(s):activeRequest(s)?requestPanel(s):s.social.gift&&s.i===8?giftPanel(s):s.social.occasion&&!s.social.occasion.via&&[2,6].includes(s.i)?'':`<p class="quote">${why?'<small>'+why+'</small>':''}«${thought()}»</p>`}
    ${!s.i||freeBlock(s)?timeOffNotice(s):''}
    ${!s.i||restShift(s)?recoveryCard():''}
    ${occasionPanel(s)}
    ${conflict}
    ${referralNote(s)}
    ${s.i===0?requestNotice(s):''}
    ${s.i===0?moveNotice(s):''}
    ${s.home.clean<25?'<button class="link warm" data-tab="4">Дома беспорядок · '+s.home.clean+'% чистоты →</button>':''}
    ${isShift(s.current)||s.current==='study'?`<button class="jobHint" data-act="career">${s.current==='study'?'Курс · '+professions[s.course].course:jobTitle(s.career)} ›</button>`:''}
    ${s.i===10&&s.log[9].gig?'<button class="jobHint" data-act="'+(s.log[9].gig.friend?'referrals':'budget')+'">'+gigLabel(s.log[9].gig)+' ›</button>':''}
    ${mishapPanel(s)}
    ${s.i===3&&s.log[2].incident?'<button class="jobHint" data-act="budget">'+incidentLabel(s.log[2].incident)+' ›</button>':''}
    ${treatPanel(s)}
    ${s.i===8&&s.city.route?'<button class="jobHint" data-act="city"><span class="tripLine">'+(outside?travelStatus(s):'Город · '+places[s.city.route.id].title)+' ›</span></button>':''}
    ${s.i===0&&!s.social.invite?walkNote(s):''}
    ${s.i===0||s.i===8||s.i===7&&s.social.invite?.self||s.current==='chat'||s.log.at(-1)?.contacts?.length?conflict&&s.current==='chat'?'':socialLink(s):''}
    ${keys.includes('cook')?'<button class="jobHint" data-act="budget">'+foodSupply(s)+' · Магазин ›</button>':''}
    <div class="sub"><span>${origin}${['work','slow','sport','study','tidy'].includes(s.current)?' · '+effortName(q):''}</span><span id="partial"></span></div>
    ${sorted.map(option).join('')}
    ${s.day===1 && !s.i?'<p class="note">Миша действует сам. Выбери другой вариант за ✧.</p>':''}
    ${pauseSelect()}
    <div class="line"><small>${s.i<10?'Далее · '+taskLabel(s.i+1):'Далее · Итоги дня'}</small>
      <button class="link" data-act="next">Завершить этап →</button></div></div>`
}
function option(k) {
  const selected=k===s.current, price=cost(s,k)
  if(k==='walk'&&!selected&&!canLeave(s))return ''
  const {energy,mood,money,stress}=previewAction(s,k)
  const item=dish(s.i,k,s.day)
  const interest=s.ranking.find(a=>a.key===k)?.interest
  const desired=!s.mind.satisfied && k===s.mind.wish
  const detail=item?[item[0],item[1]+' ккал',k==='cook'&&!money?'Из запаса':money+' ₽'].join(' · '):[energy?'Энергия '+sign(energy):'',mood?'настроение '+sign(mood):'',money&&(isShift(k)||k==='walk'||k==='gig'||k==='excursion')?sign(money)+' ₽':'',(desired||isShift(k)||k==='walk'||k==='gig'||k==='excursion')&&stress?'стресс '+sign(stress):'',k==='sport'?'форма +'+gains(s,k):'',k==='sleep'?'+ '+hours(lengthAt(s.times,s.i))+' сна':'',k==='scroll'&&s.i===10?'хуже сон':'',k==='study'?'курс +'+gains(s,k):''].filter(Boolean).join(' · ')
  return `<button class="option ${selected?'chosen':''}" data-key="${k}" ${selected||price>s.will+s.pending?'disabled':''}>
    <span><b>${s.drift?.from===k&&!selected?'↩ ':''}${k==='walk'?'Выйти · '+places[s.city.route.id].title:k==='chat'?(canApologize(s)?'Извиниться':available(s.social.caller,s.day,s.i)?'Позвонить':'Написать')+' · '+people[s.social.caller].name:name(k)}${desired?icon('heart'):''}</b><small>${interest?'<span class="warm">Увлечение +'+interest+'</span> · ':''}${k===s.intent?'<span class="warm">План</span> · ':''}${detail}</small></span>
    <span class="value">${selected?icon('check'):price?price+' '+icon('will'):'Сам'}</span></button>`
}
function clock(){
  if(tab || s.done)return
  $('.clock').textContent=nowAt(s)
  if(s.trips.active)$('#tripStatus').textContent=excursionStatus(s)
  if(s.current==='walk'){
    $('.tripLine').textContent=travelStatus(s)+' ›'
    const quote='«'+cityThought(s)+'»'
    if($('.quote')&&$('.quote').textContent!==quote)$('.quote').textContent=quote
  }
  else if(s.i===8&&!canLeave(s))$('[data-key="walk"]')?.remove()
  $('#partial').textContent=s.elapsed>0?'За весь этап':stamp(s.times[s.i])+' – '+end(s)
  $('#progress').style.width=s.elapsed/span(s)*100+'%'
}
function pauseSelect(){
  return `<label class="pauseMode">Автопауза<select data-pause>${modes.map(([id,title])=>`<option value="${id}" ${s.pauseMode===id?'selected':''}>${title}</option>`).join('')}</select></label>`
}
function timeControl(i){
  const [min,max]=clockLimits(s.nextTimes,i)
  let options=''
  for(let n=min;n<=max;n+=15)options+=`<option value="${n}" ${s.nextTimes[i]===n?'selected':''}>${stamp(n)}</option>`
  return `<select aria-label="Начало · ${slots[i]?.[1]||'Ночь'}" data-boundary="${i}">${options}</select>`
}
function plan(){
  const nextJob=nextPosition(s.career).job
  const off=upcomingDays(s,1)[0].off
  return `<div class="pad"><h1>План дня</h1>
    ${weekPanel(s)}
    ${excursionLink(s)}
    ${pauseSelect()}
    ${requestPause(s)}
    ${giftPause(s)}
    ${occasionPause(s)}
    <label class="moneyToggle"><input type="checkbox" data-gigpause ${s.pauseGigs?'checked':''}>Пауза перед разовым заказом</label>
    <label class="moneyToggle"><input type="checkbox" data-apologypause ${s.social.pauseApology?'checked':''}>Пауза перед утренним примирением</label>
    ${mishapPause(s)}
    <p class="note">«Отвлечения» останавливают время, когда Миша бросает дело. «Все отклонения» также ловят выбор вне плана в начале этапа.</p>
    ${s.home.cleanAt!=null?'<button class="link" data-tab="4">Сегодня уборка в '+stamp(s.times[s.home.cleanAt])+' · изменить →</button>':''}
    <button class="jobHint" data-act="career">Уроки · ${professions[s.career.target].course} ›</button>
    ${s.social.invite?.status==='accepted'?'<button class="jobHint" data-act="friends">Встреча сегодня · '+people[s.social.invite.id].name+' ›</button>':''}
    <button class="jobHint" data-act="city">Город · ${s.plan[8]==='walk'?places[s.city.favorite].title:'выбрать маршрут'} ›</button>
    <h3>Завтра · ${off?.title||'Рабочий день'}</h3>
    <p class="note">Сдвигай начало с шагом 15 минут. Соседние занятия изменят длительность. Время меняется с завтрашнего дня, выбор будущих занятий действует уже сегодня.</p>
    ${slots.map(([,title,keys],i)=>`<div class="slot">
      <label for="slot${i}">${taskLabel(i,nextJob,off)} <small>· ${lengthAt(s.nextTimes,i)} мин</small></label>
      <div>${timeControl(i)}<select data-slot="${i}" id="slot${i}">${(off&&dayBlock(i)?offOptions:keys).map(k=>`<option value="${k}" ${plannedActivity(s,i,off)===k?'selected':''}>${name(k)}</option>`).join('')}</select></div>
      </div>`).join('')}
    <div class="slot"><label>Ночь по расписанию · ${hours(1440-s.nextTimes.at(-1)+s.nextTimes[0])}</label><div>${timeControl(11)}<small>Конец дня</small></div></div>
    ${s.done?bedtime():''}
    <p class="note">План сохраняется автоматически и повторяется каждый день. Текущий выбор меняется на экране «Сегодня».</p></div>`
}
function lab(){
  const config={days:30,referrals:s.referrals,hobbies:s.hobbies,tripId:s.trips.booking?.id,tripFriend:s.trips.booking?.friend,timeOff:s.timeOff,plan:s.plan,times:s.nextTimes,home:s.home,career:s.career,market:s.market,city:s.city,social:s.social,housing:s.housing}
  const a=simulate(config),b=simulate({...config,guide:true})
  for(const result of [a,b]){result.weight=weight(result.weight);result.sleep=hours(result.sleep);result.position=professions[result.job].title+' · '+(result.rank+1)}
  const line=(label,k)=>`<tr><td>${label}</td><td>${a[k]}</td><td>${b[k]}</td></tr>`
  return `<h2>Лаборатория · 30 дней</h2><p>Два Миши с одинакового старта пробуют твой план. Первый живёт сам. Второго направляем в начале каждого этапа, пока хватает ✧.</p>
    <table><tr><th>За месяц</th><th>Сам</th><th>С игроком</th></tr>
    ${line('Счастье в среднем','happiness')}${line('Увлечения, мин','hobbyMinutes')}${line('Новых достижений','achievements')}${line('Заработано, ₽','pay')}${line('Из них подработка, ₽','gigPay')}${line('Выполнено разовых заказов','gigs')}${line('Предложений от друзей','recommended')}${line('Выполнено для друзей','contracts')}${line('Из подработки от друзей, ₽','referralPay')}${line('Баллов курса за заказы','courseBonus')}${line('Из них за отдых, ₽','allowance')}${line('Дней без смен','freeDays')}${line('Из них в отпуске','vacation')}${line('Траты, ₽','expenses')}${line('Жильё, ₽','housingCost')}${line('Из них на еду, ₽','food')}${line('На досуг, ₽','fun')}${line('Внеплановые расходы, ₽','unforeseen')}${line('Важных дат','occasions')}${line('Из них отмечено','celebrated')}${line('Встречи','meetings')}${line('Подарено','gifts')}${line('На подарки, ₽','giftCost')}${line('Звонки','calls')}${line('Ссоры','conflicts')}${line('Примирения','reconciled')}${line('Дней с простудой','sickDays')}${line('Просьб о помощи','requests')}${line('Из них выполнено','helped')}${line('Одиночество в среднем','lonely')}${line('За город','excursions')}${line('Из них с другом','sharedTrips')}${line('На поездки за город, ₽','tripCost')}${line('Выходов в город','visits')}${line('Проезд, ₽','travel')}${line('Повышений','promotions')}<tr><td>Профессия и ступень</td><td class="labJob">${a.position}</td><td class="labJob">${b.position}</td></tr>
    ${line('По плану из 330','matched')}${line('С тренировкой, дней','trained')}${line('Отвлечения','interruptions')}${line('Свои идеи','initiatives')}${line('Расход ✧','spent')}${line('Доход за вычетом трат, ₽','net')}${line('Форма в конце','body')}${line('Баллы курсов в конце','skill')}
    ${line('Желаний исполнено','wishesMet')}${line('Стресс в среднем','stress')}${line('Удовольствие в среднем','pleasure')}${line('Выгорание в конце','burnout')}
    ${line('Сон за ночь в среднем','sleep')}${line('Дней с недосыпом','debtDays')}${line('Пропущено приёмов пищи','missed')}${line('Итоговый вес','weight')}${line('Средняя чистота, %','clean')}${line('Уборок','chores')}</table>
    <p class="note">Один тестовый сценарий. У обоих на старте 15 000 ₽ и вес 86 кг. Выполненные заказы друзей не повторяются. Уровни и выбранный на завтра приоритет действуют с начала расчёта. Расчёт учитывает круг общения, текущую работу, обучение, обстановку и износ, а также запасы, автозакупку и выбранный лимит с начала новой недели. График и запланированный отпуск учитываются со второго дня расчёта. Для поездки с другом выбирается первый общий свободный день ближайшей недели. Если такого дня нет, Миша пробует поехать один. Без новых покупок для дома и ремонта. Прогресс твоего Миши не меняется.</p>`
}
function profile(){
  return `<div class="pad"><h1>Миша, 25 лет</h1>
    <p class="muted">Екатеринбург · ${fxHome(s).district} · ${professions[s.career.job].title}</p>${lifeCard(s)}${stats()}
    ${hobbyLink(s)}
    <button class="summaryFood" data-act="friends">Общение <span>Одиночество · ${s.social.lonely}/100 ›</span></button>
    <button class="summaryFood" data-act="city">Город <span>${Object.keys(s.city.visits).length} из 4 мест ›</span></button>
    ${careerLink(s.career)}
    <button class="summaryFood" data-act="budget">Деньги и магазины <span>${rub(s.money)} ›</span></button>
    <div class="line"><h3>Самочувствие</h3><button class="link" data-act="health">Подробнее →</button></div>${bodyCard()}
    <button class="mindLink" data-act="mind"><b>Что на душе ›</b><span>«${inMind(s.mind)}»</span><small>Стресс ${s.mind.stress} · Мотивация ${s.mind.motivation} · Выгорание ${s.mind.burnout}</small></button>
    <h3>Первая цель</h3><p>${s.goalDay?'Выполнена на '+s.goalDay+'-й день. ':''}Накопить 20 000 ₽ и тренироваться три дня подряд.</p>
    <div class="box">${row('На счету',rub(s.money))}${row('Серия тренировок',s.streak+' из 3')}${row('Физическая форма',s.body+'/100')}${row('Баллы всех курсов',s.skill)}</div>
    <button class="summaryFood" data-act="housing">${s.housing.owned?'Своё жильё':'Аренда'} · ${fxHome(s).district} <span>${rub(s.rent)}/день ›</span></button>
    <button class="wide" data-act="lab">Лаборатория · сравнить 30 дней</button>
    <h3>Привычки</h3><p class="muted">Чем выше число, тем сильнее привычка. Половины этапа хватает, чтобы закрепить главное действие.</p>
    ${Object.keys(s.habits).sort((a,b)=>s.habits[b]-s.habits[a]).map(k=>row(name(k),s.habits[k]+'/100')).join('')}
    <button class="link warm" data-act="reset">Начать заново</button></div>`
}
function receipts(entries){
  return entries.map(r=>row(goods[r.id].title+'<small>'+(r.action==='repair'?'Ремонт':'Покупка')+'</small>','−'+rub(r.amount))).join('')
}
function journal(){
  return `<div class="pad"><h1>Журнал</h1><h3>День ${s.day}</h3>
    <button class="jobHint" data-act="friends">Общение и встречи ›</button>
    ${walkNote(s)}
    ${s.career.last?`<button class="jobHint" data-act="career">День ${s.career.last.day} · ${jobTitle(s.career.last)} ›</button>`:''}
    <button class="jobHint" data-act="budget">Выписка за день · ${sign(statement(s).net)} ₽ ›</button>
    ${moveNotice(s)}
    ${s.market.receipts.length?'<div class="box">'+marketReceipts(s)+'</div>':''}
    ${s.home.receipts.length?'<div class="box">'+receipts(s.home.receipts)+'</div>':''}
    ${s.log.map((r,i)=>row(`<time>${stamp(s.times[i])}</time> · ${taskLabel(i)}${hobbyLog(r.hobby)}${(r.contacts||[]).map(n=>'<small class="warm">'+contactLabel(n)+'</small>').join('')}${r.excursion?'<small class="warm">'+excursionLabel(r.excursion)+'</small>':''}${r.gig?'<small class="warm">'+gigLabel(r.gig)+'</small>':''}${r.incident?'<small class="warm">'+incidentLabel(r.incident)+' · '+r.incident.reason+'</small>':''}${r.treat?'<small class="warm">'+r.treat.title+(r.treat.price?' · −'+rub(r.treat.price):' · пропустил')+' · '+r.treat.reason+'</small>':''}${r.used?'<small>Из запаса на '+rub(r.used)+'</small>':''}${r.visit?'<small>'+places[r.visit.id].title+' · проезд '+rub(r.visit.fare)+'</small>':r.delta.money<0&&!r.treat&&!r.incident&&!r.excursion?'<small>Еда · −'+rub(-r.delta.money)+'</small>':''}${r.career?.study?'<small class="value">'+professions[r.career.course].course+' +'+r.career.study+'</small>':''}${r.career?.pay?'<small class="value">+'+rub(r.career.pay)+' · '+hours(r.career.practice)+' практики</small>':''}${r.emotion?.fulfilled?'<small class="value">Желание исполнилось</small>':''}<small>План · ${name(r.intent)}</small><small>Миша · ${name(r.auto)}</small><small class="warm">${r.reason==='initiative'?'Своя идея':r.reason==='chain'?'Цепочка привычек':''}</small>${r.drift?'<small>Отвлёкся · '+name(r.drift.to)+'</small>':''}<small>${['work','slow','sport','study','tidy'].includes(r.key)?effortName(r.q):''}</small>${r.order?'<small>Чистота '+sign(r.order)+'</small>':''}${r.emotion?.stress?'<small>Стресс '+sign(r.emotion.stress)+'</small>':''}`,r.chunks.map(([k,t])=>`<b>${name(k)}</b><small>${Math.round(t/r.duration*100)}% этапа</small>`).join(''))).join('')||'<p class="muted">После первого этапа здесь появятся план, выбор Миши и результат.</p>'}
    <button class="link" data-act="health">Питание и динамика веса →</button>
    <button class="link" data-act="mind">Эмоциональная память →</button>
    <h3>Последние дни</h3>${s.history.map(h=>row('День '+h.day+' · '+h.count+'/11 по плану'+hobbyHistory(h.hobbies)+(h.life?'<small>Счастье · '+h.life.score+'</small>':'')+(h.trained?'<small>Тренировка</small>':'')+(h.mind?'<small>Стресс '+h.mind.stress+' · Выгорание '+h.mind.burnout+'</small>':'')+(h.excursion?'<small>'+excursionLabel(h.excursion)+'</small>':'')+(h.workday?.off?'<small>'+offLabel(h.workday.off)+'</small>':'')+(h.workday?'<small>'+jobTitle(h.workday)+' · '+rub(h.workday.pay)+'</small>':'')+(h.recovery?.level?'<small>Простуда · '+h.recovery.level+'/4 · отдых '+Math.floor(h.recovery.rest)+' мин</small>':h.recovery?.cooldown===7?'<small>Выздоровел</small>':'')+(h.finance?.incident?'<small>'+incidentLabel(h.finance.incident)+'</small>':'')+(h.finance?.gig?'<small>'+gigLabel(h.finance.gig)+'</small>':'')+conflictHistory(h)+occasionHistory(h)+giftHistory(h)+requestHistory(h)+(h.social?'<small>Одиночество · '+h.social.lonely+'</small>':'')+(h.visit?'<small>'+places[h.visit.id].title+' · '+h.visit.stay+' мин</small>':'')+(h.home?.spent?'<small>На дом · '+rub(h.home.spent)+'</small>':'')+(h.nutrition?'<small>'+weight(h.nutrition.grams)+' · '+h.nutrition.kcal+' ккал</small>':''),sign(h.net)+' ₽')).join('')||'<p class="muted">Первый день ещё идёт.</p>'}</div>`
}
function summary(){
  const h=s.history[0]
  return `<div class="pad"><h1>День ${s.day} закончился</h1>
    <p class="quote">${s.goalDay===s.day?'Первая цель достигнута!':h.mind?inMind(s.mind):'Завтра новый день.'}</p>
    ${lifeCard(s)}
    ${timeOffNotice(s)}
    ${hobbyNotice(s)}
    ${excursionPanel(s)}
    ${recoveryCard()}
    ${moveNotice(s)}
    ${socialRecap(s)}
    ${h.social?.occasion&&!h.social.occasion.via?occasionPanel(s,true):''}
    ${h.finance?.gig?'<p class="note">'+gigLabel(h.finance.gig)+'</p>':''}
    ${h.finance?.incident&&!h.finance.incident.paid?'<p class="note">'+incidentLabel(h.finance.incident)+'</p>':''}
    <button class="jobHint" data-act="career">${jobEvent(s.career)||jobTitle(s.career)+' · Карьера'} ›</button>
    <button class="summaryFood" data-act="budget">Деньги и магазины <span>Выписка ›</span></button>
    <div class="box">${row('По плану',h.count+' из 11')}${h.finance?row('Заработано',rub(h.finance.pay))+row('Практика',hours(h.workday.practice))+expenseRows(h.finance):h.workday?row('Заработано',rub(h.workday.pay))+row('Еда',sign(h.net+s.rent+(h.home?.spent||0)-h.workday.pay)+' ₽')+row('Практика',hours(h.workday.practice)):row('Работа и еда',sign(h.net+s.rent+(h.home?.spent||0))+' ₽')}${!h.finance&&h.home?.spent?row('На дом','−'+rub(h.home.spent)):''}${!h.finance?row('Аренда','−'+rub(s.rent)):''}${row('Осталось за день',sign(h.net)+' ₽')}${row('Форма',s.body+' ('+sign(s.body-s.opening.body)+')')}${row('Настроение',s.mood+' ('+sign(s.mood-s.opening.mood)+')')}${row('Практика самосознания',h.changed?'+1 день':'без изменений')}</div>
    ${h.mind?`<button class="mindLink" data-act="mind"><b>${h.mind.satisfied?'Исполнилось':'Не успел'} · ${name(h.mind.wish)} ›</b><small>Стресс ${h.mind.stress} · Выгорание ${h.mind.burnout} (${sign(h.mind.change)})</small></button>`:''}
    ${h.home?`<button class="summaryFood" data-tab="4">Дом · чистота ${h.home.clean}% <span>Уют ${h.home.comfort}% ›</span></button>${h.home.stress?'<p class="note">Обстановка дома · стресс '+sign(h.home.stress)+' · настроение '+sign(h.home.mood)+'</p>':''}`:''}
    <button class="summaryFood" data-act="health">Питание · ${h.nutrition.kcal} ккал <span>${weight(h.nutrition.grams)} ›</span></button>
    ${walkNote(s)}
    ${bedtime()}
    <p class="note">Первая цель · ${rub(s.money)} из 20 000 ₽ и ${s.streak} из 3 дней с тренировкой.</p>
    <button class="wide" data-act="tomorrow">Начать день ${s.day+1} →</button>
    <button class="link" data-tab="1">Изменить завтрашний план</button></div>`
}
function explain(){
  const r=s.ranking[0]
  return `<h2>Почему так?</h2><p>Миша выбрал «${name(s.auto)}». ${r.key===s.intent?'На этот раз план совпал с его желанием.':'По плану — «'+name(s.intent)+'».'}</p>
    ${s.trips.active?'<p class="warm">Миша охотнее едет за город с другом или после напряжённого дня. Усталость, простуда и нехватка денег снижают желание ехать. После отправления сменить занятие нельзя.</p>':''}
    ${s.gig?'<p class="warm">Миша учитывает ставку, остаток денег, силы, стресс и простуду. Оплата придёт один раз в конце этапа, если набрать '+s.gig.minutes+' мин. Перерывы допустимы. Стаж не начисляется.</p>':''}
    ${s.gig?.friend?'<p class="warm">Заказ по рекомендации. '+courseCredit(s.gig)+'. Если курс совпадает с карьерной целью, желание взять заказ растёт на 10.</p>':''}
    ${s.recovery.level?'<p class="warm">Из-за простуды Миша охотнее отдыхает, ложится раньше и чаще работает с перерывами. Это учтено в строке «Состояние».</p>':''}
    ${activeRequest(s)?'<p class="warm">Чем ближе друг и больше сил, тем охотнее Миша поможет. Стресс снижает желание. Нужно посвятить просьбе хотя бы половину этапа. Отказ не портит отношения.</p>':''}
    ${s.drift?'<p class="warm">Миша отвлёкся. Было «'+name(s.drift.from)+'», стало «'+name(s.drift.to)+'». Вернуть к делу можно за 2 ✧.</p>':''}
    ${s.initiative?'<p>Миша сам захотел попробовать другое занятие. Такие идеи возникают до одного раза в день.</p>':''}
    <p class="muted">Привычки тянут к знакомому. План даёт +18, а усталость, настроение и нехватка денег меняют приоритеты. Недавнее занятие может потянуть за собой следующее. Чем чаще за день меняешь поведение Миши, тем сильнее он сопротивляется непривычным планам.</p>
    ${s.ranking.map(a=>row(name(a.key)+`<small>Привычка ${a.habit} · план ${sign(a.plan)}<br>Состояние ${sign(a.state)} · порыв ${sign(a.impulse)}${a.interest?'<br>Увлечение +'+a.interest:''}${a.occasion?'<br>Важный день у друга +'+a.occasion:''}${a.makeUp?'<br>Хочет помириться +'+a.makeUp:''}${a.social?'<br>'+(a.key==='chat'?'Одиночество':a.key==='help'?'Близость':'Договорились о встрече')+' +'+a.social:''}${a.mind?.wish?'<br>Желание +'+a.mind.wish:''}${a.mind?.memory?'<br>Воспоминание '+sign(a.mind.memory):''}${a.mind?.feeling?'<br>Эмоции '+sign(a.mind.feeling):''}${a.home?'<br>Обстановка '+sign(a.home):''}${a.physical?'<br>Самочувствие '+sign(a.physical):''}${a.chain?'<br>Цепочка +'+a.chain:''}${a.desire?'<br>Своя идея +'+a.desire:''}${a.strain?'<br>Сопротивление −'+a.strain:''}</small>`,'<b>'+a.score+'</b>')).join('')}
    <p class="note">Голод, недосып, усталость мышц, энергия, настроение и привычка влияют на качество работы, тренировки, уборки и учёбы. Вполсилы Миша заработает меньше, с отдачей получит больше, но сильнее устанет.</p>
    <p class="note">Каждые 10 баллов разницы стоят 1 ✧ с округлением вверх, минимум 1. Вернуться к решению Миши можно бесплатно. До запуска времени выбор можно поменять без потерь.</p>
    ${dish(s.i,'cook')?'<h3>Если съесть всю порцию</h3>'+['cook','order','snack'].map(k=>{
      const [title,,fill]=dish(s.i,k,s.day),d=effects(s,k)
      return row(title,'Сытость +'+fill+'<small>Энергия '+sign(d.energy)+' · настроение '+sign(d.mood)+'</small>')
    }).join(''):''}
    <p class="note">На кнопках указаны эффекты за весь этап без отвлечений. При смене занятия энергия, настроение и деньги делятся по времени. Баллы курса и форма растут за основное занятие от половины этапа.</p>`
}
function show(html){
  $('#close').textContent='Понятно'
  resume=playing
  playing=false
  $('#sheet').innerHTML=html
  $('dialog').showModal()
  $('dialog').scrollTop=0
}
function render(){
  $('#day').textContent='День '+s.day
  $('#money').textContent=rub(s.money)
  $('main').innerHTML=[dayView,plan,profile,journal,()=>homeView(s,homeRoom),()=>careersPage(s),()=>budgetPage(s),()=>cityPage(s),()=>friendsPage(s),()=>housingPage(s,ownMode),()=>excursionPage(s,selectedTripDay),()=>hobbiesPage(s,selectedHobby),()=>referralsPage(s)][tab]()
  $('nav').innerHTML=[0,1,4,2,3].map(i=>`<button data-tab="${i}" class="${(tab===10?1:tab===9?4:tab>=5?2:tab)===i?'on':''}">${icon(tabs[i][0])}${tabs[i][1]}</button>`).join('')
  clock()
}
function advance(ms){
  const progress=s.gig?gigStatus(s):activeRequest(s)&&helpProgress(s)
  const canChat=()=>[2,6,9].includes(s.i)&&s.social.occasion&&!s.social.occasion.via&&(s.parts.chat||0)+span(s)-s.elapsed>=span(s)/2
  const chat=canChat()
  const trip=s.city.trip
  const departure=s.trips.active&&!s.elapsed
  const old=s.i
  const drift=s.drift
  stopped=tick(s,ms,s.pauseMode)||''
  if(s.done||stopped) playing=false
  if(departure || trip!==s.city.trip || old!==s.i || s.done || drift!==s.drift || stopped) {render();scrollTo(0,0);save()}
  else if(chat!==canChat()){render();save()}
  else if(progress&&progress!==(s.gig?gigStatus(s):helpProgress(s))){render();save()}
  else clock()
}
document.addEventListener('change',e=>{
  const el=e.target
  if(el.matches('[data-mishappause]'))s.market.pauseMishaps=el.checked
  if(el.matches('[data-occasionpause]'))s.social.pauseOccasion=el.checked
  if(el.matches('[data-giftpause]'))s.social.pauseGift=el.checked
  if(el.matches('[data-apologypause]'))s.social.pauseApology=el.checked
  if(el.matches('[data-gigpause]'))s.pauseGigs=el.checked
  if(el.matches('[data-requestpause]'))s.social.pauseRequests=el.checked
  if(el.matches('[data-socialpause]'))s.social.pause=el.checked
  if(el.matches('[data-citypause]'))s.city.pause=el.checked
  if(el.matches('[data-favorite]')&&Object.hasOwn(places,el.value)){
    s.city.favorite=el.value
    schedule(s,8,'walk')
    render()
  }
  if(el.matches('[data-autofood]'))s.market.auto=el.checked
  if(el.matches('[data-pausetreat]'))s.market.pause=el.checked
  if(el.matches('[data-limit]'))setLimit(s.market,Number(el.value))
  if(el.matches('[data-pause]')) {s.pauseMode=el.value;stopped='';$('.alert')?.remove()}
  if(el.matches('[data-tripday]')){selectedTripDay=Number(el.value);render()}
  if(el.matches('[data-trippause]'))s.trips.pause=el.checked
  if(el.matches('[data-week]')){s.timeOff.fiveDays=el.value==='five';syncExcursion(s);render()}
  if(el.matches('[data-leave]')){bookLeave(s,Number(el.value));syncExcursion(s);render()}
  if(el.matches('[data-free]')){
    const i=Number(el.dataset.free)
    if(planFreeBlock(s,i,el.value)&&upcomingDays(s,1)[0].off)$('#slot'+i).value=el.value
  }
  if(el.matches('[data-slot]')){
    const i=Number(el.dataset.slot)
    if(dayBlock(i)&&upcomingDays(s,1)[0].off){
      if(planFreeBlock(s,i,el.value))$('[data-free="'+i+'"]').value=el.value
    }else schedule(s,i,el.value)
    if(i===8)render()
  }
  if(el.matches('[data-boundary]')) {
    moveBoundary(s,Number(el.dataset.boundary),Number(el.value))
    render()
  }
  save()
})
$('dialog').onclose=()=>{pendingMove=null;pendingBasket=null;pendingPurchase=null;playing=resume && !document.hidden;render()}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(b.id==='close') return $('dialog').close()
  if(d.tab!==undefined) {tab=Number(d.tab);playing=false;scrollTo(0,0)}
  if(tab===11&&Object.hasOwn(interests,d.hobby))selectedHobby=d.hobby
  if(tab===11&&d.focus!==undefined)pickHobby(s,d.focus||null)
  if(tab===10&&d.companion!==undefined)inviteCompanion(s,d.companion||null)
  if(tab===10&&d.excursion&&scheduleExcursion(s,d.excursion,Number(d.day)))scrollTo(0,0)
  if(tab===9&&d.tenure!==undefined)ownMode=d.tenure==='1'
  if(tab===9&&d.listing){
    pendingMove=moveQuote(s,d.listing,ownMode)
    if(!pendingMove)return
    show(moveSheet(s,pendingMove))
    if(!pendingMove.short)$('#close').textContent='Отмена'
    return
  }
  if(tab===8){
    if(d.answer)answerInvite(s,d.answer)
    if(d.person)preferCall(s,d.person===s.social.preferred?null:d.person)
    if(d.discover&&Object.hasOwn(people,d.discover))planVisit(s,people[d.discover].place)
  }
  if(d.place&&tab===7){
    if(s.i===8&&!s.done&&!s.city.trip&&s.city.route){
      if(leaveNow(s,d.place)){tab=0;stopped=''}
    }else if(s.i<8&&!s.done)planVisit(s,d.place)
    else if(Object.hasOwn(places,d.place))s.city.once=s.city.once===d.place?null:d.place
    scrollTo(0,0)
  }
  if(d.basket && tab===6){
    pendingBasket=basketOffer(s,d.basket)
    show(basketSheet(s,pendingBasket))
    $('#close').textContent='Отмена'
    return
  }
  if(d.track && (tab===5||tab===12)&&Object.hasOwn(professions,d.track)){
    show(vacancy(s.career,d.track))
    $('#close').textContent='Отмена'
    return
  }
  if(d.room)homeRoom=d.room
  if(d.item){
    pendingPurchase=offer(s,d.item)
    show(itemSheet(s,d.item))
    if(pendingPurchase?.allowed)$('#close').textContent='Отмена'
    return
  }
  if(d.key&&intervene(s,d.key)) {tab=0;stopped='';scrollTo(0,0)}
  switch(d.act){
    case 'referrals':
      referralBack=tab
      tab=12;playing=false;scrollTo(0,0);break
    case 'leaveReferrals': tab=referralBack;scrollTo(0,0);break
    case 'hobbies':
      hobbyBack=tab
      selectedHobby=d.interest||s.hobbies.next||s.hobbies.focus||'book'
      tab=11;playing=false;scrollTo(0,0);break
    case 'leaveHobbies': tab=hobbyBack;scrollTo(0,0);break
    case 'trips':
      if(tab!==10)tripBack=tab
      selectedTripDay=null;tab=10;playing=false;scrollTo(0,0);break
    case 'leaveTrips': tab=tripBack;scrollTo(0,0);break
    case 'cancelTrip': s.trips.booking=null;break
    case 'life': show(lifeSheet(s));return
    case 'housing':
      if(tab!==9){housingBack=tab;ownMode=false}
      tab=9;playing=false;scrollTo(0,0);break
    case 'leaveHousing': tab=housingBack;scrollTo(0,0);break
    case 'cancelMove': cancelMove(s);break
    case 'confirmMove':
      if(!bookMove(s,pendingMove))return
      pendingMove=null
      $('dialog').close()
      scrollTo(0,0)
      break
    case 'friends':
      if(tab!==8)friendsPrevious=tab
      tab=8;playing=false;scrollTo(0,0);break
    case 'leaveFriends': tab=friendsPrevious;scrollTo(0,0);break
    case 'city':
      if(tab!==7)cityPrevious=tab
      tab=7;playing=false;scrollTo(0,0);break
    case 'leaveCity': tab=cityPrevious;scrollTo(0,0);break
    case 'budget':
      if(tab<5)previousTab=tab
      tab=6;playing=false;scrollTo(0,0);break
    case 'leaveBudget': tab=previousTab;scrollTo(0,0);break
    case 'confirmBasket':
      if(!buyBasket(s,pendingBasket))return
      pendingBasket=null
      $('dialog').close()
      break
    case 'mishap':
      if(toggleMishap(s)&&stopped==='Непредвиденные расходы')stopped=''
      break
    case 'gift':
      if(toggleGift(s)&&stopped==='Подарок к встрече')stopped=''
      break
    case 'treat':
      if(toggleTreat(s)&&stopped==='Миша собирается потратиться')stopped=''
      break
    case 'career':
      if(tab<5)previousTab=tab
      tab=5;playing=false;scrollTo(0,0);break
    case 'leaveCareer': tab=previousTab;scrollTo(0,0);break
    case 'confirmTrack':
      if(setGoal(s.career,d.id)&&!s.elapsed)s.course=s.career.target
      $('dialog').close()
      scrollTo(0,0)
      break
    case 'care': return show(homeGuide())
    case 'clean': planCleaning(s);break
    case 'confirmHome':
      if(!pendingPurchase || !transact(s,pendingPurchase))return
      pendingPurchase=null
      $('dialog').close()
      break
    case 'mind': return show(mindView())
    case 'remind': toggleReminder(s);$('dialog').close();break
    case 'follow':
      if(!s.mind.satisfied && intervene(s,s.mind.wish)){
        stopped=''
        $('dialog').close()
        tab=0
        scrollTo(0,0)
      }
      break
    case 'health': return show(health())
    case 'lab': return show(lab())
    case 'why': return show(explain())
    case 'stats': return show(`<h2>Состояние Миши</h2><h3>Самосознание · ${s.will} из ${cap(s)}</h3><p>Расходуется при вмешательстве и восстанавливается за ночь. Недосып, низкая энергия, плохое настроение, стресс и выгорание уменьшают утренний запас.</p><p>Помоги Мише выполнить запланированное вопреки привычке хотя бы полэтапа. Каждые два таких дня дают +1 к запасу, до 30. Дней практики — ${s.practice}.</p><h3>Энергия · ${s.energy}</h3><p>Ниже 40 Миша чаще ищет отдых. Если закончить день в телефоне, сон восстановит меньше сил.</p><h3>Настроение · ${s.mood}</h3><p>Ниже 45 сильнее тянет отвлечься или поговорить с другом.</p>`)
    case 'play': stopped='';playing=!playing;break
    case 'speed': speed=speed===1?2:speed===2?4:1;break
    case 'next': return advance(span(s)-s.elapsed)
    case 'tomorrow': tomorrow(s);stopped=pauseReason(s,s.pauseMode);playing=!stopped;scrollTo(0,0);break
    case 'reset': return show('<h2>Начать заново?</h2><p>Текущий прогресс будет удалён.</p><button class="wide" data-act="erase">Удалить прогресс</button>')
    case 'erase': homeRoom='bed';stopped='';s=create();tab=0;speed=1;resume=false;$('dialog').close();scrollTo(0,0);break
  }
  save()
  render()
  if(d.memories!==undefined)$('#memories')?.scrollIntoView()
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){playing=false;resume=false;save();render()}
})
window.addEventListener('pagehide',save)
let last=performance.now()
setInterval(()=>{
  const now=performance.now()
  if(playing) {
    const pending=s.pending
    advance(Math.round(Math.min(300,now-last)*speed))
    if(pending) render()
  }
  last=now
},100)
setInterval(()=>{if(playing) save()},1500)
render()
