import {create,cap,end,slots,activities,duration,intervene,schedule,tick,tomorrow,cost,effects} from './engine.js'

const icons={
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
const tabs=[['sun','Сегодня'],['plan','План'],['user','Герой'],['log','Журнал']]
const key='lifeline-0.1'
let s=create(), tab=0, playing=false, speed=1, resume=false
try {
  const data=JSON.parse(localStorage.getItem(key))
  if(data && data.plan?.length===slots.length && data.ranking) s=data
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
function dayView(){
  if(s.done) return summary()
  const [time,label,keys]=slots[s.i]
  const room=[0,2,0,1,2,1,3,2,3,3,0][s.i]
  const pos=['left top','right top','left bottom','right bottom'][room]
  const tint=s.i===10?'#15134899':s.i===7?'#78361740':'transparent'
  const sorted=[s.current,...keys.filter(k=>k!==s.current)].sort((a,b)=>priority(b)-priority(a))
  function priority(k){return k===s.current?3:k===s.intent?2:k===s.auto?1:0}
  const first=!s.elapsed && !s.i && !playing
  return `<section class="scene" style="--pos:${pos};--tint:${tint}">
    <div class="timebar">
      <div><div class="clock"></div><small>${label} · до ${end(s.i)}</small></div>
      <button class="pill" data-act="play">${playing?icon('pause')+'Пауза':icon('play')+(first?'Начать день':'Продолжить')}</button>
      <button class="pill speed" aria-label="Скорость времени" data-act="speed">×${speed}</button>
    </div></section><div class="track"><i id="progress"></i></div>
    <div class="pad">${stats()}
    <div class="line"><h2>Миша, 25 лет</h2><button class="link" data-act="why">${icon('info')}Почему так?</button></div>
    <p class="quote">«${activities[s.current][1]}»</p>
    <div class="sub"><span>${s.current===s.auto?'Выбор Миши':'Твоё решение'}</span><span id="partial"></span></div>
    ${sorted.map(option).join('')}
    ${s.day===1 && s.i===0?'<p class="note">Миша действует сам. Выбери другой вариант за ✧.</p>':''}
    <div class="line"><small>${s.i<10?'Далее · '+slots[s.i+1][1]:'Далее · Итоги дня'}</small>
      <button class="link" data-act="next">Завершить этап →</button></div></div>`
}
function option(k) {
  const selected=k===s.current, price=cost(s,k)
  const {energy,mood,money}=effects(s,k)
  const detail=[energy?'Энергия '+sign(energy):'',mood?'настроение '+sign(mood):'',money?sign(money)+' ₽':'',k==='sport'?'форма +3':'',k==='study'?'навык +1':''].filter(Boolean).join(' · ')
  return `<button class="option ${selected?'chosen':''}" data-key="${k}" ${selected||price>s.will+s.pending?'disabled':''}>
    <span><b>${name(k)}</b><small>${k===s.intent?'<span class="warm">План</span> · ':''}${detail}</small></span>
    <span class="value">${selected?icon('check'):price?price+' '+icon('will'):'Сам'}</span></button>`
}
function clock(){
  if(tab || s.done)return
  const minutes=str=>Number(str.slice(0,2))*60+Number(str.slice(3))
  const start=minutes(slots[s.i][0])
  const t=start+Math.floor((minutes(end(s.i))-start)*s.elapsed/duration)
  $('.clock').textContent=[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')
  $('#partial').textContent=s.elapsed>=duration/2?'Эффекты за полный этап':slots[s.i][0]+' – '+end(s.i)
  $('#progress').style.width=s.elapsed/duration*100+'%'
}
function plan(){
  return `<div class="pad"><h1>План дня</h1>
    <p class="muted">Выбери занятия. Миша постарается следовать плану, но привычка может оказаться сильнее. План повторяется каждый день.</p>
    ${slots.map(([time,title,keys],i)=>`<div class="row">
      <label for="slot${i}"><time>${time}</time> · ${i<=s.i?'завтра':'сегодня'}<small>${title}</small></label>
      <select data-slot="${i}" id="slot${i}">${keys.map(k=>`<option value="${k}" ${s.plan[i]===k?'selected':''}>${name(k)}</option>`).join('')}</select></div>`).join('')}
    <p class="note">План сохраняется сразу. Текущий выбор можно изменить на экране «Сегодня».</p></div>`
}
function profile(){
  return `<div class="pad"><h1>Миша, 25 лет</h1>
    <p class="muted">Екатеринбург · Съёмная однушка · Фриланс</p>${stats()}
    <h3>Первая цель</h3><p>${s.goalDay?'Выполнена на '+s.goalDay+'-й день. ':''}Накопить 20 000 ₽ и тренироваться три дня подряд.</p>
    <div class="box">${row('На счету',rub(s.money))}${row('Серия тренировок',s.streak+' из 3')}${row('Физическая форма',s.body+'/100')}${row('Проф. навык',s.skill)}</div>
    <p class="note">Каждый урок добавляет 25 ₽ за заказ в фокусе, до +500 ₽. Аренда — ${rub(s.rent)} в день.</p>
    <h3>Привычки</h3><p class="muted">Чем выше число, тем сильнее привычка. Половины этапа хватает, чтобы закрепить главное действие.</p>
    ${Object.keys(s.habits).sort((a,b)=>s.habits[b]-s.habits[a]).map(k=>row(name(k),s.habits[k]+'/100')).join('')}
    <button class="link warm" data-act="reset">Начать заново</button></div>`
}
function journal(){
  return `<div class="pad"><h1>Журнал</h1><h3>День ${s.day}</h3>
    ${s.log.map((r,i)=>row(`<time>${slots[i][0]}</time> · ${slots[i][1]}<small>План · ${name(r.intent)}</small><small>Миша · ${name(r.auto)}</small>`,r.chunks.map(([k,t])=>`<b>${name(k)}</b><small>${Math.round(t/duration*100)}% этапа</small>`).join(''))).join('')||'<p class="muted">После первого этапа здесь появятся план, выбор Миши и результат.</p>'}
    <h3>Последние дни</h3>${s.history.map(h=>row('День '+h.day+' · '+h.count+'/11 по плану'+(h.trained?'<small>Тренировка</small>':''),sign(h.net)+' ₽')).join('')||'<p class="muted">Первый день ещё идёт.</p>'}</div>`
}
function summary(){
  const h=s.history[0]
  return `<div class="pad"><h1>День ${s.day} закончился</h1>
    <p class="quote">${s.goalDay?'Первая цель достигнута на '+s.goalDay+'-й день! Теперь можно пробовать другие планы.':h.trained?'Сегодня нашёл время на тренировку. Серия — '+s.streak+'.':'Завтра снова попробую выделить время на тренировку.'}</p>
    <div class="box">${row('По плану',h.count+' из 11')}${row('Заказы и еда',sign(h.net+s.rent)+' ₽')}${row('Аренда','−'+rub(s.rent))}${row('Осталось за день',sign(h.net)+' ₽')}${row('Форма',s.body+' ('+sign(s.body-s.opening.body)+')')}${row('Настроение',s.mood+' ('+sign(s.mood-s.opening.mood)+')')}${row('Практика самосознания',h.changed?'+1 день':'без изменений')}</div>
    <p class="note">Первая цель · ${rub(s.money)} из 20 000 ₽ и ${s.streak} из 3 дней с тренировкой.</p>
    <button class="wide" data-act="tomorrow">Начать день ${s.day+1} →</button>
    <button class="link" data-tab="1">Изменить завтрашний план</button></div>`
}
function explain(){
  const r=s.ranking[0]
  return `<h2>Почему так?</h2><p>Миша выбрал «${name(s.auto)}». ${r.key===s.intent?'На этот раз план совпал с его желанием.':'По плану — «'+name(s.intent)+'».'}</p>
    <p class="muted">Привычки тянут к знакомому. План даёт +18, а усталость, настроение и нехватка денег меняют приоритеты. Влияет и случайный порыв.</p>
    ${s.ranking.map(a=>row(name(a.key)+`<small>Привычка ${a.habit} · план ${sign(a.plan)}<br>Состояние ${sign(a.state)} · порыв ${sign(a.impulse)}</small>`,'<b>'+a.score+'</b>')).join('')}
    <p class="note">Каждые 10 баллов разницы стоят 1 ✧ с округлением вверх, минимум 1. Вернуться к решению Миши можно бесплатно. До запуска времени выбор можно поменять без потерь.</p>
    <p class="note">На кнопках указаны эффекты за весь этап. При смене занятия энергия, настроение и деньги делятся по времени. Навык и форма растут за основное занятие от половины этапа.</p>`
}
function show(html){
  resume=playing
  playing=false
  $('#sheet').innerHTML=html
  $('dialog').showModal()
  $('dialog').scrollTop=0
}
function render(){
  $('#day').textContent='День '+s.day
  $('#money').textContent=rub(s.money)
  $('main').innerHTML=[dayView,plan,profile,journal][tab]()
  $('nav').innerHTML=tabs.map(([id,n],i)=>`<button data-tab="${i}" class="${tab===i?'on':''}">${icon(id)}${n}</button>`).join('')
  clock()
}
function advance(ms){
  const old=s.i
  tick(s,ms)
  if(s.done) playing=false
  if(old!==s.i || s.done) {render();scrollTo(0,0);save()}
  else clock()
}
document.addEventListener('change',e=>{
  if(e.target.matches('select')) {schedule(s,Number(e.target.dataset.slot),e.target.value);save()}
})
$('dialog').onclose=()=>{playing=resume && !document.hidden;render()}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(b.id==='close') return $('dialog').close()
  if(d.tab!==undefined) {tab=Number(d.tab);playing=false;scrollTo(0,0)}
  if(d.key) intervene(s,d.key)
  switch(d.act){
    case 'why': return show(explain())
    case 'stats': return show(`<h2>Состояние Миши</h2><h3>Самосознание · ${s.will} из ${cap(s)}</h3><p>Расходуется при вмешательстве и восстанавливается за ночь. Низкая энергия и плохое настроение утром уменьшают запас.</p><p>Помоги Мише выполнить запланированное вопреки привычке хотя бы полэтапа. Каждые два таких дня дают +1 к запасу, до 30. Дней практики — ${s.practice}.</p><h3>Энергия · ${s.energy}</h3><p>Ниже 40 Миша чаще ищет отдых. Если закончить день в телефоне, сон восстановит меньше сил.</p><h3>Настроение · ${s.mood}</h3><p>Ниже 45 сильнее тянет отвлечься или поговорить с другом.</p>`)
    case 'play': playing=!playing;break
    case 'speed': speed=speed===1?2:speed===2?4:1;break
    case 'next': return advance(duration-s.elapsed)
    case 'tomorrow': tomorrow(s);playing=true;scrollTo(0,0);break
    case 'reset': return show('<h2>Начать заново?</h2><p>Текущий прогресс будет удалён.</p><button class="wide" data-act="erase">Удалить прогресс</button>')
    case 'erase': s=create();tab=0;speed=1;resume=false;$('dialog').close();scrollTo(0,0);break
  }
  save()
  render()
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
    advance(Math.min(300,now-last)*speed)
    if(pending) render()
  }
  last=now
},100)
setInterval(()=>{if(playing) save()},1500)
render()
