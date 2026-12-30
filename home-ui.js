import {addressLink} from './housing-ui.js'
import {fxHome} from './housing.js'
import {reserved} from './economy.js'
import {goods,zones,activeItems,comfort,offer} from './home.js'
import {nextCleaning} from './engine.js'
import {stamp} from './schedule.js'

const priceLabel=n=>n.toLocaleString('ru-RU')+' ₽'
const verbs={buy:'Купить',place:'Поставить',repair:'Починить'}
const shortNames={bed:'Спальня',desk:'Стол',kitchen:'Кухня',lounge:'Гостиная'}
const zoneIds=room=>Object.keys(goods).filter(id=>goods[id].room===room)
const itemIcons={
  curtains:'M3 4h18M5 4v16l4-1-2-7 3-8m9 0v16l-4-1 2-7-3-8M6 12h2m8 0h2',
  mattress:'M3 18V7m18 11v-5H3m0 3h18M6 13V9h4v4m1-3h7q3 0 3 3',
  chair:'M8 12V5q0-2 2-2h4q2 0 2 2v7M5 9v5h14V9m-7 5v6m-5 1 5-2 5 2',
  monitor:'M3 4h18v13H3zM12 17v3m-4 1h8M7 13l4-4m0 4 2-2',
  cooker:'M4 10h16v6q0 4-4 4H8q-4 0-4-4zm-2 2h2m16 0h2M4 7h16M10 7V4h4v3m-4 7h4',
  washer:'M5 3h14v18H5zM5 8h14M9 5.5h2M8 13q4 10 8 0m-4 1 2-3',
  lamp:'M8 3h8l3 8H5zM12 11v10m-5 0h10m-1-10v4',
  bench:'M2 12h20M5 6v12m3-10v8m11-10v12m-3-10v8',
  vacuum:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M6 12h12m-8-4h4m-3 8h2'
}
const art=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${itemIcons[id]}"/></svg>`
function itemRow(s,id){
  const item=goods[id],h=s.home,condition=h.owned[id],q=offer(s,id)
  const state=condition===undefined?'':condition===0?'Сломано':
    h.corner!==id&&item.corner?'На хранении':
    ['monitor','vacuum','washer','cooker'].includes(id)?'Состояние '+Math.ceil(condition)+'%':'Установлено'
  const label=q?.action==='buy'?priceLabel(item.price):q?verbs[q.action]:'✓'
  return `<button class="itemRow" data-item="${id}">
    <span class="itemArt">${art(id)}</span><span><b>${item.title}</b><small>${item.info}</small>
    ${state?`<small class="${condition<=50?'warm':'value'}">${state}</small>`:''}</span>
    <strong class="${q&&!q.allowed?'muted':''}">${label}</strong></button>`
}
export function homeView(s,room){
  const h=s.home,active=activeItems(h)
  const i=nextCleaning(s)
  const pins=Object.keys(zones).map(r=>{
    const ids=zoneIds(r),count=ids.filter(id=>active.includes(id)).length
    const damaged=ids.some(id=>h.owned[id]<=50)
    return `<button class="pin ${r}" data-room="${r}" aria-pressed="${r===room}"><span>${shortNames[r]}${damaged?' !':count?' · '+count:''}</span></button>`
  }).join('')
  return `<div class="pad"><div class="line"><h2>Квартира Миши</h2><button class="link" data-act="care">Как ухаживать?</button></div>
    ${addressLink(s)}</div>
    <div class="flat">${pins}</div>
    <div class="pad"><div class="houseBar">
    <div><small>Чистота</small><b class="${h.clean<25?'warm':''}">${h.clean}%</b></div>
    <div><small>Уют</small><b>${comfort(h,fxHome(s))}%</b></div>
    ${i>=0?`<button data-act="clean" class="clean">${h.cleanAt===i?'Отменить':'Уборка в'} ${stamp(s.times[i])}</button>`:'<small>Уборка завтра</small>'}</div>
    ${h.cleanAt!=null?'<p class="note">Уборка в плане только на сегодня. Миша может отвлечься.</p>':''}
    ${s.done?'<p class="note">День завершён. Покупки и перестановка доступны с утра.</p>':''}
    <div class="line"><h3>${zones[room][0]}</h3><small>${zones[room][1]}</small></div>
    ${room==='lounge'?'<p class="note">В свободном углу есть место для кресла или скамьи. Их можно менять бесплатно.</p>':''}
    ${zoneIds(room).map(id=>itemRow(s,id)).join('')}
    <p class="note">Нажми на зону квартиры, чтобы выбрать мебель и технику. Цифры показывают количество работающих улучшений.</p>
    </div>`
}
export function itemSheet(s,id){
  const item=goods[id],h=s.home,q=offer(s,id)
  const corner=item.corner&&h.corner&&h.corner!==id
  const detail=corner?'На хранение отправится «'+goods[h.corner].title+'». Вернуть можно бесплатно.':''
  const pending=h.owned[id]>0&&!s.place.items.includes(id)&&activeItems(h).includes(id)
  return `<span class="itemArt">${art(id)}</span><h2>${item.title}</h2><p>${item.info}</p>
    ${q?`<p class="muted">${detail} ${item.room==='bed'?'Действует с ближайшей ночи.':id==='vacuum'?'Запускается вечером.':'Изменение вступает в силу со следующего этапа.'}</p>
    <div class="box"><div class="row">На счету <b>${priceLabel(s.money)}</b></div>
    <div class="row">${verbs[q.action]} <b>${priceLabel(q.amount)}</b></div>
    <div class="row">${s.money<q.amount?'Не хватает':'Останется'} <b>${priceLabel(Math.abs(s.money-q.amount))}</b></div></div>
    ${q.allowed && q.amount && s.money-q.amount<reserved(s)?'<p class="warm">После покупки денег на сегодняшние счета пока не хватит.</p>':''}
    ${q.allowed?`<button class="wide" data-act="confirmHome">${verbs[q.action]}${q.amount?' за '+priceLabel(q.amount):' бесплатно'}</button>`:'<p class="warm">'+(s.done?'Загляни утром.':'Недостаточно денег.')+'</p>'}`:
    '<p class="value">'+(pending?'Установлено. Вступит в силу при следующем использовании.':'Установлено и работает.')+'</p>'}`
}
export function homeGuide(){
  return `<h2>Домашние дела</h2>
    <h3>Чистота</h3><p>За день квартира теряет 5 пунктов чистоты. Готовка без посудомойки и тренировка отнимают ещё по 2 за полный этап. Чем грязнее дома, тем охотнее Миша берётся за уборку.</p>
    <p>В «Доме» можно разово поставить уборку на ближайшее свободное время. Чтобы убираться регулярно, выбери «Навести порядок» в плане.</p>
    <h3>Уют</h3><p>Каждая работающая покупка даёт 5 пунктов уюта. Если вечером чистота ниже 25%, Миша получает +7 стресса и −4 настроения. При уюте от 60% — −4 стресса и +3 настроения.</p>
    <h3>Ремонт</h3><p>Техника изнашивается при использовании. При состоянии 50% и ниже на карте появится знак «!». Выбери прибор для ремонта. При 0% бонус отключается. Миша справится и без техники.</p>`
}
