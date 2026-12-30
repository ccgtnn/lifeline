import {homes,fxHome,moveQuote,fromHome,capital,resale,dailyMargin} from './housing.js'
import {places,cityDay} from './city.js'
import {comfort} from './home.js'

const cashHome=n=>n.toLocaleString('ru-RU')+' ₽'
const deltaHome=n=>(n>0?'+':'')+n
const homeRow=(label,value)=>`<div class="row"><span>${label}</span><b>${value}</b></div>`
const homeIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18M5 21V4h10v17m0-12h5v12M8 8h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1"/></svg>'
export function addressLink(s){
  const p=fxHome(s),h=s.housing
  return `<button class="addressLink" data-act="housing"><i class="addressPic" style="--pos:${p.pos}"></i><span><b>${p.district} · ${p.area} м²</b>
    <small>${h.owned?'Своё жильё':'Аренда'} · ${cashHome(s.rent)}/день</small></span><strong>${h.pending?'Сделка':'Переезд'} ›</strong></button>`
}
export function moveNotice(s,staticText=false){
  const h=s.housing,p=h.pending,last=h.last
  let text=''
  if(p)text='Завтра · '+homes[p.id].title+' · '+(p.owned?'покупка':'аренда')
  else if(last?.day===s.day)text=last.failed?'Сделка отменена · не хватило денег':
    (last.from!==last.id?'Новоселье · ':h.owned?'Теперь своя · ':'Снова в аренде · ')+fxHome(s).title
  if(!text)return ''
  if(staticText)return `<div class="jobHint">${homeIcon} ${text}</div>`
  return `<button class="jobHint" data-act="housing">${homeIcon} ${text} ›</button>`
}
function routeComparison(s,id){
  const delay=cityDay(s.day+1).delay
  return Object.keys(places).map(k=>{
    const before=fromHome(s.housing.id,k,delay),after=fromHome(id,k,delay)
    return homeRow(places[k].title+'<small>'+after.mode+' · '+(after.fare?cashHome(after.fare):'бесплатно')+'</small>',before.road+' → '+after.road+' мин')
  }).join('')
}
function listing(s,id,owned){
  const h=s.housing,p=homes[id],q=moveQuote(s,id,owned)
  const daily=owned?p.upkeep:p.rent
  const current=id===h.id
  const label=current&&owned===h.owned?'Здесь живёт Миша':h.pending?(h.pending.id===id&&h.pending.owned===owned?'Сделка запланирована':'Сначала отмени заявку'):q?.short?'Не хватает '+cashHome(q.short):'Сравнить и выбрать ›'
  return `<article class="destination listing">
    <div class="cityPhoto building" style="--pos:${p.pos}"><div><small>${p.district} · ${p.area} м² · Престиж ${p.prestige}/5</small><h2>${p.title}</h2></div></div>
    <div class="cityBody">
      <div class="line"><b>${owned?cashHome(p.price):cashHome(p.rent)+' в день'}</b><small>${owned?'Содержание '+cashHome(p.upkeep)+'/день':current?(h.owned?'После продажи':'Сейчас'):'Переезд '+cashHome(p.move)}</small></div>
      <p>${p.note}</p>
      <div class="traits"><span>Уют ${comfort(s.home,p)}%</span><span>Сон ${deltaHome(p.sleep)} п. п.</span><span>Стресс ${deltaHome(p.stress)}</span></div>
      ${q?`<button class="wide ${q.short?'compareOnly':''}" data-listing="${id}">${label}${q.short?' ›':''}</button>`:`<div class="sub">${label}</div>`}
    </div>
  </article>`
}
export function housingPage(s,owned){
  const h=s.housing,p=fxHome(s),pending=h.pending
  const quote=pending&&moveQuote({...s,housing:{...h,pending:null}},pending.id,pending.owned)
  return `<div class="pad realty">
    <div class="line"><button class="link" data-act="leaveHousing">‹ Назад</button><small>Екатеринбург · День ${s.day}</small></div>
    <h1>Жильё</h1>
    <div class="position"><b>${p.title} · ${p.district}</b>
      <div class="sub"><span>${h.owned?'Содержание':'Аренда'}</span><b>${cashHome(s.rent)} в день</b></div>
      <div class="sub"><span>На счету</span><b>${cashHome(s.money)}</b></div>
      ${h.owned?homeRow('Капитал<small>С учётом продажи за '+cashHome(resale(h))+'</small>',cashHome(capital(s))):''}
      ${pending?`<section class="booking"><b>Завтра · ${homes[pending.id].title}</b>
      <small>${pending.owned?'Покупка':'Аренда'}${pending.sale?' с продажей нынешней квартиры':''} · ${cashHome(pending.daily)} в день</small>
      <p class="${quote.short?'warm':''}">${quote.short?'До сделки не хватает '+cashHome(quote.short):'Останется после сделки · '+cashHome(quote.after)}</p>
      <button class="link" data-act="cancelMove">Отменить без потерь</button></section>`:moveNotice(s,true)}
    </div>
    <div class="housingModes">${['Аренда','Покупка'].map((text,i)=>`<button data-tenure="${i}" aria-pressed="${owned===!!i}">${text}</button>`).join('')}</div>
    <small>Можно выбрать одну квартиру. ${h.owned?'При смене жилья нынешняя квартира продаётся за 90% цены.':'Мебель и техника переезжают вместе с Мишей.'}</small>
    ${Object.keys(homes).map(id=>listing(s,id,owned)).join('')}
    <p class="note">Уют рассчитан с нынешними вещами и чистотой. Сон и стресс показаны относительно стартовой однушки. Престиж — оценка района в игре. Все цены и маршруты условные.</p>
  </div>`
}
export function moveSheet(s,q){
  const p=homes[q.id],old=fxHome(s)
  const margin=dailyMargin(s,q.daily)
  return `<div class="realty">
    <small>${q.owned?'Покупка':'Аренда'} · ${p.district}</small><h2>${p.title}</h2>
    ${homeRow('На счету',cashHome(s.money))}
    ${q.reserve?homeRow('Сегодняшние счета','−'+cashHome(q.reserve)):''}
    ${q.sale?homeRow('Продажа · '+old.title,'+'+cashHome(q.sale)):''}
    ${q.price?homeRow('Покупка','−'+cashHome(q.price)):''}
    ${q.fee?homeRow('Переезд','−'+cashHome(q.fee)):''}
    ${homeRow('После сделки',cashHome(q.after))}
    <small>Без будущих доходов, покупок и автозакупки. На завтрашние счета нужно оставить ${cashHome(q.nextBills)}.</small>
    <h3>Каждый день</h3>
    ${homeRow('Плата за жильё',cashHome(s.rent)+' → '+cashHome(q.daily))}
    ${homeRow('Уют',comfort(s.home,old)+'% → '+comfort(s.home,p)+'%')}
    ${homeRow('Влияние района на сон',deltaHome(p.sleep-old.sleep)+' п. п.')}
    ${homeRow('Стресс от района',deltaHome(p.stress-old.stress))}
    ${margin?`<p class="${margin.amount<0?'warm':'value'}">Остаток за день ≈ ${cashHome(margin.amount)}</p>
      <small>По доходам и тратам за последние ${margin.count} дн. с новой платой за жильё. Связь учтена по 50 ₽ в день. Без крупных покупок и ремонта, проезд по прежним расходам.</small>`:''}
    ${q.from!==q.id?'<details><summary>Дорога завтра · туда и обратно</summary>'+routeComparison(s,q.id)+'</details>':''}
    ${q.sale?'<p class="warm">Миша продаст нынешнюю квартиру за 90% цены. Обратная покупка обойдётся дороже.</p>':''}
    ${q.short?'<p class="warm">Не хватает '+cashHome(q.short)+' с учётом счетов.</p>':`<p class="note">Сделка пройдёт утром в день ${q.day}. До этого её можно отменить. Если денег не хватит, всё останется как было.</p>
      <button class="wide" data-act="confirmMove">${q.sale?'Продать и ':''}${q.sale?(q.owned?'купить':'снять'):(q.owned?'Купить':'Снять')} завтра</button>`}
  </div>`
}
