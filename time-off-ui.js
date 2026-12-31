import {rates,nextPosition} from './career.js'
import {activities} from './engine.js'
import {leaveBalance,weekdays,upcomingDays,offOptions} from './time-off.js'

const allowanceText=n=>n.toLocaleString('ru-RU')+' ₽'
export function offLabel(off){
  return off.title+' · '+(off.pay?'+'+allowanceText(off.pay):'без оплаты')
}
export function timeOffNotice(s){
  const off=s.timeOff.today
  if(!off)return ''
  return `<button class="jobHint offNotice" data-tab="1">${weekdays[(s.day-1)%7]} · ${offLabel(off)} ›</button>`
}
export function weekPanel(s){
  const t=s.timeOff,days=upcomingDays(s)
  const {available,remaining}=leaveBalance(s)
  const next=nextPosition(s.career)
  const amount=rates(s.career,next.job,next.rank).slow*2
  const vacation=days.filter(d=>d.off?.kind==='leave').map(d=>d.day)
  const holiday=days.find(d=>d.off?.kind==='holiday')
  const labels={weekend:'Вых',holiday:'Празд',leave:'Отп'}
  const restPlan=[3,5].map(i=>`<label class="pauseMode">${i===3?'До обеда':'После обеда'}
    <select data-free="${i}">${offOptions.map(k=>`<option value="${k}" ${t.plan[i]===k?'selected':''}>${activities[k][0]}</option>`).join('')}</select></label>`).join('')
  return `<section class="weekPanel">
    <label class="pauseMode"><b>График работы</b>
      <select data-week><option value="daily">Каждый день</option><option value="five" ${t.fiveDays?'selected':''}>5/2 · пн–пт</option></select>
    </label>
    <div class="weekStrip">${days.map(({day,off})=>`<div class="${off?.kind||''}" aria-label="День ${day} · ${off?.title||'Работа'}">
      <small>${weekdays[(day-1)%7]}</small><b>${day}</b><span>${off?labels[off.kind]:'Раб'}</span>
    </div>`).join('')}</div>
    ${holiday?`<div class="dayHoliday">День ${holiday.day} · ${holiday.off.title}</div>`:''}
    <small>${t.fiveDays?'Со следующего дня суббота и воскресенье свободны, без оплаты. Праздники оплачиваются.':'График действует с завтрашнего дня. Для выходных и праздников выбери 5/2.'}</small>
    <div class="leaveBox">
      <label class="pauseMode"><b>Отпуск · ${available} дн.</b>
        <select data-leave ${available?'':'disabled'}><option value="0">${t.booked?'Отменить':'Не назначен'}</option>
          ${[1,2,3].filter(n=>n<=available).map(n=>`<option value="${n}" ${t.booked===n?'selected':''}>${n===1?'1 день':n+' дня'}</option>`).join('')}
        </select>
      </label>
      ${vacation.length?`<b class="value">Дни отпуска · ${vacation.join(', ')}</b>`:''}
      <div class="track"><i style="width:${100*(1-remaining/2400)}%"></i></div>
      <small>До следующего дня отпуска · ${Math.floor(remaining/60)} ч ${remaining%60} мин практики</small>
    </div>
    <details><summary>Оплата и занятия в свободные дни</summary>
      <p>40 часов практики дают один день отпуска. Он начнётся в ближайший рабочий день. Будущие дни можно отменить. За праздник или отпуск Миша утром получает оплату за две смены в режиме «С перерывами». По завтрашней ставке это ${allowanceText(amount)} за день.</p>
      <p>Вместо смен можно запланировать два занятия. Вечерние подработки остаются доступны.</p>
      ${restPlan}
    </details>
  </section>`
}
