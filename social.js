import {pendingOccasion,markOccasion,occasionTitle} from './occasions.js'
import {finishGift} from './gifts.js'
import {cityDay,routeFor} from './city.js'
import {activeRequest,helpReward,requestStory} from './requests.js'

// A personal weekly routine and the shared city calendar determine who is around.
export const people={
  alex:{
    name:'Лёха',age:26,place:'park',pos:'left top',role:'Школьный друг · инженер',interest:'Шахматы и велопрогулки',
    days:[1,4,6],free:[6,9],busy:'На смене в цехе',hobby:'Играет в шахматы',
    invite:'Пройдёмся в сквере? Я нашёл нашу старую шахматную доску.',
    lines:['Помнишь, как мы прогуляли физику ради шахмат? А учитель сам пришёл доиграть партию.','На новой работе дали первый проект. Я сначала даже домой чертежи таскал.','Забрал велик из мастерской. Как насчёт прокатиться летом до озера?'],
    close:'Я всё боялся, что после школы мы потеряемся. Рад, что ошибся.'
  },
  vika:{
    name:'Вика',age:27,place:'pond',pos:'right top',role:'Фотограф',interest:'Плёночная фотография и закаты',
    days:[2,5,7],free:[2,6],busy:'Обрабатывает снимки',hobby:'Снимает отражения на воде',
    intro:'Вика попросила подержать отражатель, а потом показала, как поймать свет на воде.',
    invite:'Сегодня у пруда красивый свет. Составишь компанию?',
    lines:['Проявила ту плёнку. На лучшем кадре у тебя на плече сидит голубь.','Выбрала работы для первой выставки. Теперь надо решиться их отправить.','Видел сегодня облака? Я из-за них чуть не проехала свою остановку.'],
    close:'Хочу, чтобы ты первым увидел мой новый альбом. Ты замечаешь самое важное.'
  },
  sonya:{
    name:'Соня',age:25,place:'books',pos:'left bottom',role:'Редактор',interest:'Детективы и городские легенды',
    days:[2,4,7],free:[6,9],busy:'Правит рукопись',hobby:'Ведёт книжный клуб',
    intro:'Миша и Соня потянулись за одним детективом. Договорились читать по очереди.',
    invite:'В «Листе» отложили для нас новый детектив. Заглянем?',
    lines:['Обещаю не выдавать убийцу. Но на садовника я бы смотрела внимательнее.','Читатель прислал карту всех тайных ходов из романа. Нашёл два тупика!','Начала писать свой рассказ. Пока придумала только кота и название.'],
    close:'Дам тебе почитать черновик. Даже в клубе пока никто не знает, что я пишу.'
  },
  tim:{
    name:'Тимур',age:29,place:'stage',pos:'right bottom',role:'Звукорежиссёр',interest:'Джаз и уличные концерты',
    days:[3,5,6],free:[2,9],busy:'Сводит записи в студии',hobby:'Настраивает звук во дворе',
    intro:'Тимур попросил проверить звук из дальнего ряда. После концерта разговорились о джазе.',
    invite:'Буду у сцены во дворе «Цеха». Приходи, познакомлю с ребятами!',
    lines:['Слушал вчерашнюю запись в наушниках. Кто-то в первом ряду идеально попадает в ноты.','У нас новый басист. На прослушивание он пришёл с контрабасом и на самокате.','Я записал стук трамвая. Теперь это ритм для новой композиции.'],
    close:'Сцену я люблю, а сам выступать боюсь. Если ты в зале, мне как-то спокойнее.'
  }
}
const socialClamp=n=>Math.max(0,Math.min(100,n))
const bond=(points,day)=>({points,last:day,calls:0,meetings:0,line:'',trusted:false})
export const newSocial=()=>({friends:{alex:bond(48,0)},lonely:28,invite:null,preferred:null,caller:null,pause:false,request:null,pauseRequests:false,notes:[]})
export const bondName=n=>n>=75?'Близкая дружба':n>=35?'Дружба':'Знакомство'
export function isOut(id,day){
  const p=people[id]
  return p.days.includes((day-1)%7+1)||cityDay(day).id===p.place
}
export function personAt(place,day){
  return Object.keys(people).find(id=>people[id].place===place&&isOut(id,day))
}
export function available(id,day,i){
  return i===8?!isOut(id,day):people[id].free.includes(i)
}
const apologies={
  alex:['Я у доски полчаса просидел один. Даже фигуры расставил.','Ладно, проехали. В следующий раз сразу напиши, если планы поменяются.'],
  vika:['Я ждала тебя у воды, пока не погас последний свет.','Спасибо, что объяснил. Давай на следующую съёмку договоримся заново.'],
  sonya:['Я держала для тебя место до самого конца встречи.','Хорошо, что мы поговорили. Книгу я тебе всё-таки отложила.'],
  tim:['Я три раза выходил со сцены посмотреть, не пришёл ли ты.','Мир. Только в следующий раз дай знать до концерта, ладно?']
}
export function waitingFriend(s){
  const friends=s.social.friends
  return Object.keys(friends).filter(id=>friends[id].missedDay)
    .sort((a,b)=>friends[a].missedDay-friends[b].missedDay)[0]
}
export function canApologize(s){
  return !s.done&&s.social.friends[s.social.caller]?.missedDay<s.day
}
export function nextCaller(s){
  const a=s.social
  if(a.preferred)return a.preferred
  const waiting=waitingFriend(s)
  if(waiting&&a.friends[waiting].missedDay<s.day)return waiting
  const event=pendingOccasion(s)
  if(event)return event.id
  return Object.keys(a.friends).sort((x,y)=>Number(available(y,s.day,s.i))-Number(available(x,s.day,s.i))||a.friends[x].last-a.friends[y].last)[0]
}
export function preferCall(s,id){
  const a=s.social
  if(id!==null&&!Object.hasOwn(a.friends,id))return false
  a.preferred=id
  if(!s.parts.chat)a.caller=nextCaller(s)
  return true
}
export function socialMorning(s){
  const a=s.social
  a.invite=null
  a.gift=null
  for(const f of Object.values(a.friends)){
    if(s.day-f.last>4)f.points=Math.max(1,f.points-2)
  }
  const ids=Object.keys(a.friends).filter(id=>!a.friends[id].missedDay&&isOut(id,s.day)&&a.friends[id].points>=10)
  if(ids.length&&s.day%2===1){
    const id=ids[Math.floor(s.day/2)%ids.length]
    a.invite={id,status:'open',added:false}
  }
}
export function inviteBlock(s){
  const inv=s.social.invite
  if(!inv||s.done||s.i>=8)return 'Встреча уже не доступна'
  const place=people[inv.id].place
  if(s.city.once&&s.city.once!==place)return 'На вечер уже выбран другой маршрут'
  return routeFor(s,place,s.day,s.times[9]-s.times[8]).reason
}
export function answerInvite(s,answer){
  const inv=s.social.invite
  if(!inv||s.done||s.i>=8)return false
  if(answer==='accept'&&inv.status==='open'&&!inviteBlock(s)){
    inv.added=!s.city.once
    s.city.once=people[inv.id].place
    inv.status='accepted'
  }else if(answer==='cancel'&&inv.status==='accepted'){
    if(inv.added)s.city.once=null
    inv.added=false
    inv.self=false
    inv.cancelled=true
    inv.status='open'
  }else if(answer==='decline'&&inv.status==='open')inv.status='declined'
  else return false
  return true
}
function rememberContact(s,id,kind,points,line){
  const a=s.social,f=a.friends[id],old=f.points
  // A late message can't undo a missed meeting in the same stage.
  const resolving=f.missedDay&&['meet','call','text'].includes(kind)
  const reconciled=resolving&&f.missedDay<s.day
  if(resolving){
    points=0
    line=reconciled?apologies[id][1]:'Мне нужно время. Давай завтра.'
    if(reconciled)delete f.missedDay
  }
  const event=!resolving&&markOccasion(s,id,kind)
  if(event){
    points+=4
    line=event.reply
  }
  f.points=Math.max(1,socialClamp(old+points))
  if(!resolving&&f.points>=75&&!f.trusted){
    f.trusted=true
    line=(kind==='help'?line+'. ':kind==='gift'||event?line+' ':'')+people[id].close
  }
  if(kind!=='missed'&&kind!=='decline')f.last=s.day
  f.line=line
  const n={day:s.day,id,kind,line,gain:f.points-old}
  if(event)n.occasion=occasionTitle(event)
  if(reconciled)n.reconciled=true
  a.notes=[n,...a.notes].slice(0,12)
  return n
}
export function socialStage(s,key,sustained,visit,excursion){
  const a=s.social,inv=a.invite,notes=[]
  const id=visit?.success&&personAt(visit.id,s.day)
  if(excursion?.paid&&excursion.friend){
    const who=excursion.friend
    a.friends[who].meetings++
    const n=rememberContact(s,who,'meet',excursion.gain,'Спасибо за компанию! Давай ещё куда-нибудь выберемся.')
    n.outing=excursion.id
    notes.push(n)
    a.lonely=socialClamp(a.lonely-22)
  }
  if(s.i===8&&inv?.status==='open')inv.status='expired'
  if(s.i===8&&inv?.status==='accepted'){
    if(inv.id===id)inv.status='met'
    else{
      inv.status='missed'
      a.friends[inv.id].missedDay=s.day
      const missed=rememberContact(s,inv.id,'missed',-5,apologies[inv.id][0])
      missed.conflict=true
      notes.push(missed)
    }
  }
  if(id){
    const first=!a.friends[id]
    if(first)a.friends[id]=bond(0,s.day)
    const f=a.friends[id],p=people[id]
    const line=first?p.intro:p.lines[(f.calls+f.meetings)%p.lines.length]
    f.meetings++
    notes.push(rememberContact(s,id,first?'new':'meet',first?15:inv?.status==='met'?12:8,line))
    a.lonely=socialClamp(a.lonely-22)
  }
  const gift=finishGift(s,id)
  if(gift){
    const n=rememberContact(s,id,'gift',6,gift.line)
    n.title=gift.title
    n.price=gift.price
    notes.push(n)
  }
  if(key==='chat'&&sustained){
    const who=a.caller,f=a.friends[who],p=people[who]
    const repeat=s.log.some(r=>r.contacts?.some(n=>n.id===who&&['call','text'].includes(n.kind)))
    const live=available(who,s.day,s.i)
    const line=live?p.lines[(f.calls+f.meetings)%p.lines.length]:'Сейчас не могу говорить. Спасибо, что написал!'
    f.calls++
    notes.push(rememberContact(s,who,live?'call':'text',repeat?0:live?5:2,line))
    if(!repeat)a.lonely=socialClamp(a.lonely-(live?14:6))
    if(a.preferred===who)a.preferred=null
  }
  const request=activeRequest(s)
  if(request){
    const {id,story}=request
    const helped=key==='help'&&sustained
    const line=requestStory(request).title+' · '+(helped?'Миша помог':s.parts.help?'Миша не успел закончить':'Миша отказался')
    const {gain,relief}=helpReward(s)
    const n=rememberContact(s,id,helped?'help':'decline',helped?gain:0,line)
    n.story=story
    a.friends[id].lastRequest=story
    if(helped)a.lonely-=relief
    notes.push(n)
    a.request=null
  }
  return notes
}
export function socialNight(s){
  const a=s.social,notes=a.notes.filter(n=>n.day===s.day)
  if(!notes.some(n=>n.kind!=='missed'&&n.kind!=='decline'))a.lonely=socialClamp(a.lonely+9)
  const support=notes.some(n=>['call','meet'].includes(n.kind)&&!a.friends[n.id].missedDay&&a.friends[n.id].points>=75)
  const stress=a.lonely>=80?7:a.lonely>=60?3:support?-Math.min(4,s.mind.stress):0
  s.mind.stress=socialClamp(s.mind.stress+stress)
  return {lonely:a.lonely,stress,notes,occasion:a.occasion??null}
}

// At dinner Misha may reply on his own. Never displace a saved outing.
export function considerInvite(s){
  const a=s.social,inv=a.invite
  if(s.i!==7||inv?.status!=='open'||inv.cancelled||s.city.once||s.plan[8]==='walk'||s.energy<35)return
  const points=a.friends[inv.id].points
  if((points>=55||a.lonely>=50)&&(s.seed>>>8)%100<Math.min(85,Math.round((points+a.lonely)/2))){
    if(answerInvite(s,'accept'))inv.self=true
  }
}
