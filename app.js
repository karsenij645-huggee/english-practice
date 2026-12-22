const $=id=>document.getElementById(id), main=document.querySelector('main'),dialog=document.querySelector('dialog')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const read=(k,d)=>JSON.parse(localStorage.getItem('orbit.'+k)||'null')??d
function save(k,d){try{localStorage.setItem('orbit.'+k,JSON.stringify(d));return true}catch{alert('Недостаточно места для сохранения');return false}}
const extra=read('words',[]),historyMap=read('days',{}),config=read('ai',{mode:0,urls:['','','']})
for(let [id,...w] of extra)topics.find(t=>t.id===id)?.words.push(w)
const dirs=['Научный словарь и академический язык','Разговорный словарь'],tabs=['Практика словаря','Практика грамматики','Весь словарь','Вся грамматика'],types=['Карточки','Предложение','Синонимы','Определение']
let page=0,dir=0,kind=0,rev=0,part='',topic='',filter='',deck=[],pos=0,g=null,seen=false,by=false
const day=(d=new Date())=>new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())).toISOString().slice(0,10)
function count(id){let a=historyMap[id]??=[];if(!a.includes(day())){a.push(day());a.sort();save('days',historyMap)}refresh()}
function meter(id){
 let a=historyMap[id]||[],days=a.map(x=>(Date.parse(day())-Date.parse(x))/86400000).filter(x=>x>=0&&x<14),p=Math.min(100,days.reduce((s,x)=>s+(x<7?20:10),0))
 return '<small>Недавняя практика · '+p+'%</small><progress max=100 value='+p+'></progress><small>'+(!a.length?'Ещё не практиковалось':(days.length?'':'Пора повторить · ')+a.at(-1).split('-').reverse().join('.'))+' · '+days.length+' дн. из 14</small>'
}
const bar=t=>'<div data-id="'+t.id+'">'+meter(t.id)+'</div>'
function refresh(){document.querySelectorAll('[data-id]').forEach(e=>e.innerHTML=meter(e.dataset.id))}
document.addEventListener('visibilitychange',refresh);window.addEventListener('pageshow',refresh)
const hint='<details><summary>Как считается недавняя практика?</summary>Шкала показывает регулярность за 14 дней независимо от ошибок. День за последнюю неделю даёт 20 баллов, за предыдущую — 10. Максимум 100.</details>'
const btn=(s,f,c='')=>'<button class="'+c+'" onclick="'+f+'">'+s+'</button>'
function sel(label,id,list,v,change=''){return '<label>'+label+'<select id="'+id+'" onchange="'+change+'">'+list.map(([x,s])=>'<option value="'+esc(x)+'" '+(String(x)===String(v)?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'}
const indexed=a=>a.map((x,i)=>[i,x]), opts=a=>a.map(t=>[t.id,t.title]), sections=a=>[...new Set(a.map(t=>t.section))].map(x=>[x,x])
const all=()=>topics.filter(t=>dir<0||t.dir===dir), sub=()=>all().filter(t=>!part||t.section===part), chosen=()=>sub().filter(t=>!topic||t.id===topic)
function show(s){main.innerHTML=s;scrollTo(0,0)}
function pop(s){dialog.innerHTML=s+btn('Закрыть','dialog.close()','wide');dialog.showModal()}
function go(i){
 page=i;g=null;part=topic=filter='';dir=-1;by=false
 document.querySelector('nav').innerHTML=tabs.map((x,j)=>btn('<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="'+['M7 4h14v16H7z M3 7v10','M4 16L17 3l4 4L8 20H4z M14 6l4 4','M3 4q5-2 9 1 4-3 9-1v16q-5-2-9 0-4-2-9 0z M12 5v15','M4 3h16v18H4z M8 8h8M8 12h8M8 16h5'][j]+'"/></svg>'+x.replace(' ','<br>'),'go('+j+')',i===j?'on':'')).join('')
 let h='<h1>'+tabs[i]+'</h1>'
 if(!i)return show(h+dirs.map((d,j)=>{let a=topics.filter(t=>t.dir===j);return btn('<svg viewBox="0 0 150 150" fill="none" stroke="currentColor" stroke-width="1.3">'+Array.from({length:7},(_,k)=>'<ellipse cx="75" cy="75" rx="72" ry="'+(j?36:25)+'" transform="rotate('+(k*(j?9:26))+' 75 75)"/>').join('')+'<circle cx="75" cy="75" r="10" fill="'+(j?'#154843':'#b8ffcf')+'"/></svg><b>'+d+'</b><span>'+a.flatMap(t=>t.words).length+' карточек · '+a.length+' тем　→</span>','dir='+j+';prepare()','hero '+(j?'mint':''))}).join('')+'<section><b>Сегодня</b><p>Тем в практике · '+Object.values(historyMap).filter(a=>a.includes(day())).length+'</p>'+hint+'</section>')
 if(i===2)return library()
 show(h+hint+groups.map(name=>'<h2>'+name+'</h2>'+rules.filter(t=>t.group===name).map(t=>'<section><b>'+t.n+'. '+t.title+'</b>'+bar(t)+(i===3?rule(t):'')+btn('Практиковаться →','train('+t.n+')','link')+'</section>').join('')).join(''))
}
const rule=t=>'<p>'+t.body+'</p><aside>'+t.ex+'</aside>'
function filters(){return sel('Раздел','part',[['','Все разделы'],...sections(all())],part,"part=this.value;topic='';redraw()")+sel('Тема','topic',[['','Все темы'],...opts(sub())],topic,'topic=this.value;redraw()')}
function redraw(){page===2?library():prepare()}
function prepare(){show(btn('← Направления','go(0)','link')+'<h2>'+dirs[dir]+'</h2><section><div class=row>'+btn('Вперемешку',"by=false;part=topic='';prepare()",by?'':'on')+btn('По темам','by=true;prepare()',by?'on':'')+'</div><p></p>'+(by?filters():'')+sel('Задание','kind',indexed(types),kind,'kind=+this.value;prepare()')+(kind<2?sel('Показать сначала','rev',indexed(['Английский → русский','Русский → английский']),rev,'rev=+this.value'):'')+btn('Начать · '+chosen().flatMap(t=>t.words).length,'start()','wide primary')+'</section>')}
function start(){
 if(by&&!part&&!topic)return alert('Выбери раздел или тему')
 deck=chosen().flatMap(t=>t.words.map(w=>({t,w})))
 for(let i=deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 pos=0;card()
}
function train(n){g=rules[n-1];pos=0;card()}
function flip(){seen=true;let e=$('flash');e.classList.toggle('flip');e.innerHTML=esc(deck[pos].w[e.classList.contains('flip')?1-rev:rev])+'<small>↻ Перевернуть</small>'}
function next(stop){
 if(!g&&!kind&&seen)count(deck[pos].t.id)
 if(stop)return go(page)
 if(++pos<(g?g.tasks.length:deck.length))return card()
 show('<section><h2>Круг завершён</h2>'+btn('Ещё круг',g?'train('+g.n+')':'start()','wide primary')+btn('К списку','go(page)','wide')+'</section>')
}
function card(){
 seen=false
 let {t,w}=g?{t:g,w:g.tasks[pos]}:deck[pos],writing=g||kind
 show('<div class=row><small>'+(pos+1)+' / '+(g?2:deck.length)+'</small>'+btn('Завершить','next(true)','link')+'</div><h2>'+t.title+'</h2>'+bar(t)+(writing?'<section><small>'+(g?'Целевая структура':types[kind])+'</small><h2>'+esc(w[g||kind>1?0:rev])+'</h2>'+(g?w[1]+btn('Посмотреть правило','pop(rule(g))','wide'):kind===1?(rev?'<details><summary>Вспомнить английский вариант</summary>'+esc(w[0])+'</details>':'')+'Напиши предложение с этим выражением.':esc(w[1])+'<p>'+(kind===2?'Введи синонимы через запятую.':'Объясни значение своими словами.')+'</p>')+(!g&&kind===1?'<details><summary>Свой текст для перевода (необязательно)</summary><textarea id=source placeholder="Исходный текст на русском"></textarea></details>':'')+'<textarea id=answer lang=en placeholder="Ответ на английском"></textarea>'+btn('Проверить ответ','checkAnswer(this)','wide primary')+'<aside id=result></aside></section>':'<button class=flash id=flash onclick="flip()">'+esc(w[rev])+'<small>↻ Нажми для перевода</small></button>')+btn('Далее →','next(false)','wide '+(writing?'':'primary')))
}

function library(){show('<h1>Весь словарь</h1>'+btn('＋ Добавить слова','add()','wide primary')+'<section>'+sel('Направление','direction',[[-1,'Оба направления'],...indexed(dirs)],dir,"dir=+this.value;part=topic='';library()")+filters()+sel('Грамматика','gram',[['','Все темы'],...opts(rules)],filter,'filter=this.value;list()')+'<input type=search id=query placeholder="Поиск по словарю" oninput="list()">'+hint+'</section><div id=items></div>');list()}
function tag(w){return w[3]||(/\b(must|could|should|might|may|can|would)\b/i.test(w[0])?'g11':'')}
function list(){let q=$('query').value.trim().toLowerCase();$('items').innerHTML=chosen().map(t=>{
 let a=t.words.filter(w=>(!filter||filter===tag(w))&&w.slice(0,2).join(' ').toLowerCase().includes(q))
 return a.length?'<section><small>'+esc(t.section)+'</small><h2>'+esc(t.title)+'</h2>'+bar(t)+'<details '+(q||filter||topic?'open':'')+'><summary>Карточки · '+a.length+'</summary>'+a.map(w=>'<article><b>'+esc(w[0])+'</b>'+esc(w[1])+'<small>'+esc(w[2])+' '+(rules.find(r=>r.id===tag(w))?.title||'')+'</small></article>').join('')+'</details></section>':''
}).join('')||'Ничего не найдено'}
function add(){
 if(dir<0)dir=0
 show(btn('← Словарь','library()','link')+'<h2>Добавить слова</h2><section>'+sel('Направление','direction',indexed(dirs),dir,"dir=+this.value;part=topic='';targets()")+'<div id=targets></div>'+sel('Грамматическая тема','gram',[['','Не указана'],...opts(rules)],'')+'</section><section><h2>Вручную</h2><input id=en placeholder="English"><input id=ru placeholder="Перевод">'+btn('Добавить','insert([[$("en").value,$("ru").value]])'.replaceAll('"',"'"),'wide primary')+'</section><section><h2>С фотографии</h2><label>Камера или галерея<input type=file accept="image/*" id=file></label>'+btn('Распознать на устройстве','ocr(false)','wide')+(config.mode?btn('Отправить фото ассистенту','ocr(true)','wide'):'')+'<aside id=status></aside><textarea id=raw oninput="this.parentElement.lastElementChild.replaceChildren()" placeholder="Одна пара на строку&#10;energy — энергия"></textarea><div class=row>'+btn('Копировать','copyRaw()')+btn('Выбрать строки','parseRows()')+'</div><div id=pairs></div></section>')
 targets()
}
function targets(){if(!all().some(t=>t.section===part))part=all()[0].section;if(!sub().some(t=>t.id===topic))topic=sub()[0].id
 $('targets').innerHTML=sel('Раздел','section',sections(all()),part,"part=this.value;targets()")+sel('Тема','target',opts(sub()),topic,'topic=this.value')}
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
 let items=a.map(r=>[topic,...r,'',$('gram').value])
 if(save('words',extra.concat(items))){extra.push(...items);chosen()[0].words.push(...items.map(r=>r.slice(1)));filter='';library()}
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
function setup(){
 pop('<h2>Ассистент</h2><p>При включении ответы и задания отправляются выбранному сервису. Фото — только по отдельной кнопке. Укажи HTTPS-адрес защищённого шлюза без ключей.</p>'+sel('Проверка смысла','mode',indexed(['Только на устройстве','Cloudflare · Llama Vision','Ollama · Qwen3.5']),config.mode)+[1,2].map(i=>'<label>'+(i===1?'Worker':'Компьютер')+'<input id=url'+i+' type=url value="'+esc(config.urls[i])+'" placeholder="https://…"></label>').join('')+btn('Сохранить','configure()','wide primary'))
}
function configure(){
 let mode=+$('mode').value,urls=['',$('url1').value.trim(),$('url2').value.trim()]
 try{for(let s of urls.slice(1).filter(Boolean)){let u=new URL(s);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error()}if(mode&&!urls[mode])throw Error()}catch{return alert('Проверь адрес HTTPS')}
 Object.assign(config,{mode,urls});save('ai',config);dialog.close()
}
async function ask(data){
 let signal=new AbortController(),timer=setTimeout(()=>signal.abort(),45000)
 try{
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
 let {t,w}=g?{t:g,w:g.tasks[pos]}:deck[pos],task=g?'Грамматика':types[kind]
 count(t.id);button.disabled=true;out.textContent='Проверяем…'
 let source=$('source')?.value.trim(),notes=[]
 if(!g&&kind===1)notes.push('Поиск формы · '+((' '+stem(answer)+' ').includes(' '+stem(w[0])+' ')?'найдено возможное совпадение':'совпадение не найдено, сложные формы могут пропускаться'))
 if(!g&&kind===2)notes.push(...answer.toLowerCase().split(/[,;\n]+/).filter(x=>x.trim()).map(x=>x.trim()+' — '+(synonyms[w[0]]?.includes(x.trim())?'есть в списке':'нет в списке, нужна проверка')))
 notes.push(await grammar(answer));out.textContent=notes.join('\n\n')
 if(config.mode){try{notes.push(await ask({task,source,topic:t.title,target:w.slice(0,2),answer}))}catch(e){notes.push(e.message)}}else notes.push('Проверка смысла и уместности недоступна. Для разбора структуры и объяснений подключи ассистента.')
 out.textContent=notes.join('\n\n');button.disabled=false
 save('results',[...read('results',[]),{date:day(),id:t.id,answer,notes}].slice(-50))
}
go(0)
