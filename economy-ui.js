import {stamp} from './schedule.js'
import {mishapChoice,baskets,basketOffer,weeklyLimits,todaysTreat,treatChoice,statement,bills,reserved} from './economy.js'

const priceText=n=>n.toLocaleString('ru-RU')+' ₽'
const signedCash=n=>(n>0?'+':'')+priceText(n)
const entry=(title,value)=>'<div class="row"><span>'+title+'</span><b>'+value+'</b></div>'
const basketIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 10h20l-3 10H5zM6 10l4-7m8 7-4-7m-5 11v2m6-2v2"/></svg>'
const ticketIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2"/></svg>'
export function foodSupply(s){
  const n=s.market.stock
  return n?'Запас на '+priceText(n):'Продуктов в запасе нет'
}
export function treatPanel(s){
  const d=treatChoice(s)
  if(!d)return ''
  const item=todaysTreat(s)
  const button=d.changed?'Отменить':(d.buy?'Отговорить':'Уговорить')+' · 1 ✧'
  return `<div class="impulse">
    <button class="impulseText" data-act="budget"><small>${d.blocked?d.reason:d.changed?'Твоё решение':d.buy?'Миша хочет купить':'Миша пропустит'} ›</small>
      <b>${item.title} · ${priceText(item.price)}</b></button>
    ${!d.blocked||d.changed?'<button class="decide" data-act="treat" '+(!d.changed&&!s.will?'disabled':'')+'>'+button+'</button>':''}
    ${d.buy?'<small>Покупка учтена в прогнозе настроения</small>':''}
  </div>`
}
export function basketSheet(s,q){
  return `<div class="flex"><span class="jobArt">${basketIcon}</span><h2>Продукты на ${q.portions} порци${q.portions===3?'и':'й'}</h2></div>
    <p>Ингредиенты для домашней еды. При готовке Миша сначала берёт их из холодильника. Если не хватит, докупит только недостающее.</p>
    ${entry('По отдельности',priceText(q.portions*140))}${entry('Экономия',priceText(q.portions*140-q.price))}
    ${entry('Остаток после покупки',priceText(s.money-q.price))}
    <p class="note">Доставка сразу. Запас не портится. Мультиварка уменьшает расход со 140 до 110 ₽ за порцию. Заказы и перекусы оплачиваются отдельно.</p>
    ${q.reason?'<p class="warm">'+q.reason+'</p>':'<button class="wide" data-act="confirmBasket">Купить за '+priceText(q.price)+'</button>'}`
}
export function marketReceipts(s){
  return s.market.receipts.map(r=>entry((r.automatic?'Автозакупка':'Продукты')+' · '+baskets[r.id].portions+' порц.','−'+priceText(r.price))).join('')
}
export function expenseRows(f){
  return (f.allowance?entry('Из заработка · оплачиваемый отдых',priceText(f.allowance)):'')+(f.gig?.paid?entry(f.gig.friend?'Из заработка · заказ от друга':'Из заработка · разовый заказ',priceText(f.gig.paid)):'')+(f.sale?entry('Продажа квартиры',signedCash(f.sale)):'')+[['Еда без запаса',f.food],['Продукты в запас',f.baskets],['Досуг',f.fun],['Подарки друзьям',f.gifts],[f.incident?.title,f.incident?.paid],['Поездка за город',f.excursion],['Проезд',f.travel],['Дом и ремонт',f.home],['Переезд',f.move],['Покупка квартиры',f.purchase],[f.owned?'Содержание жилья':'Аренда',f.rent],['Связь и интернет',f.phone]]
    .filter(([,n])=>n).map(([title,n])=>entry(title,'−'+priceText(n))).join('')
}
function moneyHistory(s){
  const days=s.history.filter(h=>h.finance).slice(0,7).reverse()
  if(!days.length)return '<p class="note">Сравнение доходов и расходов появится после первого дня.</p>'
  const top=Math.max(1,...days.flatMap(h=>[h.finance.pay+(h.finance.sale||0),h.finance.cost]))
  const net=days.reduce((sum,h)=>sum+h.net,0)
  const bar=n=>'<i style="height:'+Math.round(100*n/top)+'%"></i>'
  return `<div class="line"><h3>Завершено дней · ${days.length}</h3><b>${signedCash(net)}</b></div>
    <div class="box">
    <div class="bars">${days.map(({day,finance:f})=>`<div><div>${bar(f.pay+(f.sale||0))}${bar(f.cost)}</div><small>${day}</small></div>`).join('')}</div>
    <div class="sub"><span class="value">● Доход</span><span>День</span><span class="warm">● Расходы</span></div>
    ${days.reverse().map(({day,finance:f})=>`<details><summary>День ${day} · ${signedCash(f.net)}</summary>${entry('Заработано',priceText(f.pay))}${expenseRows(f)}</details>`).join('')}</div>`
}
function foodShop(s){
  const m=s.market
  return `<section class="shop">
    <div class="flex"><span class="jobArt">${basketIcon}</span><div><h2>Продукты</h2><small>${foodSupply(s)}</small></div></div>
    <div class="track"><i style="width:${100*m.stock/1680}%"></i></div>
    <small>Домашняя порция стоит 140 ₽, с мультиваркой 110 ₽. За продукты из запаса второй раз платить не нужно.</small>
    <div class="baskets">${Object.keys(baskets).map(id=>{
      const q=basketOffer(s,id)
      return `<button data-basket="${id}" ${q.reason?'disabled':''}>${q.portions===3?'3 порции':'9 порций'}<b>${priceText(q.price)}</b><small>${q.reason||'Выгода '+priceText(q.portions*140-q.price)}</small></button>`
    }).join('')}</div>
    <label class="moneyToggle"><input type="checkbox" data-autofood ${m.auto?'checked':''}>Пополнять за 990 ₽</label>
    <small>Утром, если запас на 140 ₽ или меньше. Сначала Миша оставит деньги на сегодняшние счета.</small>
  </section>`
}
function leisure(s){
  const m=s.market,item=todaysTreat(s),d=treatChoice(s),past=s.log[6]?.treat
  const status=past?(past.price?'Куплено':'Пропущено')+' · '+past.reason:d?d.reason:s.done||s.i>=6?'Сегодня без предложения':'После работы в '+stamp(s.times[6])
  return `<section class="shop">
    <div class="flex"><span class="jobArt pen">${ticketIcon}</span><div><h2>Досуг</h2><small>${status}</small></div></div>
    ${d?treatPanel(s):'<p><b>'+item.title+' · '+priceText(item.price)+'</b></p>'}
    <p class="note">«${item.line}»<br>Настроение +${item.mood}${item.relief?' · стресс −'+item.relief:''}</p>
    <div class="sub"><span>За неделю</span><b>${priceText(m.spent)} из ${priceText(m.limit)}</b></div>
    <div class="track"><i style="width:${m.limit?Math.min(100,100*m.spent/m.limit):0}%"></i></div>
    <label class="pauseMode">Лимит с завтрашнего дня<select data-limit>${weeklyLimits.map(n=>'<option value="'+n+'" '+(n===m.nextLimit?'selected':'')+'>'+priceText(n)+'</option>').join('')}</select></label>
    <label class="moneyToggle"><input type="checkbox" data-pausetreat ${m.pause?'checked':''}>Пауза перед покупкой</label>
    <details><summary>От чего зависит решение?</summary><p class="note">Привычка тратить · ${m.habit}/100. Покупки её укрепляют, отказы ослабляют. Стресс, плохое настроение и реклама в ленте усиливают соблазн. Изменить решение можно за 1 ✧ до конца этапа «После работы». Тогда же пройдёт оплата.</p>
    <p class="note">Расходы на досуг обнуляются утром в день ${s.day+7-(s.day-1)%7}. Новый лимит учитывает уже потраченное. Миша не тратит на досуг деньги, нужные на оплату сегодняшних счетов.</p></details>
  </section>`
}
export function budgetPage(s){
  const f=statement(s)
  const next=s.day+(s.done?7-s.day%7:(7-s.day%7)%7)
  return `<div class="pad budget">
    <div class="line"><button class="link" data-act="leaveBudget">‹ Назад</button><button class="link" data-act="career">Карьера →</button></div>
    <h1>Деньги и магазины</h1>
    <section class="position">
      <div class="line"><small>На счету</small><small>За сегодня · ${signedCash(f.net)}</small></div>
      <h2>${priceText(s.money)}</h2>
      <div class="sub"><span>Поступления · ${priceText(f.pay+f.sale)}</span><span>Траты · ${priceText(f.cost)}</span></div>
      <details><summary>Выписка за день</summary>${entry('Было утром',priceText(s.opening.money))}${entry('Заработано',priceText(f.pay))}${expenseRows(f)}${entry('На счету',priceText(s.money))}</details>
      <small>${s.done?'Счета оплачены':('Вечером −'+priceText(reserved(s))+(s.housing.owned?' · содержание':' · аренда')+(bills(s.day)?' и связь':'')+'<br>После счетов останется <b class="'+(s.money<reserved(s)?'warm':'')+'">'+priceText(s.money-reserved(s))+'</b>')}</small>
      ${next!==s.day?'<small>День '+next+' · связь и интернет 350 ₽</small>':''}
    </section>
    ${mishapPanel(s)}
    ${f.incident?'<p class="note">'+incidentLabel(f.incident)+'</p>':''}
    ${mishapPause(s)}
    ${foodShop(s)}${leisure(s)}${moneyHistory(s)}
  </div>`
}

