import {assessLife,lifeTarget} from './life.js'

const lifeTitles={body:'Здоровье',mind:'Спокойствие',friends:'Дружба',purpose:'Время для себя',home:'Жильё',money:'Капитал'}
const hobbyNames={sport:'Тренировки',book:'Чтение',walk:'Прогулки',study:'Учёба'}
const lifeCash=n=>n.toLocaleString('ru-RU')+' ₽'
function lifeHint(l,s){
  const {checks:c}=l
  if(!c.body)return l.missed?'Запланируй три приёма пищи.':l.debt>=30?'Ложись раньше, чтобы выспаться.':s.plan.includes('sport')?'Помоги Мише выполнить тренировку из плана.':'Добавь тренировку после работы.'
  if(!c.mind)return 'Оставь время на отдых после работы.'
  if(!c.friends)return 'Позвони другу или встреться с ним в городе.'
  if(!c.purpose)return !s.done&&!l.wish?'Загляни в «Что на душе» и помоги Мише исполнить желание.':l.favorite?'Выдели время на занятие «'+hobbyNames[l.favorite]+'» ещё на день.':'Попробуй чтение, учёбу, спорт или прогулку.'
  if(!c.money)return 'До цели по капиталу ещё '+lifeCash(lifeTarget.wealth-l.wealth)+'. Проверь, доступно ли повышение.'
  if(!c.home)return 'Пора присмотреть квартиру в Центре или на ВИЗе.'
  if(!c.score){
    const tips={body:'Верни в план спорт и полноценный сон.',mind:'Попробуй заменить одну смену в фокусе работой с перерывами.',friends:'Запланируй встречу с другом.',purpose:'Выдели время на желание Миши.',home:'Подними уют уборкой или обустройством квартиры.'}
    return tips[Object.keys(tips).sort((a,b)=>l.parts[a]-l.parts[b])[0]]
  }
  return 'Все условия выполнены. Сохраняй этот ритм.'
}
function lifeView(s){
  const final=s.done&&s.history[0]?.life
  const l=final||assessLife(s)
  const series=Math.min(lifeTarget.days,final?l.streak:s.history[0]?.life?.streak||0)
  return {l,series,stamp:final?'Итог дня':'Предварительно',hint:s.victoryDay===s.day?'«Я бы прожил эту неделю ещё раз». Можно играть дальше.':lifeHint(l,s)}
}
export function lifeCard(s){
  const {l,series,stamp,hint}=lifeView(s)
  const prev=s.history.find(h=>h.day===s.day-1)?.life
  const diff=l.score-prev?.score
  return `<button data-act="life" class="lifeCard">
    <span class="lifeDial" style="--pct:${l.score}%"><b>${l.score}</b></span>
    <span><b>${s.victoryDay?'Полное счастье · день '+s.victoryDay:'Счастье и цели'} ›</b>
    <small>${stamp}${diff?' · '+(diff>0?'+':'')+diff+' за день':''} · ${series}/7 дней</small>
    <span>${hint}</span></span></button>`
}
export function lifeSheet(s){
  const {l,series,stamp,hint}=lifeView(s),t=lifeTarget
  const history=s.history.filter(h=>h.life).slice(0,7).reverse()
  const info={
    body:'Форма '+l.fitness+' · Недосып '+l.debt+' мин · Пропусков еды '+l.missed,
    mind:'Стресс '+l.stress+' · Выгорание '+l.burnout,
    friends:'Самая крепкая связь '+l.bond+' · Одиночество '+l.lonely,
    purpose:(l.favorite?hobbyNames[l.favorite]+' · '+l.times+' дн.':'Увлечение ещё не определилось')+' · Желаний исполнено '+l.wishes,
    home:'Престиж '+l.prestige+'/5 · Уют '+l.cozy+'%',
    money:lifeCash(l.wealth)+' с учётом продажи жилья'
  }
  return `<section class="lifeSheet">
    <small>${stamp} · День ${s.day}</small>
    <h2>${s.victoryDay?'Полное счастье достигнуто!':'Счастье · '+l.score+' из 100'}</h2>
    ${s.victoryDay?'<p>Миша достиг цели на '+s.victoryDay+'-й день. Победа сохранится, даже если жизнь изменится. Сейчас счастье '+l.score+'/100.</p>':''}
    <b>Серия · ${series} из 7 дней</b>
    <div class="lifeWeek">${Array.from({length:t.days},(_,i)=>'<i class="'+(i<series?'lit':'')+'"></i>').join('')}</div>
    <p>Семь вечеров подряд набирай от ${t.score} баллов счастья и выполняй все шесть условий.</p>
    <p class="lifeTip">${hint}</p>
    ${Object.entries(lifeTitles).map(([k,label])=>{
      const goal=k==='home'?'Престиж от '+t.prestige:k==='money'?'От '+lifeCash(t.wealth):'От '+t[k]+' баллов'
      return `<div class="lifePart"><div class="line"><b>${label} · ${l.parts[k]}</b><small class="${l.checks[k]?'value':'warm'}">${l.checks[k]?'✓ ':''}${goal}</small></div>
        <div class="lifeTrack"><i style="width:${l.parts[k]}%"></i></div><small>${info[k]}</small></div>`
    }).join('')}
    <details><summary>Как складывается счастье?</summary>
    <p>У всех шести оценок одинаковый вес. Каждая даёт до 100 баллов. Считается их среднее.</p>
    <p>Любимое занятие — то, которому Миша посвящал больше всего дней за последнюю неделю. Учитываются чтение, тренировки, учёба и прогулки, если они заняли хотя бы половину этапа. Каждый день любимого занятия даёт 15 баллов, каждое исполненное желание ещё 10. Засчитываются до четырёх дней каждого вида.</p>
    <p>Подойдёт и съёмное жильё. В капитал входит 90% цены своей квартиры. Для победы нужен капитал от 500 000 ₽ и район с престижем от 4. Серия обновляется после вечерних счетов.</p></details>
    ${history.length?'<h3>Счастье по вечерам</h3><div class="lifeChart">'+history.map(h=>'<div><b>'+h.life.score+'</b><i style="height:'+Math.max(2,h.life.score*.64)+'px"></i><small>Д'+h.day+'</small></div>').join('')+'</div>':''}
  </section>`
}
