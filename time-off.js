import {rates} from './career.js'

const holidays=['День города','Праздник фонарей','День соседей','Фестиваль первого снега']
export const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
export const offOptions=['rest','book','study','chat','tidy','scroll']
export const newTimeOff=()=>({fiveDays:false,used:0,booked:0,plan:{3:'rest',5:'book'},today:null})
export const dayBlock=i=>i===3||i===5
export const freeBlock=(s,i=s.i)=>!!s.timeOff?.today&&dayBlock(i)
export function leaveBalance(s){
  const minutes=Object.values(s.career.progress).reduce((n,p)=>n+p.minutes,0)
  const step=40*60
  return {available:Math.max(0,Math.floor(minutes/step)-s.timeOff.used),remaining:step-minutes%step}
}
export function bookLeave(s,count){
  if(!Number.isInteger(count)||count<0||count>3||count>leaveBalance(s).available)return false
  s.timeOff.booked=count
  return true
}
export function planFreeBlock(s,i,key){
  if(!dayBlock(i)||!offOptions.includes(key))return false
  s.timeOff.plan[i]=key
  return true
}
function dayOff(day,fiveDays,booked){
  if(fiveDays){
    if(day%7===6||day%7===0)return {kind:'weekend',title:'Выходной'}
    if(day>=10&&(day-10)%28===0)return {kind:'holiday',title:holidays[((day-10)/28)%holidays.length]}
  }
  return booked?{kind:'leave',title:'Отпуск'}:null
}
// Forecast and morning use the same calendar. Skip weekends and holidays
// when consuming a booked working day.
export function upcomingDays(s,count=7){
  let booked=s.timeOff.booked
  return Array.from({length:count},(_,i)=>{
    const day=s.day+i+1
    const off=dayOff(day,s.timeOff.fiveDays,booked)
    if(off?.kind==='leave')booked--
    return {day,off}
  })
}
export function openTimeOff(s){
  const t=s.timeOff
  if(t.today?.day===s.day)return
  const off=dayOff(s.day,t.fiveDays,t.booked)
  t.today=off
  if(!off)return
  off.day=s.day
  if(off.kind==='leave'){
    t.used++
    t.booked--
  }
  // Fixed daily allowance, unaffected by edited shift boundaries or furniture.
  off.pay=off.kind==='weekend'?0:rates(s.career).slow*2
  s.money+=off.pay
}
