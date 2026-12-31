import {giftChoice,giftCatalog} from './gifts.js'
import {activeRequest,helpProgress,helpReward,isRequest,requestReply,requestSlot,requestStory} from './requests.js'
import {activities,cost} from './engine.js'
import {waitingFriend,people,personAt,isOut,available,inviteBlock,bondName} from './social.js'
import {places,routeFor} from './city.js'
import {ageAt,nextBirthday,occasionNews,occasionAfter,occasionTitle} from './occasions.js'
import {span,stamp} from './schedule.js'

const kinds={gift:'Подарок',new:'Знакомство',meet:'Встреча',call:'Звонок',text:'Переписка',missed:'Не пришёл',help:'Помощь',decline:'Отказ'}
export function portrait(id){
  return `<span aria-hidden="true" class="portrait" style="--face:${people[id].pos}"></span>`
}
export function contactLabel(n){
  return `${people[n.id].name} · ${n.occasion?n.occasion+' · '+kinds[n.kind]:n.outing?'Вместе за город':n.conflict?'Ссора из-за пропущенной встречи':n.reconciled?'Помирились · '+kinds[n.kind]:n.kind==='gift'?n.title+' · −'+n.price+' ₽':kinds[n.kind]}${n.gain?' · '+(n.gain>0?'+':'')+n.gain:''}`
}
export function localPerson(s,id,day){
  const who=personAt(id,day)
  if(!who)return ''
  const p=people[who]
  return `<div class="resident">${portrait(who)}<span>${s.social.friends[who]?p.name:'Можно познакомиться · '+p.name}<small>${p.hobby}</small></span></div>`
}
export function socialLink(s){
  const a=s.social,v=a.invite
  const notes=s.log.at(-1)?.contacts
  const contact=notes?.find(n=>n.occasion)||notes?.find(isRequest)||notes?.[0]
  const pending=v&&s.i<=8&&(v.status==='accepted'||(s.i<8&&v.status==='open'))
  const caller=!s.done&&s.current==='chat'&&!['meet','new','missed'].includes(contact?.kind)?a.caller:null
  const who=caller||(pending?v.id:contact?.id)
  if(!who)return ''
  const p=people[who]
  const title=caller?p.name+(available(who,s.day,s.i)?' · звонок':' · переписка'):pending?
    p.name+(v.status==='accepted'?' · встреча в '+stamp(s.times[8]):' зовёт на прогулку'):contactLabel(contact)
  const detail=caller?'Выбрать собеседника':pending?(v.self?'Миша сам согласился · ':'')+places[p.place].title:contact.line
  return `<button class="friendLink" data-act="friends">${portrait(who)}<span><b>${title}</b><small>${detail}</small></span><strong>›</strong></button>`
}
export function socialRecap(s){
  const a=s.social,h=s.history[0]?.social
  if(!h)return ''
  const n=h.notes.find(n=>n.reconciled||n.kind==='missed')||h.notes.find(n=>n.occasion)||h.notes.find(n=>n.kind==='gift')||h.notes.find(isRequest)||h.notes.find(n=>n.kind==='new'||n.kind==='meet'||n.kind==='missed')||h.notes[0]
  const extra=h.notes.filter(note=>note!==n&&(note.occasion||note.kind==='gift'))
  return `<button class="friendLink recap" data-act="friends">${n?portrait(n.id):''}<span><b>${n?contactLabel(n):'День без общения'}</b>
    ${n?'<small>'+n.line+'</small>':''}${extra.map(note=>'<small>'+contactLabel(note)+'</small><small>'+note.line+'</small>').join('')}<small>Одиночество · ${a.lonely}/100${h.stress?' · стресс '+(h.stress>0?'+':'')+h.stress:''}</small></span><strong>›</strong></button>`
}
export function conflictNotice(s){
  const id=s.i===0?waitingFriend(s):s.social.caller
  if(!id||!s.social.friends[id].missedDay||s.social.friends[id].missedDay>=s.day)return ''
  if(s.i!==0&&!s.ranking.some(r=>r.key==='chat'))return ''
  const title=s.i===0?'Ссора · день '+s.social.friends[id].missedDay:'Пора извиниться'
  const detail=s.i===0?'Приглашений и просьб пока не будет. Миша может написать, позвонить или встретиться лично.':
    'Для примирения нужно хотя бы полэтапа общения.'
  return `<button class="friendLink recap conflict" data-act="friends">${portrait(id)}<span><b>${people[id].name} · ${title}</b><small>${detail}</small></span><strong>›</strong></button>`
}
export function conflictHistory(h){
  return (h.social?.notes||[]).filter(n=>n.conflict||n.reconciled)
    .map(n=>'<small>'+contactLabel(n)+'</small>').join('')
}
export function occasionPause(s){
  return `<label class="moneyToggle"><input type="checkbox" data-occasionpause ${s.social.pauseOccasion?'checked':''}>Пауза перед поздравлением или поддержкой</label>`
}
export function occasionHistory(h){
  const e=h.social?.occasion
  if(!e)return ''
  return '<small>'+people[e.id].name+' · '+occasionTitle(e)+' · '+(e.via?kinds[e.via]:'Пропущено')+'</small>'
}
export function occasionPanel(s,full=false){
  const e=s.social.occasion
  const yesterday=s.history.find(h=>h.day===s.day-1)?.social?.occasion
  const after=yesterday?.type==='news'&&(!s.done&&full||s.i===0)?
    `<div class="occasion aftermath"><small>${people[yesterday.id].name} · ${occasionTitle(yesterday)}</small><div>«${occasionAfter(yesterday)}»</div></div>`:''
  if(!e||!full&&(e.via||![0,2,6,9].includes(s.i)))return after
  const p=people[e.id],birthday=e.type==='birthday'
  const title=birthday?'День рождения · '+ageAt(e.id,p.age,s.day):occasionTitle(e)
  const greeting=birthday?'Поздравить':'Поддержать'
  const chatting=s.current==='chat'&&s.social.caller===e.id
  const price=cost(s,'chat')
  let hint='Встреться в городе или удели общению полэтапа. Подарок по желанию.'
  let button=''
  if(e.via)hint=kinds[e.via]+' · «'+e.reply+'»'
  else if(s.done||s.i===10)hint='Миша не успел связаться с другом. Штрафа нет.'
  else if(s.social.friends[e.id].missedDay)hint='Сначала нужно помириться.'
  else if([2,6,8,9].includes(s.i)){
    const live=available(e.id,s.day,s.i)
    const late=(s.parts.chat||0)+span(s)-s.elapsed<span(s)/2
    if(late)hint=s.i===9?'Сегодня уже не хватит времени.':'Попробуй в следующий свободный этап.'
    else if(s.social.caller!==e.id){
      hint=s.parts.chat?'Разговор уже начат. Следующего собеседника можно выбрать в разделе «Общение».':'Сейчас выбран другой собеседник.'
      if(!full)button='<button class="decide" data-act="friends">Общение ›</button>'
    }else{
      hint=(live?'Звонок':'Сообщение')+' · нужно полэтапа'
      if(chatting)hint='Миша уже на связи. '+hint
      else button=`<button class="decide" data-key="chat" ${price>s.will+s.pending?'disabled':''}>${greeting} · ${price?price+' ✧':'бесплатно'}</button>`
    }
  }
  return after+`<section class="occasion">
    <div class="resident">${portrait(e.id)}<span>${p.name}<small>${title}</small></span></div>
    ${birthday||e.via?'':'<div>«'+occasionNews(e)+'»</div>'}
    <div class="occasionAction"><small>${hint}</small>${button}</div>
  </section>`
}
export function giftPause(s){
  return `<label class="moneyToggle"><input type="checkbox" data-giftpause ${s.social.pauseGift?'checked':''}>Пауза перед подарком</label>`
}
export function giftPanel(s){
  const d=giftChoice(s)
  if(!d)return ''
  const fee=d.changed?'Отменить · вернуть 1 ✧':(d.buy?'Не дарить':'Подарить')+' · 1 ✧'
  const lack=!s.will&&!d.changed
  return `<section class="giftCard">
    <div class="line"><small>Подарок к встрече</small><b class="warm">${d.price} ₽</b></div>
    <div class="resident">${portrait(d.id)}<span>${people[d.id].name}<small>${d.title}</small></span></div>
    <div class="giftChoice">
      <span><b>${d.reason|| (d.buy?'Миша хочет подарить':'Миша не будет дарить')}</b><small>${d.changed?'Твоё решение':d.buy?'Знак внимания':'Можно выбрать подарок'}</small></span>
      ${!d.reason||d.changed?`<button class="decide" data-act="gift" ${lack?'disabled':''}>${fee}</button>`:''}
    </div>
    <small>${lack?'Не хватает ✧. ':''}При встрече · близость до +6. ${s.current==='walk'||s.city.trip?'Оплата после встречи.':'Чтобы вручить подарок, выбери выход в город.'}</small>
  </section>`
}
export function giftHistory(h){
  return (h.social?.notes||[]).filter(n=>n.kind==='gift').map(n=>'<small>'+contactLabel(n)+'</small>').join('')
}
export function requestPause(s){
  return `<label class="moneyToggle"><input type="checkbox" data-requestpause ${s.social.pauseRequests?'checked':''}>Пауза перед просьбой о помощи</label>`
}
export function requestNotice(s){
  const r=s.social.request
  if(r&&s.i<requestSlot)return `<section class="requestCard">
    <div class="resident">${portrait(r.id)}<span>${people[r.id].name} просит помочь<small>${requestStory(r).title} · сегодня в ${stamp(s.times[requestSlot])}</small></span></div>
    ${requestPause(s)}</section>`
  const note=s.history.find(h=>h.day===s.day-1)?.social?.notes.find(isRequest)
  if(!note)return ''
  return `<button class="friendLink recap" data-act="friends">${portrait(note.id)}
    <span><b>${people[note.id].name} · ${requestStory(note).title}</b><small>«${requestReply(note)}»</small></span><strong>›</strong></button>`
}
export function requestPanel(s){
  const r=activeRequest(s)
  if(!r)return ''
  const story=requestStory(r)
  const progress=helpProgress(s)
  const helping=s.current==='help'
  const other=s.drift?.to??s.ranking.find(a=>a.key!=='help').key
  const target=helping?other:'help'
  const price=cost(s,target)
  const lack=price>s.will+s.pending
  const fee=price?price+' ✧':s.pending?'вернуть '+s.pending+' ✧':'бесплатно'
  const {gain,relief}=helpReward(s)
  const result=[gain?'близость +'+gain:'',relief?'одиночество −'+relief:''].filter(Boolean).join(' · ')
  const energy=String(activities.help[2]).replace('-','−')
  return `<section class="requestCard" data-progress="${progress}">
    <div class="resident">${portrait(r.id)}<span>${people[r.id].name} · ${story.title}<small>«${story.ask}»</small></span></div>
    ${progress==='open'?`<div class="requestChoice">
      <span><b>${helping?'Миша поможет':'Миша откажется'}</b><small>${helping?'При отказе · '+activities[other][0]:'Помощь · '+energy+' энергии'}</small></span>
      <button class="decide" data-key="${target}" ${lack?'disabled':''}>${helping?'Отказаться':'Помочь'} · ${fee}</button>
    </div><small>${lack?'Не хватает ✧. ':''}За полэтапа${result?' · '+result:' · друг будет благодарен'}</small>`:
    `<small>${progress==='complete'?'Миша уже помог. Можно сменить занятие.':'Миша уже не успеет помочь.'}</small>`}
  </section>`
}
export function requestHistory(h){
  const n=h.social?.notes.find(isRequest)
  return n?'<small>'+people[n.id].name+' · '+n.line+'</small>':''
}
function invitation(s){
  const inv=s.social.invite
  if(!inv||s.i>8||s.done||inv.status==='declined'||s.i===8&&inv.status!=='accepted')return ''
  const p=people[inv.id],place=places[p.place]
  const {fare}=routeFor(s,p.place,s.day,s.times[9]-s.times[8])
  const problem=inviteBlock(s),accepted=inv.status==='accepted'
  return `<section class="inviteCard">
    <div class="resident">${portrait(inv.id)}<span>${p.name}<small>${accepted?'Встреча запланирована':'Приглашение на сегодня'}</small></span></div>
    <p>«${p.invite}»</p>
    <small>${stamp(s.times[8])} · ${place.title} · ${fare?fare+' ₽ за проезд':'пешком'}</small>
    ${s.i===8?'<p class="note">Проверь выбор Миши на вкладке «Сегодня». Если он передумал, ещё можно вмешаться до выхода.</p>':
      accepted?'<button class="link" data-answer="cancel">Предупредить и отменить</button>':
      `<div class="answers"><button class="wide" data-answer="accept" ${problem?'disabled':''}>Принять</button><button class="link" data-answer="decline">Отказаться</button></div>
      ${problem?'<small class="warm">'+problem+'</small>':''}`}
    <label class="moneyToggle"><input type="checkbox" data-socialpause ${s.social.pause?'checked':''}>Пауза перед встречей</label>
  </section>`
}
function friendCard(s,id){
  const p=people[id],a=s.social,f=a.friends[id]
  const windows=[2,6,8,9].filter(i=>available(id,s.day,i)).map(i=>stamp(s.times[i]))
  const status=isOut(id,s.day)?'Вечером · '+places[p.place].title:p.busy
  const chosen=a.preferred===id
  return `<section class="friendCard">
    <div class="resident">${portrait(id)}<span>${p.name}, ${ageAt(id,p.age,s.day)}<small>${p.role}</small><small>${p.interest}</small></span></div>
    <div class="sub"><span>${bondName(f.points)}</span><b>${f.points}/100</b></div>
    <div class="track"><i style="width:${f.points}%"></i></div>
    <small>${status}</small>
    <small>День рождения · ${nextBirthday(id,s.day)===s.day?'сегодня':'день '+nextBirthday(id,s.day)}</small>
    <small>На связи · ${windows.join(' · ')}</small>
    ${f.missedDay?`<p class="warm">Ссора · день ${f.missedDay}. ${f.missedDay===s.day?'Поговорить получится завтра.':'Выбери этого собеседника и удели общению полэтапа или встреться в городе.'}</p>`:''}
    ${f.outings?'<small>Поездок вместе · '+Object.values(f.outings).reduce((a,b)=>a+b,0)+'</small>':''}
    ${f.lastGift?`<small>Последний подарок · день ${f.lastGift.day} · ${giftCatalog[id][f.lastGift.item].title}</small>`:''}
    ${f.line?'<p class="friendLine">'+f.line+'</p>':''}
    <button class="pickFriend ${chosen?'picked':''}" data-person="${id}">${chosen?'✓ Следующий разговор · отменить':'Выбрать для общения'}</button>
  </section>`
}
function discover(s,id){
  const p=people[id],place=places[p.place]
  const today=s.i<8&&!s.done
  let day=s.day+Number(!today)
  while(!isOut(id,day))day++
  const chosen=s.city.once===p.place
  const locked=s.social.invite?.status==='accepted'
  const {reason,fare}=routeFor(s,p.place,s.day,s.times[9]-s.times[8])
  return `<div class="newFriend">
    <div class="resident">${portrait(id)}<span>${p.name} · ${p.role}<small>${place.title} · ${day===s.day?'сегодня':'день '+day}</small></span></div>
    ${day===s.day?(locked||s.city.once&&!chosen?'<small>На вечер уже есть планы</small>':reason&&!chosen?'<small>'+reason+'</small>':
      '<button class="link" data-discover="'+id+'">'+(chosen?'В плане · отменить':'В план на сегодня · '+(fare?fare+' ₽':'пешком'))+'</button>'):''}
  </div>`
}
export function friendsPage(s){
  const a=s.social
  const unknown=Object.keys(people).filter(id=>!a.friends[id])
  return `<div class="pad friends">
    <div class="line"><button class="link" data-act="leaveFriends">‹ Назад</button><small>День ${s.day}</small></div>
    <h1>Общение</h1>
    <div class="sub"><span>Одиночество</span><b>${a.lonely}/100</b></div>
    <div class="track lonely"><i style="width:${a.lonely}%"></i></div>
    ${a.lonely>=50?'<p class="warm">Мише не хватает общения. Он чаще тянется к телефону.</p>':''}
    ${occasionPanel(s,true)}
    ${occasionPause(s)}
    ${invitation(s)}
    ${giftPanel(s)}
    ${giftPause(s)}
    ${activeRequest(s)?requestPanel(s):s.social.request?requestNotice(s):''}
    <h3>Знакомые и друзья</h3>
    <p class="note">${a.preferred?'Следующий собеседник · '+people[a.preferred].name+'.':'Миша сам решает, с кем поговорить.'} Выбери звонок или сообщение в свободное время. Если друг занят, Миша напишет. Начатый разговор не меняется.</p>
    ${Object.keys(a.friends).map(id=>friendCard(s,id)).join('')}
    ${unknown.length?'<h3>Кого встретить в городе</h3>'+unknown.map(id=>discover(s,id)).join(''):''}
    <details><summary>Как крепнет дружба?</summary>
    <p class="note">Для звонка или переписки нужно хотя бы полэтапа основного занятия. Близость растёт за первый разговор с каждым человеком за день и за встречи. С 35 начинается дружба, с 75 — близкая дружба. После четырёх дней тишины близость снижается.</p>
    <p class="note">Если уделить просьбе хотя бы половину этапа, близость вырастет на 8, а одиночество снизится на 10. За отказ штрафа нет. Наутро придёт ответ.</p>
    <p class="note">В день рождения или важный для друга день первый разговор, сообщение или встреча дают до 4 дополнительных очков близости. Можно обойтись без подарка. Примирение занимает отдельный разговор.</p>
    <p class="note">С восьмого дня друзьям можно дарить небольшие подарки на встрече. Не чаще раза в 10 дней одному человеку. Близость растёт максимум на 6. В ссоре сначала нужно поговорить.</p>
    <p class="note">За пропущенную встречу −5 к близости. Со следующего дня примириться можно при встрече или за полэтапа общения. Примирение не возвращает потерянные очки. Отмена заранее бесплатна. Если весь день провести без общения, одиночество вырастет на 9. От 60 оно усиливает стресс. Разговор с близким другом помогает снять напряжение.</p></details>
    ${a.notes.length?'<h3>Недавние события</h3>'+a.notes.map(n=>'<div class="newFriend"><b>День '+n.day+' · '+contactLabel(n)+'</b><small>'+n.line+'</small>'+(isRequest(n)&&n.day<s.day?'<small class="warm">Наутро · «'+requestReply(n)+'»</small>':'')+'</div>').join(''):''}
  </div>`
}
