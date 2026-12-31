import {referralLink,courseCredit} from './referrals-ui.js'
import {people} from './social.js'
import {upcomingDays,leaveBalance,freeBlock} from './time-off.js'
import {activities,cost,plannedActivity} from './engine.js'
import {gigStatus} from './gigs.js'
import {stamp} from './schedule.js'
import {professions,rates,rankFor,nextPosition,topic} from './career.js'

const cashLabel=value=>value.toLocaleString('ru-RU')+' ₽'
const trackIcons={
  case:'M3 7h18v13H3zM8 7V4h8v3M3 11l9 3 9-3M12 13v3',
  headset:'M4 14v-3a8 8 0 1 1 16 0v5q0 5-6 5h-2M4 11h3v7H5q-2 0-2-2v-3q0-2 1-2M20 11h-3v7h3',
  pen:'M4 18 7 7l9-3 5 5-3 9-12 3zM5 20l6-6M14 12a2 2 0 1 0-4 0 2 2 0 1 0 4 0M14 5l6 6',
  code:'m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18'
}
function jobIcon(id){
  const symbol=professions[id].symbol
  return `<span class="jobArt ${symbol}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${trackIcons[symbol]}"/></svg></span>`
}
export const jobTitle=({job,rank})=>professions[job].grades[rank][0]
const minutesText=n=>Math.floor(n/60)+' ч'+(n%60?' '+n%60+' мин':'')
function ratePair(c,id,level){
  const pay=rates(c,id,level)
  return `<div class="ratePair"><span><small>В фокусе</small><b>${cashLabel(pay.work)}</b></span>
    <span><small>С перерывами</small><b>${cashLabel(pay.slow)}</b></span></div>`
}
function progressBar(title,value,need,label){
  const percent=Math.min(100,Math.floor(100*value/need))
  return `<div class="sub"><span>${title}</span><b>${label}</b></div><div class="track"><i style="width:${percent}%"></i></div>`
}
function milestones(c,id,level){
  const p=c.progress[id]
  const [,points,hours]=professions[id].grades[level]
  return (points?progressBar('Курс',p.points,points,p.points+' / '+points+' балл.'): '')+
    (hours?progressBar('Практика',p.minutes,hours*60,minutesText(p.minutes)+' / '+hours+' ч'):'')
}
export function jobEvent(c){
  const next=nextPosition(c)
  if(next.change)return (next.change==='hire'?'С завтрашнего дня':'Повышение завтра')+' · '+jobTitle(next)
  return ''
}
export function careerLink(c){
  const note=jobEvent(c)
  return `<button class="careerLink" data-act="career">${jobIcon(c.job)}<span>
    <small>Карьера и образование</small><b>${jobTitle(c)}</b>
    <small>${note||'Курс · '+professions[c.target].course}</small></span><strong>›</strong></button>`
}
function statusLine(c,id){
  const ready=rankFor(c,id)>=0
  if(ready)return 'Можно начать завтра'
  return 'Курс · '+c.progress[id].points+' / '+professions[id].grades[0][1]+' балл.'
}
export function careersPage(s){
  const c=s.career,id=c.job,goal=c.target,job=professions[id],dest=professions[goal]
  const promotion=c.rank+1
  const studying=goal!==id
  const stage=studying?Math.max(0,rankFor(c,goal)):promotion
  const grade=dest.grades[stage]
  const learned=c.progress[goal].points
  const off=upcomingDays(s,1)[0].off
  const lessons=s.plan.flatMap((key,i)=>plannedActivity(s,i,off)==='study'?[stamp(s.nextTimes[i])]:[])
  const note=jobEvent(c)
  return `<div class="pad">
    <div class="line"><button class="link" data-act="leaveCareer">‹ Назад</button><button class="link" data-act="budget">Деньги и магазины →</button></div>
    <h1>Карьера <small>· Удалённая работа</small></h1>
    ${referralLink(s)}
    <section class="position">
      <div class="flex">${jobIcon(id)}<span><small>${job.company}</small><h2>${jobTitle(c)}</h2></span></div>
      ${ratePair(c,id,c.rank)}
      <small>За 4 часа в обычном темпе, без техники</small>
      <details><summary>Особенности работы</summary><p class="note">${job.details}</p><p class="note">Практика · ${minutesText(c.progress[id].minutes)}</p></details>
    </section>
    <button class="jobHint" data-tab="1">Завтра · ${off?.title||'Работа'} · отпуск ${leaveBalance(s).available} дн. ›</button>
    ${c.last?.day===s.day?`<p class="alert">${c.last.change==='hire'?'Первый день на новой работе':'Сегодня Миша получил повышение'}!</p>`:''}
    <div class="line"><h3>${studying?'Цель':'Следующая ступень'}</h3>${studying?'<button class="link" data-track="'+id+'">Отменить переход</button>':''}</div>
    <div class="careerGoal">
      <b>${grade?grade[0]:'Высшая должность в этой профессии'}</b>
      ${grade?`<small>В фокусе · ${cashLabel(rates(c,goal,stage).work)} за 4 ч</small>${milestones(c,goal,stage)}`:''}
      ${note?`<p class="value">${note}</p>`:''}
      <p>Курс «${dest.course}» · ${learned} балл.</p>
      ${lessons.length?'<small>По плану завтра · '+lessons.join(' и ')+'</small>':'<small class="warm">Уроков в плане нет. Выбери «Пройти урок» в свободное время.</small>'}
      <small>Следующая тема · ${topic(c,goal)}</small>
      ${!s.done&&s.course!==goal&&([2,6,8,9].includes(s.i)||freeBlock(s))?'<small class="warm">Текущее занятие остаётся на прежнем курсе.</small>':''}
    </div>
    <button class="link" data-tab="1">Открыть план занятий →</button>
    <h3>Вакансии</h3>
    ${Object.keys(professions).filter(k=>k!==goal&&k!==id).map(k=>{
      const j=professions[k],r=Math.max(0,rankFor(c,k))
      return `<button class="jobRow" data-track="${k}">${jobIcon(k)}<span><b>${j.title}</b><small>${statusLine(c,k)}</small></span><strong>${cashLabel(rates(c,k,r).work)} ›</strong></button>`
    }).join('')}
    <details><summary>Как учиться и получать повышения?</summary>
    <p class="note">Выбери направление, а в плане оставь «Пройти урок». Урок бесплатный. За половину этапа или больше Миша получает балл. За усердное занятие на этапе от часа — два. Темы повторяются с более сложными заданиями.</p>
    <p class="note">В фокусе засчитывается всё время, с перерывами — 65%, при безделье — 0%. Стаж и баллы сохраняются отдельно для каждой профессии. Миша меняет работу или получает повышение утром, когда выполнены условия.</p>
    <p class="note">На вакансиях показана ставка в фокусе за 4 часа. Итог зависит от времени, качества работы и техники. Оплата приходит после каждого рабочего этапа.</p></details></div>`
}
export function vacancy(c,id){
  const j=professions[id],r=Math.max(0,rankFor(c,id)),same=c.job===id
  const ready=rankFor(c,id)>=0
  return `<div class="flex">${jobIcon(id)}<div><small>${j.company}</small><h2>${j.title}</h2></div></div>
    <h3>${j.grades[r][0]}</h3>${ratePair(c,id,r)}
    <small>За 4 часа в обычном темпе, без техники</small><p>${j.details}</p>
    <h3>Карьерный рост</h3>
    ${j.grades.map(([title,points,hours],i)=>`<div class="row"><span>${title}<small>${points?points+' балл. курса':'Без подготовки'}${hours?' · '+hours+' ч практики':''}</small></span><b>${cashLabel(rates(c,id,i).work)}</b></div>`).join('')}
    <p class="note">${same?'Миша останется на текущей работе.':ready?'Миша выйдет на новую работу завтра утром.':'Пока Миша работает на прежнем месте. Как только он закончит подготовку, со следующего утра выйдет на новую работу.'} Следующие уроки — «${j.course}». Накопленный опыт сохранится.</p>
    <button class="wide" data-act="confirmTrack" data-id="${id}">${same?'Остаться на текущей работе':ready?'Перейти завтра':'Начать подготовку'}</button>`
}

