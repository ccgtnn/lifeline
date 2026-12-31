import {people} from './social.js'
import {portrait} from './social-ui.js'
import {interests} from './hobbies.js'
import {professions,rankFor} from './career.js'
import {stamp} from './schedule.js'
import {networks,referralTerms,referralDate,nextReferral,referralStory} from './referrals.js'

const contractCash=n=>n.toLocaleString('ru-RU')+' ₽'
export const courseCredit=r=>professions[r.course].course+' · +'+r.points+' балла'
export function referralLink(s){
  const {today,portfolio}=s.referrals
  return `<button class="summaryFood referralsLink" data-act="referrals">Заказы от друзей <span>${today?'Сегодня · '+people[today.friend].name:'Портфолио · '+portfolio.length+'/8'} ›</span></button>`
}
export function referralNote(s){
  const r=s.referrals.today
  if(s.i===0){
    const last=s.referrals.portfolio.at(-1)
    if(last?.day===s.day-1)return `<button class="friendLink recap referralReply" data-act="referrals">${portrait(last.friend)}
      <span><b>${people[last.friend].name} · заказ принят</b><small>«${referralStory(last)[2]}»</small></span><strong>›</strong></button>`
  }
  if(!r||![0,8].includes(s.i))return ''
  return `<button class="friendLink recap referralNote" data-act="referrals">${portrait(r.friend)}
    <span><small>${people[r.friend].name} · заказ в ${stamp(s.times[9])}</small><b>${r.title}</b>
    <small>${r.minutes} мин · <em>+${contractCash(r.price)}</em></small><small>${courseCredit(r)}</small></span><strong>›</strong></button>`
}
function networkRow(s,id){
  const net=networks[id],f=s.social.friends[id],r=nextReferral(s,id)
  const completed=s.referrals.portfolio.filter(p=>p.friend===id).length
  const req=referralTerms[completed]
  const skill=s.hobbies.skills[net.interest]
  const active=s.referrals.today?.friend===id
  const status=!f?'Сначала познакомьтесь':!r?'Оба заказа выполнены':active?'Сегодня в '+stamp(s.times[9]):
    f.missedDay?'Сначала нужно помириться':!r.ready?'Условия пока не выполнены':
    s.nextTimes[10]-s.nextTimes[9]<r.minutes?'Увеличь этап «Время для себя»':'Условия выполнены'
  return `<section class="networkRow">
    <div class="resident">${portrait(id)}<span>${people[id].name} · ${completed}/2<small>${professions[net.course].title}</small></span></div>
    ${req?`<b>${net.jobs[completed][0]}</b>
    <small>${req.minutes} мин · ${contractCash(req.price)} · +${req.points} балла курса</small>
    <div class="networkGate"><span class="${f?.points>=req.bond?'met':''}">${f?.points>=req.bond?'✓ ':''}Близость от ${req.bond} · сейчас ${f?.points??0}</span>
      <span class="${skill.earned.length>=req.level?'met':''}">${skill.earned.length>=req.level?'✓ ':''}${interests[net.interest].name} от ур. ${req.level} · сейчас ${skill.earned.length}</span></div>`:''}
    <small class="${active||r?.ready||completed===2?'value':'warm'}">${status}</small>
  </section>`
}
function careerOpportunity(s,id){
  const c=s.career,p=professions[id],rank=rankFor(c,id)
  if(c.job===id)return '<small>Текущая работа · '+p.grades[c.rank][0]+'</small>'
  const hint=rank>=0?'Доступна вакансия · '+p.grades[rank][0]:
    'Для старта · '+c.progress[id].points+' из '+p.grades[0][1]+' баллов курса'
  if(c.target===id)return '<small>'+hint+' · '+(rank>=0?'Выход завтра':'Цель выбрана')+'</small>'
  return `<div class="nextJob"><small>${hint}</small><button class="link" data-track="${id}">Условия · ${p.title} →</button></div>`
}
export function referralsPage(s){
  const {today:r,portfolio}=s.referrals
  const next=Math.max(s.day+1,referralDate(s))
  const last=s.log[9]?.gig
  return `<div class="pad referralPage">
    <div class="line"><button class="link" data-act="leaveReferrals">‹ Назад</button><small>Выполнено · ${portfolio.length}/8</small></div>
    <h1>Заказы от друзей</h1>
    ${r?`<section class="contract">
      <div class="resident">${portrait(r.friend)}<span>${people[r.friend].name}<small>Сегодня · ${stamp(s.times[9])} – ${stamp(s.times[10])}</small></span></div>
      <p>«${referralStory(r)[1]}»</p><b>${r.title}</b>
      <div class="sub"><span>${r.minutes} мин</span><b>+${contractCash(r.price)}</b></div>
      <small>${courseCredit(r)}</small>
      <button class="wide" data-tab="0">${s.i===9?'Вернуться к выбору':'К сегодняшнему дню'} →</button>
    </section>`:''}
    ${!r&&last?.friend&&!last.paid?'<p class="note">Сегодня заказ пропущен. Штрафа нет. Друг может предложить его снова.</p>':''}
    <label class="moneyToggle"><input type="checkbox" data-gigpause ${s.pauseGigs?'checked':''}>Пауза перед разовым заказом</label>
    <p class="note">В начале этапа «Время для себя» Миша решает, брать ли заказ. За выполненную работу в конце этапа начисляются деньги и баллы курса. Стаж и карьерная цель не меняются.</p>
    ${portfolio.length?`<h3>Портфолио</h3>${portfolio.slice().reverse().map(item=>
      `<details class="workSample"><summary><small>День ${item.day} · ${people[item.friend].name}</small><b>${referralStory(item)[0]}</b></summary>
        <small>+${contractCash(item.price)} · ${courseCredit(item)}</small>${item.day<s.day?'<p>«'+referralStory(item)[2]+'»</p>':''}</details>`).join('')}`:''}
    ${portfolio.length?'<h3>Возможности для карьеры</h3><section class="jobLeads">'+[...new Set(portfolio.map(p=>p.course))].map(id=>careerOpportunity(s,id)).join('')+'</section>':''}
    <h3>${portfolio.length===8?'Все заказы выполнены':'Как получить заказ'}</h3>
    ${portfolio.length<8?`<p class="note">${r?'Сегодня уже есть предложение.':'Следующая проверка не раньше дня '+next+'.'} Между заказами от друзей проходит от 10 дней, после любой подработки — от 5 дней. Вечер с просьбой друга остаётся свободным от заказов.</p>`:''}
    ${Object.keys(networks).map(id=>networkRow(s,id)).join('')}
  </div>`
}
