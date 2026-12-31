import {companionBlock,companionReply,favoriteTrip,tripGain} from './companions.js'
import {people} from './social.js'
import {portrait} from './social-ui.js'
import {destinations,excursionQuote,travelDays} from './excursions.js'
import {cityDay} from './city.js'
import {stamp,span,minutesIn} from './schedule.js'
import {weekdays} from './time-off.js'

const routeTitle=q=>destinations[q.id].name+(q.friend?' · '+people[q.friend].name:'')
function companionPicker(s,b){
  const selected=b.friend
  return `<section class="companions">
    <div class="sub"><b>Кого позвать?</b><span>Каждый платит за себя</span></div>
    ${Object.keys(s.social.friends).map(id=>{
      const block=companionBlock(s,id,b.day)
      const picked=selected===id
      const detail=block||(favoriteTrip(id)===b.id?'Любимое место':'Близость')+' · до +'+tripGain(id,b.id)
      const days=people[id].days.map(n=>weekdays[n-1]).join(', ')
      return `<button class="companion" data-companion="${picked?'':id}" aria-pressed="${picked}" ${block&&!picked?'disabled':''}>
        ${portrait(id)}<span><b>${people[id].name}</b><small>${detail}</small>${block?'<small>Свободные дни · '+days+'</small>':''}</span>
        <strong>${picked?'Ехать одному':block?'':'Позвать'}</strong></button>`
    }).join('')}
    <p aria-live="polite">${selected?(companionBlock(s,selected,b.day)?'Пока поедет только Миша. Проверь дружбу до выезда.':'«'+companionReply(selected)+'»'):'Можно поехать одному. Для приглашения нужна дружба от 35.'}</p>
  </section>`
}
function morningPostcard(s){
  const q=s.history[0]?.excursion
  if(s.i!==0||s.done||!q?.reply||q.day!==s.day-1)return ''
  return `<button class="friendLink recap postcard" data-act="trips" data-memories>${portrait(q.friend)}<span><b>${people[q.friend].name} · ${destinations[q.id].name}</b><small>«${q.reply}»</small></span><strong>›</strong></button>`
}
export function excursionLink(s){
  const b=s.trips.booking
  const label=b?routeTitle(b)+' · день '+b.day:'Выбрать маршрут'
  return `<button class="excursionLink" data-act="trips"><i class="tripArt" style="--tile:${destinations[b?.id||'lake'].pos}"></i><span>За город<small>${label}</small></span><b>›</b></button>`
}
export function excursionPage(s,selected){
  const days=travelDays(s),b=s.trips.booking
  const day=days.find(d=>d.day===selected)?.day??b?.day??days[0]?.day
  const times=day===s.day?s.times:s.nextTimes
  const counts=s.trips.visits
  const past=s.history.filter(h=>h.excursion?.paid)
  return `<div class="pad tripsPage">
    <div class="line"><button class="link" data-act="leaveTrips">‹ Назад</button><small>Посещено · ${Object.keys(counts).length} из 4</small></div>
    <h1>За город</h1>
    ${day?`<label class="pauseMode">Поездка<select data-tripday>${days.map(d=>`<option value="${d.day}" ${d.day===day?'selected':''}>${weekdays[(d.day-1)%7]} · день ${d.day} · ${d.off.title}</option>`).join('')}</select></label>
    <div class="sub"><span>${stamp(times[5])} – ${stamp(times[6])} · после обеда</span><span>${cityDay(day).weather}</span></div>`:
    '<p class="note">Для поездки нужен свободный день. Выбери график 5/2 или возьми отпуск в «Плане».</p><button class="link" data-tab="1">Открыть план →</button>'}
    ${b?`<div class="tripBooked"><span>День ${b.day} · ${routeTitle(b)}</span><button class="link" data-act="cancelTrip">Отменить поездку</button></div>`:''}
    ${b&&b.day===day?companionPicker(s,b):day?'<small>Выбери маршрут, чтобы позвать друга.</small>':''}
    ${day?`<label class="moneyToggle"><input type="checkbox" data-trippause ${s.trips.pause?'checked':''}>Пауза перед выездом</label>`:''}
    <div class="tripGrid">${Object.entries(destinations).map(([id,p])=>{
      const q=day?excursionQuote(s,id,day):p
      const picked=b?.id===id&&day===b.day
      return `<section class="tripCard ${picked?'chosen':''}">
        <div class="tripArt" style="--tile:${p.pos}"></div>
        <div class="tripInfo"><b>${p.name}</b>
        <small>${q.price} ₽ · дорога ${q.road} мин</small>
        ${day&&!q.reason?'<small>На месте · '+q.stay+' мин</small>':''}
        <small>Настроение +${q.mood}<br>Стресс −${q.calm} · силы −${q.energy}</small>
        ${day?`<button class="decide" data-excursion="${id}" data-day="${day}" ${picked||q.reason?'disabled':''}>${q.reason|| (picked?'✓ В плане':b?'Заменить':'Запланировать')}</button>`:''}</div>
      </section>`
    }).join('')}</div>
    <p class="note">Билет включает путь туда и обратно. Оплата при выезде. Миша может передумать. Изменить его выбор можно до отправления. Поездка займёт весь этап до вечера.</p>
    ${past.length?'<h3 id="memories">Воспоминания за две недели</h3>'+past.map(h=>'<div class="box"><b>День '+h.day+' · '+routeTitle(h.excursion)+'</b><p>«'+h.excursion.story+'»</p>'+(h.excursion.reply&&h.day<s.day?'<small>Наутро · '+people[h.excursion.friend].name+'<br>«'+h.excursion.reply+'»</small>':'')+'</div>').join(''):''}
  </div>`
}
export function excursionStatus(s){
  const q=s.trips.active
  if(!q)return ''
  if(q.reason)return q.reason
  if(!q.paid)return s.current==='excursion'?'Билет при выезде · '+q.price+' ₽':'Миша останется дома'
  const spent=minutesIn(s)*s.elapsed/span(s)
  if(spent<q.road/2)return 'В пути · прибытие в '+stamp(s.times[5]+q.road/2)
  if(spent<q.road/2+q.stay)return 'На месте · до '+stamp(s.times[6]-q.road/2)
  return 'Дорога домой · до '+stamp(s.times[6])
}
export function excursionPanel(s){
  const q=s.trips.active
  const r=s.log[5]?.excursion
  if(q)return `<section class="tripProgress">${q.friend?portrait(q.friend):''}<div><b>${routeTitle(q)}</b><small id="tripStatus">${excursionStatus(s)}</small>${q.soloReason?'<small>Без компании · '+q.soloReason+'</small>':''}</div></section>`
  if(r&&(s.i===6||s.done))return `<button class="mindLink" data-act="trips" ${r.paid?'data-memories':''}><b>${excursionLabel(r)} ›</b>${r.story?'<span>«'+r.story+'»</span>':''}</button>`
  return morningPostcard(s)+(!s.done&&s.timeOff.today&&[0,3,4].includes(s.i)?excursionLink(s):'')
}
export const excursionLabel=q=>routeTitle(q)+' · '+(q.paid?'−'+q.paid+' ₽':q.reason)
