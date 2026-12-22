const $=id=>document.getElementById(id),icons={
settings:'M4 7h5m4 0h7M4 17h8m4 0h4M9 4v6m7 4v6',
pen:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4',
fire:'M12 22C3 22 2 13 7 8q0 3 2 4Q13 8 11 2q7 3 6 10l2-3c5 9-2 13-7 13Z',
scale:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3M7 9q5-4 10 0m-5 3 2-4',
left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',close:'M5 5l14 14M19 5 5 19'}
function icon(k){return '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i))
const key='forma-v1',iso=d=>[d.getFullYear(),... [d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0'))].join('-'),now=()=>iso(new Date()),dt=d=>new Date(d+'T12:00:00'),shift=(d,n)=>{let a=dt(d);a.setDate(a.getDate()+n);return iso(a)},fmt=(d,month='short')=>dt(d).toLocaleDateString('ru',{day:'numeric',month}).replace('.',''),num=n=>n.toLocaleString('ru',{maximumFractionDigits:2})
let db={rows:{},w:72,c:3300},date=now(),offset=-1,metric='w',days=7,timer
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2700)}
try{db=JSON.parse(localStorage.getItem(key))||db}catch{toast('Хранилище браузера недоступно')}
function persist(data){try{localStorage.setItem(key,JSON.stringify(data));db=data;return true}catch{alert('Не удалось сохранить данные. Проверь доступ к хранилищу браузера.');return false}}
const dates=()=>Object.keys(db.rows).sort().reverse(),active=(id,v)=>$(id).classList.toggle('active',v)
function goal(){
$('target').textContent=num(db.w);$('daily').textContent=num(db.c)+' ккал в день'
let last=dates().find(d=>db.rows[d].w!=null),diff=db.w-db.rows[last]?.w
$('distance').textContent=!last?'Жду первое взвешивание':diff===0?'Цель достигнута!':'Осталось '+(diff>0?'набрать ':'сбросить ')+num(Math.abs(diff))+' кг'
}
$('settings').onclick=$('edit').onclick=()=>{$('gw').value=db.w;$('gc').value=db.c;$('modal').showModal()}
$('closeModal').onclick=()=>$('modal').close()
$('goals').onsubmit=e=>{e.preventDefault();if(persist({...db,w:+$('gw').value,c:+$('gc').value})){$('modal').close();goal();chart();toast('Цели обновлены')}}
function calories(n){
offset=n;active('same',!n);active('yesterday',!!n)
$('cal').value=db.rows[shift(date,n)]?.c??''
$('cal').ariaLabel='Калории за '+fmt(shift(date,n));$('err').textContent=''
}
function openDay(d,n=0){
date=d;$('date').max=now();$('date').value=d;let today=d===now()
$('day').textContent=(today?'Сегодня, ':'')+fmt(d,'long')+(d.slice(0,4)!==now().slice(0,4)?' '+d.slice(0,4):'')
$('next').disabled=today;$('today').hidden=today
$('weight').value=db.rows[d]?.w?.toString().replace('.',',')??''
$('yesterday').textContent=today?'Вчера':fmt(shift(d,-1))
$('same').textContent=today?'Сегодня':fmt(d)
calories(n);goal();chart()
}
$('yesterday').onclick=()=>offset!==-1&&calories(-1);$('same').onclick=()=>offset!==0&&calories(0)
$('date').onchange=e=>openDay(e.target.value&&e.target.value<=now()?e.target.value:now())
$('prev').onclick=()=>openDay(shift(date,-1));$('next').onclick=()=>openDay(shift(date,1));$('today').onclick=()=>openDay(now(),-1)
$('form').onsubmit=e=>{
e.preventDefault()
let w=$('weight').value.trim().replace(',','.'),c=$('cal').value.trim(),cd=shift(date,offset)
if(w&&(!/^\d{1,3}(\.\d{1,2})?$/.test(w)||+w<=0))return $('err').textContent='Проверь вес, например 60,5 кг.'
if(c&&!/^\d+$/.test(c))return $('err').textContent='Укажи калории целым числом.'
let rows=structuredClone(db.rows),remove=[]
for(let [d,k,v] of [[date,'w',w],[cd,'c',c]]){
let r=rows[d]??={}
if(v)r[k]=+v
else if(k in r){remove.push((k==='w'?'Вес':'Калории')+' за '+fmt(d));delete r[k]}
if(!Object.keys(r).length)delete rows[d]
}
if(!w&&!c&&!remove.length)return $('err').textContent='Введи вес или калории.'
if(remove.length&&!confirm('Удалить эти данные?\n'+remove.join('\n')))return
if(persist({...db,rows})){openDay(date,offset);toast(remove.length?'Данные обновлены':(w?'Вес за '+fmt(date)+' сохранён':'')+(w&&c?' · ':'')+(c?'Калории за '+fmt(cd)+' сохранены':''))}
}
function chart(){
let weight=metric==='w',u=weight?' кг':' ккал',color=weight?'#c0fc44':'#e98a45'
active('w',weight);active('c',!weight)
for(let b of $('period').children)b.classList.toggle('active',parseInt(b.textContent)===days)
let data=Array.from({length:days},(_,i)=>{let d=shift(date,1-days+i);return {i,d,v:db.rows[d]?.[metric]}}),points=data.filter(p=>p.v!=null),values=points.map(p=>p.v),len=points.length,diff=values[len-1]-values[0]
$('avg').innerHTML='Среднее за '+days+' дней<strong>'+(len?num(+(values.reduce((a,b)=>a+b,0)/len).toFixed(weight?2:0)):'—')+u+'</strong>'
$('delta').innerHTML='Изменение за период<strong>'+(len>1?(diff>0?'+':'')+num(+diff.toFixed(2)):'—')+u+'</strong>'
let W=$('plot').clientWidth,H=$('plot').clientHeight-34,L=len?48:10,R=W-21,lo=Math.min(...values),hi=Math.max(...values),pad=Math.max(weight?.3:100,(hi-lo)*.16)
lo=Math.max(0,lo-pad);hi+=pad
let x=i=>L+(R-L)*i/(days-1),y=v=>10+H*(hi-v)/(hi-lo)
let html='<svg width="100%" height="100%" font-size="12" fill="#a6abae">'
for(let i=0;i<5;i++){let a=10+i*H/4;html+='<path stroke="#303436" stroke-dasharray="4 4" d="M'+L+' '+a+'H'+R+'"/>';if(len)html+='<text y="'+(a+4)+'">'+num(+(hi-(hi-lo)*i/4).toFixed(weight?2:0))+'</text>'}
let ticks=W<500?4:7
for(let j=0;j<ticks;j++){let i=Math.round(j*(days-1)/(ticks-1));html+='<text x="'+x(i)+'" y="'+(H+31)+'" text-anchor="'+(!len&&!j?'start':'middle')+'">'+data[i].d.slice(5).split('-').reverse().join('.')+'</text>'}
if(len){
let line=points.map(p=>x(p.i)+','+y(p.v)).join(' ')
html+='<polyline points="'+line+'" stroke="'+color+'" stroke-width="3" fill="none" stroke-linejoin="round"/>'
for(let p of points)html+='<circle cx="'+x(p.i)+'" cy="'+y(p.v)+'" r="5" fill="'+color+'" stroke="#17191b" stroke-width="2"><title>'+fmt(p.d)+' · '+num(p.v)+u+'</title></circle>'
}
$('plot').innerHTML=html+'</svg>'+(!len?'<div class="empty"><span><b>Пока нет записей</b><br>Добавь '+(weight?'вес':'калории')+', чтобы увидеть график</span></div>':'')
}
for(let k of ['w','c'])$(k).onclick=()=>{metric=k;chart()}
for(let b of $('period').children)b.onclick=()=>{days=parseInt(b.textContent);chart()}
window.onresize=chart
function view(hist){
$('diary').hidden=hist;$('historyView').hidden=!hist;active('home',!hist);active('historyTab',hist)
if(!hist)return chart()
$('csv').disabled=!dates().length
$('list').innerHTML=dates().length?'<div class="line muted"><span>Дата</span><span>Вес, кг</span><span>Ккал</span></div>':'Здесь появятся сохранённые записи.'
for(let d of dates()){
let b=document.createElement('button'),r=db.rows[d];b.className='line';b.innerHTML='<span>'+dt(d).toLocaleDateString('ru')+'</span><span>'+(r.w?num(r.w):'—')+'</span><span>'+(r.c!=null?num(r.c):'—')+'</span>'+icon('pen');b.onclick=()=>{view(false);openDay(d);window.scrollTo(0,0)};$('list').append(b)
}}
$('home').onclick=()=>view(false);$('historyTab').onclick=()=>view(true)
$('csv').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeffДата;Вес (кг);Калории (ккал)\r\n'+dates().reverse().map(d=>[d,String(db.rows[d].w??'').replace('.',','),db.rows[d].c??''].join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='forma-'+now()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
openDay(now(),-1)

let installEvent
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone
$('install').hidden=installed()
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  installEvent=event
  $('install').hidden=false
})
$('install').onclick=async()=>{
  if(!installEvent)return $('help').showModal()
  let event=installEvent
  installEvent=null
  try{await event.prompt();await event.userChoice}catch{$('help').showModal()}
}
$('dismiss').onclick=()=>$('help').close()
window.addEventListener('appinstalled',()=>{
  $('install').hidden=true
  $('help').close()
  toast('Форма установлена')
})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>console.warn('Офлайн-режим недоступен'))
let calendarDay=now()
function rollover(){
  if(now()===calendarDay)return
  const old=calendarDay
  calendarDay=now()
  if(date===old&&$('weight').value===(db.rows[date]?.w?.toString().replace('.',',')??'')&&$('cal').value===String(db.rows[shift(date,offset)]?.c??''))openDay(calendarDay,-1)
  else{
    $('date').max=calendarDay
    $('next').disabled=false
    $('today').hidden=false
    $('day').textContent=fmt(date,'long')
    $('yesterday').textContent=fmt(shift(date,-1))
    $('same').textContent=fmt(date)
  }
}
window.addEventListener('focus',rollover)
document.addEventListener('visibilitychange',rollover)
setInterval(rollover,60000)
