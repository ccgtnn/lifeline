import {activeRequest,helpProgress,helpReward,isRequest,requestReply,requestSlot,requestStory} from './requests.js'
import {activities,cost} from './engine.js'
import {people,personAt,isOut,available,inviteBlock,bondName} from './social.js'
import {places,routeFor} from './city.js'
import {stamp} from './schedule.js'

const kinds={new:'Знакомство',meet:'Встреча',call:'Звонок',text:'Переписка',missed:'Не пришёл',help:'Помощь',decline:'Отказ'}
function portrait(id){
  return `<span aria-hidden="true" class="portrait" style="--face:${people[id].pos}"></span>`
}
export function contactLabel(n){
  return `${people[n.id].name} · ${kinds[n.kind]}${n.gain?' · '+(n.gain>0?'+':'')+n.gain:''}`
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
  const contact=notes?.find(isRequest)||notes?.[0]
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
  const n=h.notes.find(isRequest)||h.notes.find(n=>n.kind==='new'||n.kind==='meet'||n.kind==='missed')||h.notes[0]
  return `<button class="friendLink recap" data-act="friends">${n?portrait(n.id):''}<span><b>${n?contactLabel(n):'День без общения'}</b>
    ${n?'<small>'+n.line+'</small>':''}<small>Одиночество · ${a.lonely}/100${h.stress?' · стресс '+(h.stress>0?'+':'')+h.stress:''}</small></span><strong>›</strong></button>`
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
    <div class="resident">${portrait(id)}<span>${p.name}, ${p.age}<small>${p.role}</small><small>${p.interest}</small></span></div>
    <div class="sub"><span>${bondName(f.points)}</span><b>${f.points}/100</b></div>
    <div class="track"><i style="width:${f.points}%"></i></div>
    <small>${status}</small>
    <small>На связи · ${windows.join(' · ')}</small>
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
    ${invitation(s)}
    ${activeRequest(s)?requestPanel(s):s.social.request?requestNotice(s):''}
    <h3>Знакомые и друзья</h3>
    <p class="note">${a.preferred?'Следующий собеседник · '+people[a.preferred].name+'.':'Миша сам решает, с кем поговорить.'} Выбери звонок или сообщение в свободное время. Если друг занят, Миша напишет. Начатый разговор не меняется.</p>
    ${Object.keys(a.friends).map(id=>friendCard(s,id)).join('')}
    ${unknown.length?'<h3>Кого встретить в городе</h3>'+unknown.map(id=>discover(s,id)).join(''):''}
    <details><summary>Как крепнет дружба?</summary>
    <p class="note">Для звонка или переписки нужно хотя бы полэтапа основного занятия. Близость растёт за первый разговор с каждым человеком за день и за встречи. С 35 начинается дружба, с 75 — близкая дружба. После четырёх дней тишины близость снижается.</p>
    <p class="note">Если уделить просьбе хотя бы половину этапа, близость вырастет на 8, а одиночество снизится на 10. За отказ штрафа нет. Наутро придёт ответ.</p>
    <p class="note">За пропущенную встречу −5 к близости. Отмена заранее бесплатна. Если весь день провести без общения, одиночество вырастет на 9. От 60 оно усиливает стресс. Разговор с близким другом помогает снять напряжение.</p></details>
    ${a.notes.length?'<h3>Недавние события</h3>'+a.notes.map(n=>'<div class="newFriend"><b>День '+n.day+' · '+contactLabel(n)+'</b><small>'+n.line+'</small>'+(isRequest(n)&&n.day<s.day?'<small class="warm">Наутро · «'+requestReply(n)+'»</small>':'')+'</div>').join(''):''}
  </div>`
}
