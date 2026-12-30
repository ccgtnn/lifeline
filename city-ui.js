import {localPerson} from './social-ui.js'
import {places,cityDay,routeFor,outing,remainingEvening} from './city.js'
import {stamp,span,minutesIn} from './schedule.js'
import {cost} from './engine.js'

const pinIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
export function cityChip(s){
  const e=cityDay(s.day)
  return `<button class="cityChip" data-act="city">${pinIcon}<span>Город<small>${e.weather}</small></span></button>`
}
export function travelStatus(s){
  const t=s.city.trip||s.city.route
  const p=places[t.id]
  const elapsed=s.city.trip?(s.elapsed-t.start)*minutesIn(s)/span(s):0
  const back=(span(s)-s.elapsed)*minutesIn(s)/span(s)
  if(!s.city.trip)return 'Выход · '+p.title
  if(elapsed<t.road/2)return (t.mode||p.mode)+' · прибытие в '+stamp(s.times[8]+Math.ceil(t.start*minutesIn(s)/span(s))+t.road/2)
  if(back<=t.road/2)return 'Дорога домой · до '+stamp(s.times[9])
  return p.title+' · до '+stamp(s.times[9]-t.road/2)
}
export function cityThought(s){
  const t=s.city.trip
  if(!t)return s.city.route.event?'Хочу успеть на «'+s.city.route.event+'». Пока ещё есть время.':'Пора выйти из дома. Пройдусь немного.'
  if((s.elapsed-t.start)*minutesIn(s)/span(s)<t.road/2)return t.fare?'Хорошо, что удалось сесть у окна.':'Сегодня пойду через двор. Там тише.'
  if(remainingEvening(s)<t.road/2)return 'Пора домой. Хорошо, что выбрался.'
  return t.story
}
export function walkNote(s){
  const v=s.log[8]?.visit
  if(v)return `<button class="mindLink" data-act="city"><b>${places[v.id].title} · ${v.success?v.stay+' мин на месте':'Вернулся раньше'} ›</b><span>${v.success?v.story:'Не успел задержаться.'}</span></button>`
  if(s.done||s.i>=8)return ''
  const e=cityDay(s.day)
  return `<button class="jobHint" data-act="city">${pinIcon} ${s.city.once?'В плане · '+places[s.city.once].title:'Сегодня · '+e.title} ›</button>`
}
export function cityPage(s){
  const c=s.city
  const now=s.i===8&&!s.done&&!c.trip&&!!c.route
  const later=s.done||s.i>8||!!c.trip||s.i===8&&!c.route
  const day=s.day+Number(later)
  const times=later?s.nextTimes:s.times
  const minutes=now?remainingEvening(s):times[9]-times[8]
  const e=cityDay(day)
  const live=c.trip&&!c.trip.ended
  const promised=s.i<8&&s.social.invite?.status==='accepted'
  const order=[e.id,...Object.keys(places).filter(id=>id!==e.id)]
  return `<div class="pad town">
    <div class="line"><button class="link" data-act="leaveCity">‹ Назад</button><small>Екатеринбург · ${e.weather}</small></div>
    <h1>${later?'Афиша на завтра':'Сегодня в городе'}</h1>
    ${promised?'<button class="link" data-act="friends">Встреча с другом · изменить →</button>':''}
    ${c.once?'<p class="value">В плане · '+places[c.once].title+'</p>':''}
    ${live?'<p class="alert">Миша уже вышел · '+places[c.trip.id].title+'</p>':''}
    <div class="sub"><span>Свободный вечер · ${stamp(times[8])}–${stamp(times[9])}</span><b>${minutes} мин</b></div>
    <small>Дорога и цена указаны туда и обратно. ${e.delay?'В дождь транспорт идёт на 10 минут дольше.':'Вход везде бесплатный.'}</small>
    <label class="moneyToggle"><input type="checkbox" data-citypause ${c.pause?'checked':''}>Пауза перед свободным вечером</label>
    ${order.map(id=>{
      const r=routeFor(s,id,day,minutes),p=places[id],d=outing(r,minutes)
      const chosen=now?s.current==='walk'&&c.route.id===id:c.once===id
      const price=now?cost(s,'walk'):0
      const reason=!now&&chosen?'':r.reason||(now&&price>s.will+s.pending?'Не хватает ✧':'')
      const text=now?(chosen?'Уже выбрано':'Выйти сейчас'+(price?' · '+price+' ✧':'')):chosen?'✓ В плане · отменить':later?'Выбрать на завтра':'В план на сегодня'
      return `<article class="destination">
        <div class="cityPhoto" style="--pos:${p.pos}"><div><small>${p.district} · ${c.visits[id]?'Визитов '+c.visits[id]:'Новое место'}</small><h2>${p.title}</h2></div></div>
        <div class="cityBody">
        ${r.event?'<b class="warm">'+r.event+(later?' · завтра':' · сегодня')+'</b>':''}
        <div class="sub"><span>${r.mode} · ${r.road} мин · ${r.fare?r.fare+' ₽':'бесплатно'}</span><b>${r.stay>=15?r.stay+' мин на месте':''}</b></div>
        ${r.stay>=15?'<small>Энергия '+d.energy+' · настроение +'+d.mood+' · стресс −'+d.calm+'</small>':''}
        ${localPerson(s,id,day)}
        <button class="wide" data-place="${id}" ${promised||reason||now&&chosen?'disabled':''}>${promised?(chosen?'Встреча запланирована':'На вечер уже есть планы'):reason||text}</button></div>
      </article>`
    }).join('')}
    <h3>Обычный распорядок</h3>
    <label class="pauseMode">Каждый вечер<select data-favorite><option value="" disabled>По расписанию</option>${Object.entries(places).map(([id,p])=>'<option value="'+id+'" '+(s.plan[8]==='walk'&&c.favorite===id?'selected':'')+'>'+p.title+'</option>').join('')}</select></label>
    <button class="link" data-tab="1">Изменить ежедневный план →</button>
    <p class="note">Разовая прогулка важнее обычного плана. Миша может остаться дома или сам выбрать событие дня. Если на выбранный маршрут не хватит денег или времени, он рассмотрит ближайшую пешую прогулку. На месте нужно провести хотя бы 15 минут.</p>
    <p class="note">Билет оплачивается при выходе. Если передумаешь в пути, деньги за билет не вернутся. После возвращения снова выйти в тот же вечер нельзя.</p>
    ${c.last?'<h3>Последнее впечатление</h3><p>День '+c.last.day+' · '+places[c.last.id].title+'</p><p class="quote">'+c.last.story+'</p>':''}
  </div>`
}
