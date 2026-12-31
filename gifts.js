import {reserved} from './economy.js'

// Each small gift is tied to a friend's established interests.
export const giftCatalog={
  alex:[
    {title:'Карманный сборник шахматных задач',price:240,line:'Вот это находка! Возьму на смену, будем решать в обед.'},
    {title:'Набор латок для велосипеда',price:190,line:'Как раз последние две оставил у озера. Спасибо, выручил!'}
  ],
  vika:[
    {title:'Конверты для фотоплёнки',price:180,line:'У меня как раз негативы по всему столу лежат. Как ты угадал?'},
    {title:'Альбом для маленьких отпечатков',price:320,line:'Сюда будут снимки с наших прогулок. Начну с того голубя.'}
  ],
  sonya:[
    {title:'Закладка с картой старого города',price:150,line:'Ого, вот тут раньше был тайный проход! Покажу в книжном клубе.'},
    {title:'Блокнот для сюжетных заметок',price:250,line:'Теперь коту из рассказа точно достанется отдельная глава.'}
  ],
  tim:[
    {title:'Кабельные метки для студии',price:160,line:'Наконец басист перестанет путать свой кабель с моим!'},
    {title:'Открытка с афишей старого джаз-клуба',price:220,line:'Слушай, мой наставник там играл. Повешу рядом с пультом.'}
  ]
}
export function planGift(s,id){
  // Old saves in the middle of a day cannot acquire a new offer.
  if(s.social.gift===undefined||s.i!==8||s.done)return
  if(s.social.gift?.changed)s.will++
  s.social.gift=null
  const f=s.social.friends[id]
  if(s.day<8||!f||f.points<35||f.missedDay||s.day-(f.lastGift?.day??-100)<10)return
  const item=f.lastGift?1-f.lastGift.item:(s.seed>>>15)%2
  const wanted=f.points>=55&&s.money>=reserved(s)+5000+giftCatalog[id][item].price&&(s.seed>>>12)%100<30
  s.social.gift={id,item,wanted,changed:false}
}
function giftReason(s,d,fare){
  if(s.social.friends[d.id].missedDay)return 'Сначала нужно помириться'
  if(s.money-fare-giftCatalog[d.id][d.item].price<reserved(s))return 'Оставим деньги на счета'
  return ''
}
export function giftChoice(s){
  const d=s.social.gift
  if(!d||s.done||s.i!==8)return null
  const item=giftCatalog[d.id][d.item]
  const reason=giftReason(s,d,s.city.trip?0:s.city.route.fare)
  return {...d,...item,reason,buy:!reason&&d.wanted!==d.changed}
}
export function toggleGift(s){
  const d=giftChoice(s)
  if(!d||!d.changed&&(d.reason||s.will<1))return false
  s.will+=d.changed?1:-1
  s.social.gift.changed=!d.changed
  return true
}
// Settle only after a successful meeting with this very person. A cancelled
// decision restores its will even if the player changes the route or runs short of cash.
export function finishGift(s,id){
  const d=s.social.gift
  if(s.i!==8||!d)return null
  s.social.gift=null
  if(id!==d.id||giftReason(s,d,0)){
    if(d.changed)s.will++
    return null
  }
  if(d.wanted===d.changed)return null
  const item=giftCatalog[id][d.item]
  s.social.friends[id].lastGift={day:s.day,item:d.item}
  s.money-=item.price
  return item
}
