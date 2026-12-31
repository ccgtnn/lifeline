import {interests,hobbySteps,hobbyBonus,hobbyDay} from './hobbies.js'

const hobbyTime=m=>m<60?m+' мин':Math.floor(m/60)+' ч'+(m%60?' '+m%60+' мин':'')
const hobbyCount=s=>Object.values(s.hobbies.skills).reduce((n,p)=>n+p.earned.length,0)
const hobbyTitle=id=>interests[id]?.name||'Без приоритета'
const hobbyArt=id=>`<i class="hobbyArt" style="--tile:${interests[id].pos}" aria-hidden="true"></i>`
const awardTitle=r=>interests[r.id].awards[r.award-1][0]
export function hobbyLink(s){
  return `<button class="summaryFood" data-act="hobbies">Увлечения <span>Достижения · ${hobbyCount(s)}/12 ›</span></button>`
}
export function hobbyLog(r){
  if(!r)return ''
  return `<small>${hobbyTitle(r.id)} · +${r.minutes} мин${r.award?' · ★ '+awardTitle(r):''}</small>`
}
export function hobbyHistory(d){
  if(!d?.minutes)return ''
  return '<small>Увлечения · '+hobbyTime(d.minutes)+'</small>'+d.awards.map(r=>'<small class="warm">★ '+awardTitle(r)+'</small>').join('')
}
export function hobbyNotice(s){
  const recent=s.log.at(-1)?.hobby
  const awards=s.done?hobbyDay(s.log).awards:recent?.award?[recent]:[]
  if(!awards.length)return ''
  return awards.map(r=>`<button class="awardNotice" data-act="hobbies" data-interest="${r.id}">${hobbyArt(r.id)}
    <span><small>${hobbyTitle(r.id)} · уровень ${r.award}</small><b>★ ${awardTitle(r)}</b></span><strong>›</strong></button>`).join('')
}
function hobbyBar(label,value,target,caption){
  return `<div class="sub"><span>${label}</span><span>${caption}</span></div>
    <div class="lifeTrack"><i style="width:${Math.min(100,value/target*100)}%"></i></div>`
}
export function hobbiesPage(s,selected){
  const {focus,next,skills}=s.hobbies
  const id=selected||next||focus||'book'
  const info=interests[id],skill=skills[id],level=skill.earned.length,goal=hobbySteps[level]
  const today=s.log.reduce((sum,r)=>sum+(r.hobby?.id===id?r.hobby.minutes:0),0)
  return `<div class="pad hobbyPage">
    <div class="line"><button class="link" data-act="leaveHobbies">‹ Назад</button><small>Достижения · ${hobbyCount(s)}/12</small></div>
    <h1>Увлечения</h1>
    <div class="hobbyTabs">${Object.entries(interests).map(([k,p])=>
      `<button data-hobby="${k}" aria-pressed="${id===k}">${hobbyArt(k)}<b>${p.name}</b><small>${next===k?'★ ':''}Ур. ${skills[k].earned.length}</small></button>`).join('')}</div>
    <section class="hobbyDetail">
      <div class="line"><b>${info.name} · ${level}/3</b><small>Сегодня · ${hobbyTime(today)}</small></div>
      ${goal?`<p>До достижения «${info.awards[level][0]}»</p>
        ${hobbyBar('Практика',skill.minutes,goal.minutes,hobbyTime(skill.minutes)+' / '+hobbyTime(goal.minutes))}
        ${hobbyBar('Дней с занятием',skill.days,goal.days,skill.days+' / '+goal.days)}`:
        `<p>Все достижения открыты</p><small>Всего · ${hobbyTime(skill.minutes)} за ${skill.days} дн.</small>`}
      <p class="note">${info.tip}</p>
      <button class="wide" data-focus="${next===id?'':id}">${next===id?'Снять приоритет':'Выбрать с завтрашнего дня'}</button>
      <div class="hobbyPlan" aria-live="polite">Сегодня · ${hobbyTitle(focus)}<br>Завтра · ${hobbyTitle(next)}</div>
      <small>Если дать приоритет этому занятию, Миша охотнее выберет его сам. Бонус +${hobbyBonus(skill)} действует до первого успешного занятия за день.</small>
    </section>
    <h3>Достижения</h3>
    ${info.awards.map(([title,line],i)=>{
      const day=skill.earned[i],step=hobbySteps[i]
      return `<div class="hobbyMedal ${day?'earned':''}"><i aria-hidden="true">${day?'★':i+1}</i>
        <div><b>${title}</b><small>${day?'День '+day+' · «'+line+'»':hobbyTime(step.minutes)+' · минимум '+step.days+' дн.'}</small></div></div>`
    }).join('')}
    <details><summary>Как набирается опыт?</summary>
      <p>Занятие должно быть основным и занять хотя бы половину этапа. Учитываются полные минуты практики. Для успешной прогулки или загородной поездки считаем только время на месте. За день можно накопить минуты за несколько этапов, сам день засчитается один раз.</p>
      <p>Приоритет действует с утра, пока ты его не сменишь. Начальный бонус +6. Каждый уровень прибавляет ещё 4. Бонус не действует перед сном и не отвлекает от принятой встречи, запланированной поездки, просьбы или заказа.</p>
      <p>Достижения сохраняются. Для счастья по-прежнему важна регулярность за последние семь дней. Загородные поездки дают опыт прогулок, но в недельную оценку не входят.</p>
    </details>
  </div>`
}
