const $=id=>document.getElementById(id), main=document.querySelector('main'),dialog=document.querySelector('dialog')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const read=(k,d)=>JSON.parse(localStorage.getItem('orbit.'+k)||'null')??d
function save(k,d){try{localStorage.setItem('orbit.'+k,JSON.stringify(d));return true}catch{alert('Недостаточно места для сохранения');return false}}
const extra=read('words',[]),historyMap=read('days',{}),config=read('ai',{mode:0,urls:['','','']})
for(let [id,...w] of extra)topics.find(t=>t.id===id)?.words.push(w)
const dirs=['Научный словарь и академический язык','Разговорный словарь'],tabs=['Практика словаря','Практика грамматики','Весь словарь','Вся грамматика'],types=['Карточки','Предложение','Синонимы','Определение']
let page=0,activeDirection=0,kind=0,rev=0,activeSection='',topic='',filter='',deck=[],pos=0,g=null,seen=false,by=false
const day=(d=new Date())=>new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())).toISOString().slice(0,10)
function count(id){let a=historyMap[id]??=[];if(!a.includes(day())){a.push(day());a.sort();save('days',historyMap)}refresh()}
function meter(id){
 let a=historyMap[id]||[],days=a.map(x=>(Date.parse(day())-Date.parse(x))/86400000).filter(x=>x>=0&&x<14),p=practiceScore(id)
 return '<small>Недавняя практика · '+p+'%</small><progress max=100 value='+p+'></progress><small>'+(!a.length?'Ещё не практиковалось':(days.length?'':'Пора повторить · ')+a.at(-1).split('-').reverse().join('.'))+' · '+days.length+' дн. из 14</small>'
}
const bar=t=>'<div data-id="'+t.id+'">'+meter(t.id)+'</div>'
function refresh(){document.querySelectorAll('[data-id]').forEach(e=>e.innerHTML=meter(e.dataset.id))}
document.addEventListener('visibilitychange',refresh);window.addEventListener('pageshow',refresh)
const hint='<details><summary>Как считается недавняя практика?</summary>Шкала показывает регулярность за 14 дней независимо от ошибок. День за последнюю неделю даёт 20 баллов, за предыдущую — 10. Максимум 100.</details>'
const btn=(s,f,c='')=>'<button class="'+c+'" onclick="'+f+'">'+s+'</button>'
function sel(label,id,list,v,change=''){return '<label>'+label+'<select id="'+id+'" onchange="'+change+'">'+list.map(([x,s])=>'<option value="'+esc(x)+'" '+(String(x)===String(v)?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'}
const indexed=a=>a.map((x,i)=>[i,x]), opts=a=>a.map(t=>[t.id,t.title]), sections=a=>[...new Set(a.map(t=>t.section))].map(x=>[x,x])
const all=()=>topics.filter(t=>activeDirection<0||t.dir===activeDirection), sub=()=>all().filter(t=>!activeSection||t.section===activeSection), chosen=()=>sub().filter(t=>!topic||t.id===topic)
function show(s){main.innerHTML=s;scrollTo(0,0)}
function pop(s){dialog.innerHTML=s+btn('Закрыть','dialog.close()','wide');dialog.showModal()}
function go(i){
 page=i;g=null;grammarQueue=null;activeSection=topic=filter='';activeDirection=-1;by=false
 document.querySelector('nav').innerHTML=tabs.map((x,j)=>btn('<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="'+['M7 4h14v16H7z M3 7v10','M4 16L17 3l4 4L8 20H4z M14 6l4 4','M3 4q5-2 9 1 4-3 9-1v16q-5-2-9 0-4-2-9 0z M12 5v15','M4 3h16v18H4z M8 8h8M8 12h8M8 16h5'][j]+'"/></svg>'+x.replace(' ','<br>'),'go('+j+')',i===j?'on':'')).join('')
 let h='<h1>'+tabs[i]+'</h1>'
 if(!i)return show(h+dirs.map((d,j)=>{let a=topics.filter(t=>t.dir===j);return btn('<svg viewBox="0 0 150 150" fill="none" stroke="currentColor" stroke-width="1.3">'+Array.from({length:7},(_,k)=>'<ellipse cx="75" cy="75" rx="72" ry="'+(j?36:25)+'" transform="rotate('+(k*(j?9:26))+' 75 75)"/>').join('')+'<circle cx="75" cy="75" r="10" fill="'+(j?'#154843':'#b8ffcf')+'"/></svg><b>'+d+'</b><span>'+a.flatMap(t=>t.words).length+' карточек · '+a.length+' тем　→</span>','activeDirection='+j+';prepare()','hero '+(j?'mint':''))}).join('')+'<section><b>Сегодня</b><p>Тем в практике · '+Object.entries(historyMap).filter(([id,a])=>!id.startsWith('word:')&&a.includes(day())).length+'</p>'+hint+'</section>')
 if(i===2)return library()
 show(h+(i===1?'<section><b>Повторение по прогрессу</b><p>'+adaptiveHint+'</p>'+btn('Подобрать 6 тем','autoGrammar()','wide primary')+'</section>':'')+hint+groups.map(name=>'<h2>'+name+'</h2>'+rules.filter(t=>t.group===name).map(t=>'<section><b>'+t.n+'. '+t.title+'</b>'+bar(t)+(i===3?rule(t):'')+btn('Практиковаться →','train('+t.n+')','link')+'</section>').join('')).join(''))
}
const rule=t=>'<p>'+t.body+'</p><aside>'+t.ex+'</aside>'
function filters(){return sel('Раздел','part',[['','Все разделы'],...sections(all())],activeSection,"activeSection=this.value;topic='';redraw()")+sel('Тема','topic',[['','Все темы'],...opts(sub())],topic,'topic=this.value;redraw()')}
function redraw(){page===2?library():prepare()}
const ratings=read('ratings.v1',{})
const wordIds=new WeakMap()
const occurrences=new Map()
for(const t of topics)for(const w of t.words){
 const base=JSON.stringify([t.id,w[0],w[1]])
 const n=occurrences.get(base)||0
 occurrences.set(base,n+1)
 wordIds.set(w,w[4]||base+'#'+n)
}
let modes=[0],marked=false
const style=document.createElement('style')
style.textContent=`
#flash{touch-action:pan-y pinch-zoom;user-select:none;-webkit-user-select:none;transition:translate .15s}
#flash.revealed{background:#323976}
#choices{max-height:26vh;overflow-y:auto;overscroll-behavior:contain}
#choices button,.pick{width:100%;text-align:left;white-space:normal;line-height:1.35;margin:3px 0}
#choices button[aria-pressed=true],.pick[aria-pressed=true]{background:#eeefff;color:#373bb2;border-color:#9396ef}
#votes button{font-size:16px;min-height:52px}
#votes button:first-child{background:#ffebe5;color:#94381b}
#votes button:last-child{background:#b5efdb;color:#124435}
#feedback{text-align:center;padding:6px;margin:4px}#feedback:empty{display:none} @media(max-height:700px){#flash{min-height:132px;margin:5px 0;font-size:22px} #flash small{margin:7px}main h2{font-size:17px;margin:6px 0}#advance{padding:8px;margin-top:4px}}
#launch{margin-top:12px}
`
document.head.append(style)
// Keep word history separate from topic IDs while sharing the same calendar.
const wordKey=w=>'word:'+wordIds.get(w)
function wordBar(w){
 const id=wordKey(w)
 return '<div class="wordMeter" data-id="'+esc(id)+'">'+meter(id)+'</div>'
}
function practiceScore(id){
 const now=Date.parse(day())
 return Math.min(100,(historyMap[id]||[]).reduce((sum,date)=>{
  const age=(now-Date.parse(date))/86400000
  return sum+(age<0||age>=14?0:age<7?20:10)
 },0))
}
// Weighted sampling without replacement. A fully practiced item retains a chance.
function prioritize(items,key){
 return items.map(item=>({item,rank:-Math.log(1-Math.random())/(1+(100-practiceScore(key(item)))/20)}))
 .sort((a,b)=>a.rank-b.rank).map(entry=>entry.item)
}
let grammarQueue=null,shortRound=false
function autoGrammar(){
 grammarQueue=prioritize(rules,t=>t.id).slice(0,6).map(t=>({t,task:t.tasks[Math.floor(Math.random()*t.tasks.length)]}))
 pos=0;g=grammarQueue[0].t;card()
}
const savedPicks=read('picks.v1',{})
let draft,choicesForList
function pool(){
 const ids=!by&&savedPicks[activeDirection]?new Set(savedPicks[activeDirection]):null
 return chosen().flatMap(t=>t.words.map(w=>({t,w,id:wordIds.get(w)}))).filter(x=>!ids||ids.has(x.id))
}
function pickWords(){
 choicesForList=all().flatMap(t=>t.words.map(w=>({t,w,id:wordIds.get(w)})))
 draft=new Set(savedPicks[activeDirection]||[])
 pop('<h2 tabindex="-1" autofocus>Слова для тренировки</h2><input id=findWord type=search placeholder="Слово, перевод или тема" oninput="drawList()">'+
 '<div class=row>'+btn('Все найденные','pickMatches()')+btn('Снять все','draft.clear();drawList()')+'</div>'+
 '<div id=pickRows></div><button id=applyList class="wide primary" onclick="applyPicks()"></button>')
 drawList()
}
function matches(x){
 const q=$('findWord').value.trim().toLowerCase()
 return (x.w[0]+' '+x.w[1]+' '+x.t.section+' '+x.t.title).toLowerCase().includes(q)
}
function pickMatches(){
 choicesForList.filter(matches).forEach(x=>draft.add(x.id));drawList()
}
function updateTotal(){
 $('applyList').textContent='Применить · '+draft.size
 $('applyList').disabled=!draft.size
}
function drawList(){
 $('pickRows').innerHTML=choicesForList.map((x,i)=>matches(x)?
 '<label><input type=checkbox value="'+i+'" '+(draft.has(x.id)?'checked':'')+'><span><b>'+esc(x.w[0])+'</b> · '+practiceScore(wordKey(x.w))+'%<br>'+esc(x.w[1])+'<br><small>'+esc(x.t.title)+'</small></span></label>':'').join('')||'Ничего не найдено'
 $('pickRows').onchange=e=>{
  const id=choicesForList[e.target.value].id
  if(e.target.checked)draft.add(id);else draft.delete(id)
  updateTotal()
 }
 updateTotal()
}
function applyPicks(clear=false){
 if(clear)delete savedPicks[activeDirection]
 else{
  if(!draft.size)return
  savedPicks[activeDirection]=[...draft]
  dialog.close()
 }
 save('picks.v1',savedPicks);prepare()
}
function pickControls(){
 const selected=savedPicks[activeDirection]
 return '<p><b>'+(selected?'Мой список · '+pool().length:'Весь словарь · '+pool().length)+'</b></p>'+
 btn(selected?'Изменить список':'Выбрать слова','pickWords()','wide')+
 (selected?btn('Вернуть весь словарь','applyPicks(true)','link'):'')
}
const adaptiveHint='<small>Чем ниже процент за последние 14 дней, тем чаще слово или тема попадает в подборку. Процент отражает регулярность занятий.</small>'
style.textContent+=`
#pickRows{height:38dvh;max-height:40vh;overflow:auto;overscroll-behavior:contain;margin:12px 0}
#pickRows label{display:flex;align-items:center;gap:12px;border-bottom:1px solid #e5e7f0;padding:10px 2px;overflow-wrap:anywhere}
#pickRows input{accent-color:#4647cb;margin:0;width:22px;height:22px;min-height:22px}
#pickRows b{font-size:16px;color:#192348}
.wordMeter{background:#f0f3fa;border-radius:12px;padding:8px 12px;margin:8px 0}
.wordMeter small:first-child:before{content:"Слово · "}
.wordMeter progress{accent-color:#11816b;display:block;margin:4px 0}
.wordMeter small{font-size:13px}
#translation{font-size:18px;color:#424ba6;margin:-6px 0 14px}
`


function selectGroup(value){
 activeSection=value;topic=''
 if(page===2)library()
 else prepare()
}
function sectionPicker(){
 let choices=sections(all())
 pop('<h2>Выбери раздел</h2><div id=choices>'+choices.map(([s],i)=>
 '<button aria-pressed="'+(s===activeSection)+'">'+esc(s)+'</button>').join('')+'</div>')
 $('choices').querySelectorAll('button').forEach((el,i)=>el.onclick=()=>{dialog.close();selectGroup(choices[i][0])})
}
function toggleMode(i){
 modes=i<0?[0]:modes.includes(i)?modes.filter(x=>x!==i):[...modes,i].sort()
 if(i===-1)modes=[0,1,2,3]
 renderModes()
}
function renderModes(){
 $('modes').innerHTML=types.map((s,i)=>'<button class=pick aria-pressed="'+modes.includes(i)+'" onclick="toggleMode('+i+')">'+(modes.includes(i)?'✓　':'○　')+(i?s:'Перевод с переворотом')+'</button>').join('')+
 btn(modes.length===4?'Только перевод':'Выбрать все','toggleMode('+(modes.length===4?-2:-1)+')','link')+
 (modes.some(k=>k<2)?'<div>'+sel('Показать сначала','rev',indexed(['Английский → русский','Русский → английский']),rev,'rev=+this.value')+'</div>':'')
 $('launch').disabled=!modes.length||(by&&!activeSection)||!pool().length
 $('launch').textContent=!modes.length?'Выбери задание':by&&!activeSection?'Выбери раздел':'Начать · '+pool().length
 $('brief').disabled=$('launch').disabled
 $('brief').textContent='По прогрессу · '+Math.min(12,pool().length)
}
function prepare(){
 show(btn('← Направления','go(0)','link')+'<h2>'+dirs[activeDirection]+'</h2><section><div class=row>'+
 btn('Вперемешку',"by=false;activeSection=topic='';prepare()",by?'':'on')+btn('По разделам','by=true;prepare()',by?'on':'')+'</div>'+
 (by?'<p>Раздел</p>'+btn(esc(activeSection||'Выбрать раздел')+' ▾','sectionPicker()','wide')+
 (activeSection?sel('Тема','topic',[['','Все темы'],...opts(sub())],topic,'topic=this.value;renderModes()'):''):pickControls())+
 '<h2>Виды заданий</h2><div id=modes></div><button id=launch class="wide primary" onclick="start(false)"></button><button id=brief class=wide onclick="start(true)"></button>'+adaptiveHint+'</section>')
 renderModes()
}
function start(short=false){
 if(!modes.length||(by&&!activeSection))return
 shortRound=short
 deck=prioritize(pool(),x=>wordKey(x.w))
 if(!deck.length)return
 if(short){
  deck.sort((a,b)=>Number(ratings[b.id]<0)-Number(ratings[a.id]<0))
  deck=deck.slice(0,12)
 }else{
  const priority=x=>ratings[x.id]<0?-1:practiceScore(wordKey(x.w))+(ratings[x.id]||0)
  deck.sort((a,b)=>priority(a)-priority(b))
 }
 deck.forEach((item,i)=>item.mode=modes[i%modes.length])
 pos=0;card()
}
function vote(know){
 if(g||kind||marked||!$('flash'))return
 marked=true
 const item=deck[pos]
 ratings[item.id]=know?Math.min(10,Math.max(0,ratings[item.id]||0)+1):-1
 save('ratings.v1',ratings)
 if(know){count(wordKey(item.w));count(item.t.id);next(false);return}
 if(!seen)flip()
 $('votes').hidden=true
 $('votes').style.display='none'
 // One extra attempt per pass, even if the answer stays unknown.
 if(!item.retry)deck.splice(Math.min(deck.length,pos+4),0,{...item,retry:true})
 $('flash').querySelector('small').textContent=item.retry?'Повторим в следующей тренировке':'Добавлено на повторение'
 $('advance').textContent='Далее →'
}
function bindSwipe(){
 const el=$('flash')
 let start=null,blocked=false
 el.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||marked)return
  blocked=false;start=[e.clientX,e.clientY,e.pointerId]
  el.setPointerCapture(e.pointerId)
 }
 el.onpointermove=e=>{
  if(!start||e.pointerId!==start[2])return
  const x=e.clientX-start[0],y=e.clientY-start[1]
  if(Math.abs(y)>12&&Math.abs(y)>Math.abs(x)){start=null;blocked=true;el.style.translate='';return}
  if(Math.abs(x)>10){blocked=true;el.style.translate=Math.max(-22,Math.min(22,x/4))+'px'}
 }
 el.onpointercancel=()=>{start=null;el.style.translate=''}
 el.onpointerup=e=>{
  if(!start||e.pointerId!==start[2])return
  const x=e.clientX-start[0],y=e.clientY-start[1]
  start=null;el.style.translate=''
  if(Math.abs(x)>=48&&Math.abs(x)>1.4*Math.abs(y)){blocked=true;vote(x>0)}
 }
 el.onclick=e=>{if(!marked&&(!blocked||e.detail===0))flip()}
}
function flip(){
 seen=!seen
 const el=$('flash')
 el.classList.toggle('revealed',seen)
 el.innerHTML=esc(deck[pos].w[seen?1-rev:rev])+'<small>↻ Перевернуть</small>'
}

function train(n){grammarQueue=null;g=rules[n-1];pos=0;card()}

function next(stop){

 if(stop)return g?go(page):prepare()
 if(++pos<(grammarQueue?.length??(g?g.tasks.length:deck.length))){if(grammarQueue)g=grammarQueue[pos].t;return card()}
 show('<section><h2>Круг завершён</h2>'+btn('Ещё круг',grammarQueue?'autoGrammar()':g?'train('+g.n+')':'start(shortRound)','wide primary')+btn('К списку','go(page)','wide')+'</section>')
}
function card(){
 seen=false;marked=false
 if(!g)kind=deck[pos].mode
 let {t,w}=g?{t:g,w:grammarQueue?.[pos].task??g.tasks[pos]}:deck[pos],writing=g||kind
 show('<div class=row><small>'+(pos+1)+' / '+(grammarQueue?.length??(g?2:deck.length))+'</small>'+btn('Завершить','next(true)','link')+'</div><h2>'+t.title+'</h2>'+bar(t)+(g?'':wordBar(w))+(writing?'<section><small>'+(g?'Целевая структура':types[kind])+'</small><h2>'+esc(w[g||kind>1?0:rev])+'</h2>'+(g?w[1]+btn('Посмотреть правило','pop(rule(g))','wide'):kind===1?'<p id=translation>'+esc(w[1-rev])+'</p>'+'Напиши предложение с этим выражением.':esc(w[1])+'<p>'+(kind===2?'Введи синонимы через запятую.':'Объясни значение своими словами.')+'</p>')+(!g&&kind===1?'<details><summary>Свой текст для перевода (необязательно)</summary><textarea id=source placeholder="Исходный текст на русском"></textarea></details>':'')+'<textarea id=answer lang=en placeholder="Ответ на английском"></textarea>'+btn('Проверить ответ','checkAnswer(this)','wide primary')+'<aside id=result></aside></section>':'<button class=flash id=flash>'+esc(w[rev])+'<small>↻ Нажми для перевода</small></button>')+(writing?btn('Далее →','next(false)','wide'):'<div id=votes class=row>'+btn('← Не знаю','vote(false)')+btn('Знаю →','vote(true)')+'</div><aside id=feedback role=status></aside><button id=advance class="wide" onclick="next(false)">Пропустить</button>'))
 if(!writing)bindSwipe()
}

function library(){show('<h1>Весь словарь</h1>'+btn('＋ Добавить слова','add()','wide primary')+'<section>'+sel('Направление','direction',[[-1,'Оба направления'],...indexed(dirs)],activeDirection,"activeDirection=+this.value;activeSection=topic='';library()")+filters()+sel('Грамматика','gram',[['','Все темы'],...opts(rules)],filter,'filter=this.value;list()')+'<input type=search id=query placeholder="Поиск по словарю" oninput="list()">'+hint+'</section><div id=items></div>');list()}
function tag(w){return w[3]||(/\b(must|could|should|might|may|can|would)\b/i.test(w[0])?'g11':'')}
function list(){let q=$('query').value.trim().toLowerCase();$('items').innerHTML=chosen().map(t=>{
 let a=t.words.filter(w=>(!filter||filter===tag(w))&&w.slice(0,2).join(' ').toLowerCase().includes(q))
 return a.length?'<section><small>'+esc(t.section)+'</small><h2>'+esc(t.title)+'</h2>'+bar(t)+'<details '+(q||filter||topic?'open':'')+'><summary>Карточки · '+a.length+'</summary>'+a.map(w=>'<article><b>'+esc(w[0])+'</b>'+esc(w[1])+'<small>'+esc(w[2])+' '+(rules.find(r=>r.id===tag(w))?.title||'')+'</small>'+wordBar(w)+'</article>').join('')+'</details></section>':''
}).join('')||'Ничего не найдено'}
function add(){
 if(activeDirection<0)activeDirection=0
 show(btn('← Словарь','library()','link')+'<h2>Добавить слова</h2><section>'+sel('Направление','direction',indexed(dirs),activeDirection,"activeDirection=+this.value;activeSection=topic='';targets()")+'<div id=targets></div>'+sel('Грамматическая тема','gram',[['','Не указана'],...opts(rules)],'')+'</section><section><h2>Вручную</h2><input id=en placeholder="English"><input id=ru placeholder="Перевод">'+btn('Добавить','insert([[$("en").value,$("ru").value]])'.replaceAll('"',"'"),'wide primary')+'</section><section><h2>С фотографии</h2><label>Камера или галерея<input type=file accept="image/*" id=file></label>'+btn('Распознать на устройстве','ocr(false)','wide')+(config.mode===2?btn('Отправить фото ассистенту','ocr(true)','wide'):'')+'<aside id=status></aside><textarea id=raw oninput="this.parentElement.lastElementChild.replaceChildren()" placeholder="Одна пара на строку&#10;energy — энергия"></textarea><div class=row>'+btn('Копировать','copyRaw()')+btn('Выбрать строки','parseRows()')+'</div><div id=pairs></div></section>')
 targets()
}
function targets(){if(!all().some(t=>t.section===activeSection))activeSection=all()[0].section;if(!sub().some(t=>t.id===topic))topic=sub()[0].id
 $('targets').innerHTML=sel('Раздел','section',sections(all()),activeSection,"activeSection=this.value;targets()")+sel('Тема','target',opts(sub()),topic,'topic=this.value')}
async function copyRaw(){try{await navigator.clipboard.writeText($('raw').value);$('status').textContent='Скопировано'}catch{$('raw').select();$('status').textContent='Выбери «Скопировать» для выделенного текста'}}
function parseRows(){
 $('pairs').innerHTML=$('raw').value.split(/\n/).filter(x=>x.trim()).map(line=>{
 let a=line.trim().split(/\s*[—–\t]\s*|\s+-\s+|\s+(?=[А-Яа-яЁё])/)
 return '<article class=row><input type=checkbox><div><input value="'+esc(a.shift())+'"><input value="'+esc(a.join(' '))+'"></div></article>'
 }).join('')+btn('Добавить выбранные','batch()','wide primary')
}
function batch(){insert([...$('pairs').querySelectorAll('article')].filter(e=>e.firstChild.checked).map(e=>[...e.lastChild.querySelectorAll('input')].map(i=>i.value)))}
function insert(rows){
 let a=rows.map(r=>r.map(s=>s.trim()))
 if(!a.length||a.some(r=>!r[0]||!r[1]))return alert('Выбери строки и заполни обе части каждой пары')
 let items=a.map(r=>[topic,...r,'',$('gram').value,crypto.randomUUID()])
 if(save('words',extra.concat(items))){extra.push(...items);for(const r of items){let w=r.slice(1);wordIds.set(w,w[4]);chosen()[0].words.push(w)};filter='';library()}
}
async function ocr(ai){
 let file=$('file').files[0],s=$('status'),raw=$('raw'),worker
 if(!file)return alert('Выбери снимок')
 s.textContent='Распознавание…'
 try{
 let img=new Image();img.src=URL.createObjectURL(file);await img.decode();URL.revokeObjectURL(img.src)
 let c=document.createElement('canvas'),scale=Math.min(1,2000/Math.max(img.width,img.height));c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height)
 if(ai)raw.value=await ask({image:c.toDataURL('image/jpeg',.82).split(',')[1]})
 else{
 let path=new URL('./',location.href).href
 worker=await Tesseract.createWorker('eng+rus',1,{workerPath:path+'worker.min.js',corePath:path+'tesseract-core-lstm.wasm.js',langPath:path.slice(0,-1),errorHandler:()=>{}})
 raw.value=(await worker.recognize(c)).data.text
 }
 if(raw.isConnected)$('pairs').innerHTML=''
 s.textContent='Проверь текст и раздели пары знаком —'
 }catch(e){s.textContent=ai?e.message:'Не удалось прочитать фото. Попробуй другой снимок или введи текст вручную.'}finally{worker?.terminate()}
}
let identity
const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)))
function deviceKey(){
 if(!identity)identity=(async()=>{
  const db=await new Promise((resolve,reject)=>{
   const r=indexedDB.open('orbit.gemma.device',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('keys')
   r.onsuccess=()=>resolve(r.result)
   r.onerror=()=>reject(r.error)
  })
  const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
  try{
   let pair=await request(db.transaction('keys').objectStore('keys').get('device'))
   if(!pair){
    pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify'])
    await request(db.transaction('keys','readwrite').objectStore('keys').put(pair,'device'))
   }
   return {device:b64(await crypto.subtle.exportKey('raw',pair.publicKey)),key:pair.privateKey}
  }finally{db.close()}
 })().catch(e=>{identity=null;throw e})
 return identity
}
async function showDevice(){
 const area=$('deviceCode')
 try{
  area.value=(await deviceKey()).device;area.hidden=false;area.select()
 }catch{area.hidden=false;area.value='Не удалось сохранить ключ устройства. Проверь доступ к хранилищу браузера.'}
}
async function gemmaCheck(url,data,signal){
 const {device,key}=await deviceKey()
 const body=JSON.stringify({...data,device,time:Date.now()})
 const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(url+'\n'+body))
 const r=await fetch(url,{method:'POST',credentials:'omit',redirect:'error',headers:{'Content-Type':'application/json','X-Signature':b64(signature)},body,signal})
 const result=await r.json().catch(()=>({}))
 if(r.status===429)return result.error==='rate'?'Слишком много запросов. Подожди минуту. Ответ сохранён.':'Квота Workers AI исчерпана. Ответ сохранён. Harper остаётся доступен.'
 if(r.status===403)return 'Устройство не авторизовано. Проверь код устройства в Worker и время на телефоне.'
 if(result.error==='setup')return 'Worker ещё не настроен. Проверь разрешённые устройства и подтверждение Workers Free.'
 if(r.status===400||r.status===413)return 'Проверь длину задания и ответа. Максимум 4000 символов в ответе.'
 if(!r.ok||!result.verdict||!result.explanation||!result.corrected)throw Error()
 return 'Gemma 4 · '+result.verdict+'\n'+result.explanation+'\n\nАнглийский вариант\n'+result.corrected
}
function taskDetails(t,w,task,answer,source){
 const base={task,topic:t.title,answer,source}
 if(task==='Грамматика')return {...base,structure:w[0],instruction:w[1],criteria:t.body,reference:t.ex}
 return {...base,word:w[0],meaning:w[1],instruction:['','Напиши предложение с этим выражением.','Введи синонимы через запятую.','Объясни значение своими словами.'][kind],
 reference:kind===2?Object.hasOwn(synonyms,w[0])?synonyms[w[0]]:undefined:undefined,
 criteria:kind===1?'Проверь формы слова, контекст и смысл исходного текста, если он дан.':kind===2?'Оцени каждый вариант по указанному значению.':'Сохрани существенный смысл без буквального совпадения.'}
}