export function gigLabel(g){
  const who=g.friend?people[g.friend].name+' · ':''
  const credit=g.friend&&g.paid?' · '+courseCredit(g):''
  return who+g.title+' · '+(g.paid?'+'+cashLabel(g.paid)+credit:g.started?'Не успел · '+g.spent+' из '+g.minutes+' мин':'Пропустил')
}
export function gigPanel(s){
  const g=s.gig
  const status=gigStatus(s)
  const selected=s.current==='gig'
  const target=selected?(s.drift?.to??s.ranking.find(r=>r.key!=='gig').key):'gig'
  const fee=cost(s,target)
  const lack=fee>s.will+s.pending
  const action=fee?(selected?'Отказаться':'Взять')+' · '+fee+' ✧':s.pending?'Вернуть '+s.pending+' ✧':'Выбор Миши'
  const message=status==='complete'?'Готово. Оплата в конце этапа.':status==='late'?'Времени уже не хватит. Оплаты не будет.':
    selected?'В работе. При отказе · '+activities[target][0]:'Сейчас · '+activities[s.current][0]
  return `<section class="gig">
    <div><small>Разовый заказ · до ${stamp(s.times[10])}</small><b>+${cashLabel(g.price)}</b></div>
    ${g.friend?'<small class="contractCredit">'+people[g.friend].name+' · '+courseCredit(g)+'</small>':''}
    <strong>${g.title}</strong>
    <small>Нужно ${g.minutes} мин · за весь этап −12 энергии</small>
    <div><span>${message}</span>${status==='open'?`<button class="decide" data-key="${target}" ${lack?'disabled':''}>${action}</button>`:''}</div>
    ${status==='open'&&lack?'<small>Не хватает ✧</small>':''}
  </section>`
}
