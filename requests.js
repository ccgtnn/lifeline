import {span} from './schedule.js'

// A one-off option after the outing. Requests are asynchronous, so even a
// friend who can't take a call can send something for Misha to look over.
export const requestSlot=9
const requests={
  alex:[
    {
      title:'Веломаршрут',
      ask:'Завтра веду ребят на велопрогулку. Проверишь маршрут?',
      helped:'Хорошо, что ты заметил закрытый мост. Поменял маршрут, поедем по набережной!',
      declined:'Мост перекрыли. Ищу объезд, а ребята уже в сборе.'
    },
    {
      title:'Шахматная партия',
      ask:'Скинул запись партии. Поможешь найти, где я упустил победу?',
      helped:'Показал тренеру твой ход конём. Он тоже не сразу увидел вилку!',
      declined:'Разобрал партию с тренером. Оказывается, я мог выиграть ещё на двадцатом ходу.'
    }
  ],
  vika:[
    {
      title:'Снимки для выставки',
      ask:'Пришлю снимки с последней плёнки. Поможешь выбрать три для выставки?',
      helped:'Взяли все три! Кадр с отражением, который ты выбрал, повесят у входа.',
      declined:'Сама отобрала снимки. Куратор просит заменить один, вечером опять засяду за плёнки.'
    },
    {
      title:'Подписи к фотографиям',
      ask:'Проверь подписи к старым снимкам города, а? Я уже путаю улицы.',
      helped:'Ты был прав насчёт переулка. Успела исправить до печати!',
      declined:'В типографии заметили ошибку в названии улицы. Сдачу перенесли на завтра.'
    }
  ],
  sonya:[
    {
      title:'Книжный клуб',
      ask:'Прочитаешь вопросы для клуба? Вдруг я где-то выдала развязку.',
      helped:'Убрала тот вопрос про ключ. Теперь убийцу придётся вычислять по уликам!',
      declined:'Дала вопросы коллеге за завтраком. Убийцу он угадал, даже не открывая книгу. Переписываю.'
    },
    {
      title:'Карта тайных ходов',
      ask:'Сверишь карту с отрывком из книги? Герой как-то уж слишком быстро выбрался из подвала.',
      helped:'Отправила художнику твои пометки. Он и правда пропустил целую лестницу.',
      declined:'Художник обещал сам всё перепроверить. Карту пока отложили.'
    }
  ],
  tim:[
    {
      title:'Концертная запись',
      ask:'Послушаешь запись в наушниках? На втором куплете слышу какой-то треск.',
      helped:'Нашёл кабель, который трещал на твоих отметках. Успел заменить до саундчека.',
      declined:'С утра переслушивал дорожки по одной. Нашёл треск только перед репетицией.'
    },
    {
      title:'Порядок песен',
      ask:'Поможешь расставить песни? Хочу оставить басисту время сменить инструмент.',
      helped:'Поставил соло барабанщика после второй песни, как ты советовал. У басиста теперь есть целых три минуты.',
      declined:'Решили сделать короткий перерыв в середине концерта, чтобы поменять инструменты.'
    }
  ]
}
export const requestStory=({id,story})=>requests[id][story]
export const isRequest=n=>n.kind==='help'||n.kind==='decline'
export const requestReply=n=>requestStory(n)[n.kind==='help'?'helped':'declined']

export function morningRequest(s){
  const a=s.social
  a.request=null
  const yesterday=s.history[0]
  const note=yesterday?.day===s.day-1&&yesterday.social?.notes.find(isRequest)
  if(note)a.friends[note.id].line=requestReply(note)

  // Invitations are on odd days. Rotate through people already met, starting
  // with Alex on day two. Opening a screen never draws from the behaviour RNG.
  if(s.day%6!==2)return
  const ids=Object.keys(a.friends).filter(id=>!a.friends[id].missedDay)
  if(!ids.length)return
  const id=ids[((s.day-2)/6)%ids.length]
  const story=((a.friends[id].lastRequest??-1)+1)%requests[id].length
  a.request={id,story}
}

export function helpReward(s){
  const friend=s.social.friends[s.social.request.id]
  return {gain:Math.min(8,100-friend.points),relief:Math.min(10,s.social.lonely)}
}

export function activeRequest(s){
  return !s.done&&s.i===requestSlot?s.social.request:null
}

// At exactly half a stage help wins the tie, so there is only one main action.
export function helpProgress(s){
  const spent=s.parts.help||0,duration=span(s)
  return spent>=duration/2?'complete':spent+duration-s.elapsed<duration/2?'late':'open'
}