function setup(){
 pop('<h2>Ассистент</h2><p>При включении ответы и задания отправляются выбранному сервису. Фото — только по отдельной кнопке. Укажи HTTPS-адрес защищённого шлюза без ключей.</p>'+sel('Проверка смысла','mode',indexed(['Только на устройстве','Cloudflare · Gemma 4','Ollama · Qwen3.5']),config.mode)+[1,2].map(i=>'<label>'+(i===1?'Worker':'Компьютер')+'<input id=url'+i+' type=url value="'+esc(config.urls[i])+'" placeholder="https://…"></label>').join('')+'<details><summary>Cloudflare · разрешить устройство</summary><p>Укажи адрес Worker с окончанием /check. Добавь открытый код этого браузера в DEVICE_KEYS на Worker. Секреты сюда не вводи.</p>'+btn('Показать код устройства','showDevice()','wide')+'<textarea hidden readonly id=deviceCode></textarea></details>'+btn('Сохранить','configure()','wide primary'))
}
function configure(){
 let mode=+$('mode').value,urls=['',$('url1').value.trim(),$('url2').value.trim()]
 try{for(let s of urls.slice(1).filter(Boolean)){let u=new URL(s);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error()}if(mode&&!urls[mode])throw Error()}catch{return alert('Проверь адрес HTTPS')}
 if(mode===1){let u=new URL(urls[1]);if(u.pathname!=='/check')return alert('Нужен адрес Worker с окончанием /check');urls[1]=u.href}
 Object.assign(config,{mode,urls});save('ai',config);dialog.close()
}
async function ask(data){
 let signal=new AbortController(),timer=setTimeout(()=>signal.abort(),45000)
 try{
 if(config.mode===1)return await gemmaCheck(config.urls[1],data,signal.signal)
 let r=await fetch(config.urls[config.mode],{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:signal.signal})
 if(r.status===429)throw Error( 'Квота исчерпана. Проверка смысла недоступна. Используй локальные функции.')
 if(!r.ok)throw Error()
 let {text}=await r.json();if(!text)throw Error();return text
 }catch(e){if(e.message.startsWith('Квота'))throw e;throw Error('Ассистент недоступен. Проверка смысла недоступна.')}finally{clearTimeout(timer)}
}
const synonyms={analyze:['examine','study','investigate'],assess:['evaluate','appraise','judge'],estimate:['approximate','gauge'],investigate:['examine','explore','study'],identify:['recognize','pinpoint'],avoid:['evade','steer clear of'],agree:['concur','see eye to eye'],arrange:['organize','organise','schedule'],complain:['grumble','protest'],decide:['choose','make up one’s mind']}
let linter
async function grammar(text){
 try{
 if(!linter){let {LocalLinter}=await import('./index.js'),{binary}=await import('./binary.js');linter=new LocalLinter({binary})}
 let issues=await linter.lint(text)
 return 'Harper · '+(issues.length?issues.map(x=>x.get_problem_text()+' — '+x.message()+' '+x.suggestions().map(s=>' → '+(s.get_replacement_text()||'убрать')).join('')).join('\n'):'замечаний по грамматике нет.')
 }catch(e){console.warn(e);linter=null;return 'Harper не загрузился. Грамматика не проверена.'}
}
function stem(a){return a.toLowerCase().replace(/\b(went|gone|made|took|taken|gave|given|wrote|written|had|did|done|was|were|been|is|are)\b/g,x=>({went:'go',gone:'go',made:'make',took:'take',taken:'take',gave:'give',given:'give',wrote:'write',written:'write',had:'have',did:'do',done:'do'}[x]||'be')).match(/[a-z]+/g)?.map(x=>x.replace(/ied$|ies$/,'y').replace(/(ing|ed|s)$/,'').replace(/e$/,'').replace(/(.)\1$/,'$1')).join(' ')||''}
async function checkAnswer(button){
 let answer=$('answer').value.trim(),out=$('result')
 if(!answer){out.textContent='Введи ответ';return}
 let {t,w}=g?{t:g,w:grammarQueue?.[pos].task??g.tasks[pos]}:deck[pos],task=g?'Грамматика':types[kind]
 if(!g)count(wordKey(w));count(t.id);button.disabled=true;out.textContent='Проверяем…'
 let source=$('source')?.value.trim(),notes=[]
 if(!g&&kind===1)notes.push('Поиск формы · '+((' '+stem(answer)+' ').includes(' '+stem(w[0])+' ')?'найдено возможное совпадение':'совпадение не найдено, сложные формы могут пропускаться'))
 if(!g&&kind===2)notes.push(...answer.toLowerCase().split(/[,;\n]+/).filter(x=>x.trim()).map(x=>x.trim()+' — '+(synonyms[w[0]]?.includes(x.trim())?'есть в списке':'нет в списке, нужна проверка')))
 const payload=taskDetails(t,w,task,answer,source)
 const remote=config.mode?ask(config.mode===1?payload:{...payload,target:w.slice(0,2)}).catch(e=>e.message):null
 notes.push(await grammar(answer));out.textContent=notes.join('\n\n')
 if(remote){out.textContent+='\n\nАссистент проверяет…';notes.unshift(await remote)}else notes.push('Проверка смысла и уместности недоступна. Для разбора структуры и объяснений подключи ассистента.')
 out.textContent=notes.join('\n\n');button.disabled=false
 save('results',[...read('results',[]),{date:day(),id:t.id,answer,notes}].slice(-50))
}
go(0)