export function mishapPause(s){
  return `<label class="moneyToggle"><input type="checkbox" data-mishappause ${s.market.pauseMishaps?'checked':''}>Пауза при неожиданных расходах</label>`
}
export function incidentLabel(d){
  return d.title+' · '+d.action+' · '+(d.paid?'−'+priceText(d.paid):'энергия −'+d.energy)
}
export function mishapPanel(s){
  const d=mishapChoice(s)
  if(!d)return ''
  const paid=d.buyLabel+' · '+priceText(d.price)
  const free=d.fallback+' · −'+d.energy+' энергии'
  const reason=d.blocked?'Не хватит после оплаты счетов':d.changed?'Твоё решение':d.reason
  return `<section class="surprise">
    <small>${d.changed||d.blocked?'': 'Выбор Миши · '}${reason}</small>
    <b>${d.title}</b>
    <div>${d.buy?paid:free}</div>
    <button class="decide" data-act="mishap" ${!d.changed&&(d.blocked||!s.will)?'disabled':''}>
      ${d.changed?'Отменить · вернуть 1 ✧':(d.buy?free:paid)+' · 1 ✧'}</button>
    <small>${d.blocked&&d.changed?'После этапа вернётся 1 ✧':!d.changed&&!s.will?'Не хватает ✧':'Итог в '+stamp(s.times[3])+' · учтено в прогнозе'}</small>
  </section>`
}
