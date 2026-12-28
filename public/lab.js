'use strict'
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)]
const root=$('#root'), path=location.pathname
const html=x=>String(x??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]))
const fmt=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:1})
const pct=(a,b)=>b?fmt(a*100/b)+'%':'—'
const two=n=>String(n).padStart(2,'0')
const sum=(rows,k)=>rows.reduce((a,b)=>a+Number(b[k]),0)
const money=n=>Number(n).toLocaleString('ru-RU')+' ₽'
const date=d=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',timeZone:'Europe/Moscow'}).format(new Date(d))
const prodName=Object.fromEntries([...perfumes.map(p=>[p.id,p.name]),['selection','Подборка'],['outside','Под заказ'],['custom','По запросу']])
const opts=(pairs,selected)=>Object.entries(pairs).map(([k,v])=>`<option value="${html(k)}" ${k===selected?'selected':''}>${html(v)}</option>`).join('')
let timer
function notice(v){clearTimeout(timer);$('#notice').textContent=v;timer=setTimeout(()=>$('#notice').textContent='',3800)}
function saveFile(filename,text,type='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([text],{type}))
 const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function csv(name,rows){
 const str=rows.map(row=>row.map(s=>'"'+String(s).replace(/"/g,'""')+'"').join(';')).join('\r\n')
 saveFile(name,'\uFEFF'+str,'text/csv;charset=utf-8')
}
function table(headers,rows){
 return `<div class="scroll"><table><thead><tr>${headers.map(x=>'<th>'+html(x)+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>'<td>'+html(c??'NULL')+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`
}
async function api(endpoint,body,auth){
 const headers={}
 if(body)headers['Content-Type']='application/json'
 if(auth)headers.Authorization='Bearer '+auth
 const r=await fetch(endpoint,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined})
 const out=await r.json().catch(()=>null)
 if(!r.ok||!out)throw new Error(typeof out?.detail==='string'?out.detail:'Не удалось выполнить запрос. Проверь данные и повтори.')
 return out
}
function feedback(node,ok,msg){node.className='answer '+(ok?'good':'bad');node.textContent=msg}
function nextTo(anchor){$(anchor)?.scrollIntoView({block:'start'})}
function tile(label,val,detail=''){return `<div class="panel card"><span class="muted">${html(label)}</span><strong>${html(val)}</strong><small>${html(detail)}</small></div>`}
function title(name,desc,accessory=''){
 return `<section class="lead"><div><span class="over">ARJENOIR   /   Аналитика продаж</span><h1>${name}</h1><p>${desc}</p></div>${accessory}</section>`
}
let course,ex,sample
const key='arjenoir.study.v2'
let state=Object.create(null)
try{state=Object.assign(Object.create(null),JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
function set(k,v){state[k]=v;try{localStorage.setItem(key,JSON.stringify(state))}catch{notice('Не удалось сохранить в браузере. Скачай прогресс.')}}
const numWeeks=[[0,1,2,3],[4,5,6,7,8,9]]
const sqlWeeks=[[],[],[0,1],[2],[3],[4],[5],[6,7]]
const tests=i=>[...(numWeeks[i]||[]).map(x=>'n'+x),...(sqlWeeks[i]||[]).map(x=>'s'+x)]
const done=i=>state['q'+i]===true&&[0,1,2].every(j=>state['t'+i+'_'+j]===true)&&tests(i).every(x=>state['ok'+x]===true)
function refresh(){
 let count=0,h=0
 course.forEach((lesson,i)=>{
   let y=done(i)
   count+=Number(y);h+=Number(state['h'+i])||0
   let a=$('#rail'+i);if(!a)return
   a.classList.toggle('done',y);a.firstElementChild.textContent=y?'✓':two(i+1)
   $('#mobileweek').options[i].textContent=(y?'✓ ':'')+two(i+1)+' · '+lesson.title
 })
 $('#dial').style.setProperty('--v',count/12*360+'deg')
 $('#completion').textContent=two(count)+' / 12'
 $('#fraction').textContent=Math.round(count/12*100)+'%'
 $('#time').textContent=fmt(h)+' ч практики'
 const current=Number($('#mobileweek').value)
 const yes=done(current)
 $('#statusWeek').textContent=yes?'Неделя пройдена ✓':'Для зачёта отметь 3 шага, пройди тест'+(tests(current).length?' и реши задания.':'.')
}
function dataPanel(){
 return `<details class="panel" id="data"><summary>Таблица подборов · 60 строк</summary><div class="gap">
 <p class="muted">Учебные события за семь дней после каждого подбора. Один код на подбор. Единица означает, что событие было.</p>
 <div class="row"><input aria-label="Найти код" placeholder="Код, например P011" id="findcode" class="fill" maxlength="12">
 <select aria-label="Направление" id="family">${opts({'':'Все направления',...Object.fromEntries([...new Set(sample.map(r=>r[2]))].map(x=>[x,x]))})}</select>
 <select id="mode" aria-label="События">${opts({all:'Все события',click:'Клик без диалога',chat:'Диалог',sale:'Заказ',special:'Уточнить'})}</select></div>
 <b id="found"></b><div id="raw"></div><div class="row"><a href="/practice.xlsx" class="btn" download="ARJENOIR_Практикум.xlsx">Скачать Excel ↓</a><button id="rawCSV">Выгрузить выборку CSV</button></div></div></details>`
}
function bindTable(){
 const labels=['Код','Дата','Направление','Результат','Клик','Диалог','Заказ']
 let shown
 function filter(){
   const fam=$('#family').value,code=$('#findcode').value.toUpperCase().trim(),mode=$('#mode').value
   shown=sample.filter(r=>(!fam||r[2]===fam)&&r[0].includes(code)&&({all:true,click:r[4]&&!r[5],chat:r[5],sale:r[6],special:r[3]==='Уточнить'})[mode])
   $('#raw').innerHTML=table(labels,shown)
   $('#found').textContent='Строк в выборке — '+shown.length
 }
 $('#findcode').oninput=$('#family').onchange=$('#mode').onchange=filter;filter()
 $('#rawCSV').onclick=()=>csv('ARJENOIR_sample.csv',[labels,...shown])
}
function numbers(arr){
 return `<section class="panel stack"><div class="spread"><h3>Задания по таблице</h3><button id="showdata" class="chip">Открыть данные ↑</button></div>
 <small>Введи число или процент со знаком %. Ответ можно уточнить.</small>
 ${arr.map(i=>`<form class="entry sep" data-ex="${i}">
 <label for="n${i}">${i+1}. ${html(ex.xls[i])}</label>
 <input id="n${i}" required maxlength="24" value="${html(state['n'+i])}" placeholder="Ответ" inputmode="decimal">
 <button>Проверить</button><div class="answer good" role="status">${state['okn'+i]?'Верно ✓':''}</div></form>`).join('')}</section>`
}
function editor(arr){
 return `<section class="stack panel"><div><span class="over">Практика / SQLite</span><h3>Редактор SQL</h3></div>
 <p class="muted">ar_picks (id, family, variant, click_tg, msg) — подборы<br>ar_orders (id) — подтверждённые заказы. Только SELECT на учебных данных, до 80 строк за раз.</p>
 ${arr.map(i=>`<form class="stack sep" data-sql="${i}"><label for="s${i}"><b>${html(ex.sql[i][0])}</b><br>${html(course[2].rules[i])}</label>
 <textarea id="s${i}" class="code" spellcheck="false" required maxlength="2200" placeholder="SELECT …">${html(state['s'+i]??'SELECT * FROM ar_picks LIMIT 5;')}</textarea>
 <div class="row"><button class="primary">Выполнить и проверить</button><small>Ctrl + Enter</small></div>
 <div class="answer good" role="status">${state['oks'+i]?'Запрос проверен ✓':''}</div><div class="gap result"></div>
 <details><summary>Разобрать решение</summary><pre>${html(ex.sql[i][1])}</pre></details></form>`).join('')}</section>`
}
function bindChecks(w){
 $$('.entry, [data-sql]').forEach(form=>{
   const sql=form.hasAttribute('data-sql')
   const i=Number(sql?form.dataset.sql:form.dataset.ex),k=(sql?'s':'n')+i
   const input=form.querySelector(sql?'textarea':'input'),out=form.querySelector('.answer'),btn=form.querySelector('button')
   input.oninput=()=>{set(k,input.value);set('ok'+k,false);out.textContent='';if(sql)form.querySelector('.result').replaceChildren();refresh()}
   if(sql)input.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();form.requestSubmit()}}
   form.onsubmit=async ev=>{
     ev.preventDefault();let value=input.value;set(k,value);btn.disabled=true
     try{
       const res=await api(sql?'/api/sql':'/api/number',{i,value})
       if(input.value!==value||!input.isConnected)return
       set('ok'+k,res.ok);feedback(out,res.ok,res.message)
       if(sql)form.querySelector('.result').innerHTML=res.results.map(x=>`<small>Строк в результате — ${x.rows.length}</small>${table(x.columns,x.rows)}`).join('')
       refresh()
     }catch(e){feedback(out,false,e.message)}finally{btn.disabled=false}
   }
 })
 if($('#showdata'))$('#showdata').onclick=()=>{$('#data').open=true;nextTo('#data')}
 $$('.choice').forEach((btn,j)=>btn.onclick=()=>{
   const y=j===course[w].answer
   $$('.choice').forEach(b=>b.classList.remove('good','bad'));btn.classList.add(y?'good':'bad')
   set('q'+w,y);feedback($('#why'),y,(y?'Верно. ':'Подумай ещё. ')+course[w].why);refresh()
 })
 $$('.step input').forEach((el,j)=>el.onchange=()=>{set('t'+w+'_'+j,el.checked);refresh()})
 $('#hours').oninput=e=>{if(e.target.validity.valid){set('h'+w,Number(e.target.value));refresh()}}
 $('#notes').oninput=e=>set('notes'+w,e.target.value)
}
function backup(){
 $('#export').onclick=()=>saveFile('ARJENOIR_progress.json',JSON.stringify({format:key,state},null,2),'application/json')
 $('#recover').onchange=async e=>{
   let f=e.target.files[0];if(!f)return
   try{
     if(f.size>300000)throw Error()
     let x=JSON.parse(await f.text());if(x.format!==key||!x.state||typeof x.state!=='object')throw Error()
     const valid=Object.create(null)
     for(const [k,v] of Object.entries(x.state)){
       if(/^(ok[sn]\d|q\d\d?|t\d\d?_[012])$/.test(k)&&typeof v==='boolean')valid[k]=v
       if(/^(notes\d\d?|[ns]\d)$/.test(k)&&typeof v==='string'&&v.length<=5000)valid[k]=v
       if(/^(h\d\d?|week)$/.test(k)&&Number.isFinite(v)&&v>=0&&v<=168)valid[k]=v
     }
     if(!confirm('Заменить текущий прогресс сохранённой копией?'))return
     localStorage.setItem(key,JSON.stringify(valid));location.reload()
   }catch{notice('Не удалось открыть файл прогресса. Проверь формат JSON.')}
 }
 $('#report').onclick=()=>{
   let s=['ARJENOIR · Аналитика продаж','Учебная работа на 60 вымышленных подборах.']
   course.forEach((l,i)=>{
      s.push('\n'+(i+1)+'. '+l.title+' · '+(done(i)?'пройдено':'в работе'),state['notes'+i]||'')
      for(const k of tests(i))if(state[k])s.push((k[0]==='s'?ex.sql[+k[1]][0]:ex.xls[+k[1]])+'\n'+state[k]+' '+(state['ok'+k]?'✓':'(черновик)'))
   })
   saveFile('ARJENOIR_notes.txt',s.join('\n'))
 }
}
function study(){
 let n=location.hash==='#data'?0:(/^#w(\d+)$/.test(location.hash)?Number(location.hash.slice(2))-1:(state.week||0))
 if(!Number.isInteger(n)||n<0||n>11)n=0
 const lesson=course[n],month=Math.floor(n/4)
 set('week',n)
 const start=Date.UTC(2027,0,4+n*7)
 const end=start+6*86400000
 const extra=n===8?'<a class="btn" href="/portfolio">Сравнить показатели в отчёте ↗</a>':n===9?'<a class="btn" href="/portfolio">Посмотреть пример кейса ↗</a>':n===10?'<a class="btn" href="https://mai.ru/career/" target="_blank" rel="noopener noreferrer">Центр карьеры МАИ ↗</a>':''
 const weeks=course.map((l,i)=>(i%4?'':`<div class="block">${['Январь · Основа','Февраль · Запросы','Март · Портфолио'][i/4]}</div>`)+`<a href="#w${i+1}" id="rail${i}" class="lesson ${i===n?'current':''}"><b>${two(i+1)}</b>${html(l.title)}</a>`).join('')
 root.innerHTML=title('От Excel <em>до SQL</em>','12 недель · 4 января — 28 марта 2027 · 3–5 часов в неделю',
 `<div class="chapter"><div class="dial" id="dial"><b id="fraction"></b></div><div><b id="completion"></b> недель<br><small id="time"></small></div></div>`)+
 `<div class="study"><aside class="stack rail"><div class="panel side">${weeks}</div>
 <div class="panel gap"><h3>Материалы</h3><a class="link" href="/practice.xlsx" download="ARJENOIR_Практикум.xlsx">Практикум Excel ↓</a>
 <a class="link" href="/bot">Тренер по заданиям ↗</a>
 <a class="link" href="https://stepik.org/course/63054/promo" rel="noopener noreferrer" target="_blank">Тренажёр Stepik ↗</a></div></aside>
 <div><select id="mobileweek" aria-label="Перейти к неделе">${opts(Object.fromEntries(course.map((l,i)=>[i,l.title])),String(n))}</select>
 <div class="stack">
 <article class="panel stack"><div class="spread"><b class="over" style="margin:0">Неделя ${two(n+1)} / 12</b><span class="pill">${date(start)} — ${date(end)}</span></div>
 <h2>${html(lesson.title)}</h2><p>${html(lesson.lesson)}</p>
 ${n>=2&&n<8?`<pre>${html(lesson.example)}</pre>`:`<p class="extra">${html(lesson.example)}</p>`}
 <div><h3>Практика на неделю</h3>
 ${lesson.tasks.map((t,j)=>`<label class="step"><input type="checkbox" ${state['t'+n+'_'+j]?'checked':''}><span>${html(t)} <small>· ${[45,45,90][j]} мин</small></span></label>`).join('')}</div>
 <div class="row"><a class="btn primary" href="#data" id="openData">Открыть таблицу ↓</a>${extra||'<a class="btn" href="/practice.xlsx" download="ARJENOIR_Практикум.xlsx">Практикум Excel ↓</a>'}</div></article>
 ${dataPanel()}${n<2?numbers(numWeeks[n]):n<8?editor(sqlWeeks[n]):''}
 <section class="panel stack"><span class="over">Самопроверка</span><h3>${html(lesson.ask)}</h3>
 <div class="gap">${lesson.choices.map((c,i)=>`<button class="choice ${state['q'+n]&&i===lesson.answer?'good':''}"><b>${'АБВ'[i]}</b>${html(c)}</button>`).join('')}</div>
 <p class="answer good" role="status" id="why">${state['q'+n]?html(lesson.why):''}</p></section>
 <section class="panel stack"><div class="spread"><h3>Мой конспект</h3>
 <label>Часов за неделю <input type="number" class="hours" step="any" min="0" max="168" id="hours" value="${html(state['h'+n]??0)}"></label></div>
 <textarea id="notes" maxlength="5000" aria-label="Заметки" placeholder="Мой вывод, как я его проверил и что осталось непонятным…">${html(state['notes'+n])}</textarea>
 <small id="statusWeek"></small><div class="spread">${n?`<a class="btn" href="#w${n}">← Назад</a>`:'<span></span>'}
 <a href="${n===11?'/portfolio':'#w'+(n+2)}" class="btn primary">${n===11?'К проекту':'Следующая неделя'} →</a></div>
 </section>
 <div class="panel gap"><b>Прогресс хранится в этом браузере</b><small>Для перехода на другое устройство скачай файл прогресса и открой его там. Конспект включает твои заметки и запросы.</small>
 <div class="row"><button id="export">Скачать прогресс</button><label class="btn" for="recover" tabindex="0">Загрузить прогресс</label><input type="file" id="recover" accept=".json" hidden><button id="report">Скачать конспект</button></div></div>
 </div></div></div>`
 $('#mobileweek').onchange=e=>location.hash='w'+(+e.target.value+1)
 $('#openData').onclick=e=>{e.preventDefault();$('#data').open=true;nextTo('#data')}
 bindTable();bindChecks(n);backup();refresh()
 if(location.hash==='#data'){$('#data').open=true;nextTo('#data')}else scrollTo(0,0)
}


function portfolio(){
 root.innerHTML=`<section class="hero"><div><span class="over">Проект 01  /  Excel · SQL · Python</span>
 <h1>От выбора аромата<br>до заказа</h1>
 <p>Как часто покупатели после подбора пишут продавцу и какие направления чаще приводят к заказу? Учебный разбор на 60 вымышленных подборах ARJENOIR.</p>
 </div><img src="/img/atelier.webp" alt="Парфюм Scorpio"></section>
 <div class="stack">
 <section class="spread"><div class="row" id="variants">${['Все','Витрина','Уточнить'].map((s,i)=>`<button class="chip ${i===0?'selected':''}" aria-pressed="${i===0}">${s}</button>`).join('')}</div>
 <span class="muted">Декабрь 2026 · 7 дней на каждый подбор</span></section>
 <div id="stats" class="cards"></div>
 <div class="pair"><section class="panel stack"><h2>Спрос и заказы</h2>
 <div class="row" id="metrics"><button class="chip selected" aria-pressed="true">Доля заказов</button><button class="chip" aria-pressed="false">Подборы</button><button class="chip" aria-pressed="false">Заказы</button></div>
 <div class="chart" id="plot"></div><small id="scale"></small>
 <label class="step"><input type="checkbox" id="simulate"><span>Что если у цветочных был ещё один заказ?<br><small>Сценарий меняет только этот график. Исходные данные остаются прежними.</small></span></label>
 <p class="extra" id="summary" aria-live="polite"></p></section>
 <aside class="panel stack"><span class="over">Как читать отчёт</span><h3>Подбор ≠ покупатель</h3>
 <p>Один человек может сделать несколько подборов. Клик по кнопке Telegram ещё не подтверждает отправку сообщения. Диалог отмечаем, когда продавец получает код.</p>
 <div id="funnel" class="gap"></div>
 <h3>Решение для витрины</h3>
 <p>В полной выборке чаще выбирали сладкие ароматы. У свежих выше доля заказов, но в этой группе всего три заказа. Сначала стоит сравнить карточки при одинаковом числе показов и собрать больше наблюдений.</p>
 <a class="btn" href="/">Посмотреть витрину ↗</a></aside></div>
 <div class="panel stack"><div class="spread"><h2>Проверка расчёта</h2><span class="pill">Учебные данные</span></div>
 <p>Сначала проверил уникальность кодов и связь заказа с диалогом. Затем соединил подборы и заказы по id. LEFT JOIN сохраняет подборы без покупок. Запрос ниже считает доли для всех групп без фильтров и сценариев.</p>
 <pre>${html(ex.sql[4][1])}</pre>
 <div class="row"><a class="btn primary" href="/learn#w6">Проверить запрос →</a><a class="btn" href="/practice.xlsx" download="ARJENOIR_Практикум.xlsx">Исходный Excel ↓</a><button id="print">Печать / PDF</button></div>
 </div>
 <section class="panel stack"><h3>Как устроен проект</h3><p>Витрина и курс используют API на FastAPI. Реальные обращения и оплаты доступны владельцу через отдельный кабинет. Тренажёр создаёт временную SQLite с вымышленными данными для каждой попытки. На сайте и в Telegram ответы проверяет одна программа.</p><div class="row"><a class="link" href="/learn">Пройти курс</a><a class="link" href="/bot">Проверить задание в чате</a></div></section></div>`
 let variant='Все', mode=0
 function draw(){
  let rows=sample.filter(r=>variant==='Все'||r[3]===variant)
  const n=rows.length,c=sum(rows,4),m=sum(rows,5),o=sum(rows,6)
  $('#stats').innerHTML=tile('Подборы',n,'исходная группа')+tile('Клики',c,pct(c,n)+' от подборов')+tile('Диалоги',m,pct(m,c)+' от кликов')+tile('Заказы',o,pct(o,n)+' от подборов')
  $('#funnel').innerHTML=`<b>${o} из ${n} подборов → ${pct(o,n)}</b><b>${o} из ${m} диалогов → ${pct(o,m)}</b><small>Одни и те же заказы. Меняется знаменатель.</small>`
  let scenario=$('#simulate').checked
  const points=[...new Set(rows.map(r=>r[2]))].map(k=>{
   const list=rows.filter(r=>r[2]===k),amt=list.length,sales=sum(list,6)+(k==='Цветочные'&&scenario?1:0)
   const v=[sales/amt,amt,sales][mode]
   return {k,v,sales,amt}
  }).sort((a,b)=>b.v-a.v)
  const scale=mode===0?1:Math.max(...points.map(p=>p.v),1)
  $('#plot').innerHTML=points.map(({k,v,sales,amt})=>`<div class="metric"><div class="spread"><b>${k}</b><span>${mode===0?sales+' из '+amt+' · '+pct(sales,amt):v}</span></div><div class="track"><div style="width:${100*v/scale}%"></div></div></div>`).join('')
  $('#scale').textContent='Шкала от 0 до '+(mode===0?'100%':scale)+' · '+(scenario?'условный сценарий':'учебная выборка')
  const top=points.filter(p=>p.v===points[0].v).map(p=>p.k.toLowerCase())
  $('#summary').textContent=['По доле заказов','По числу подборов','По числу заказов'][mode]+(top.length===1?' лидирует группа «':' лидируют группы «')+top.join('», «')+'». '+(scenario?'Один дополнительный заказ может изменить вывод.':'Попробуй изменить показатель и сравни результат.')
 }
 for(const group of ['metrics','variants']){
   const buttons=$$('#'+group+' button')
   buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(t=>{t.classList.toggle('selected',t===b);t.setAttribute('aria-pressed',t===b)})
    if(group==='metrics')mode=i;else variant=b.textContent
    draw()
   })
 }
 $('#simulate').onchange=draw;$('#print').onclick=()=>window.print();draw()
}
async function coach(){
 root.innerHTML=title('Тренер <em>по аналитике</em>','Задай номер упражнения. Проверь ответ или отправь свой запрос SQL.')+
 `<div class="pair"><div class="stack panel"><div class="spread"><h3>Диалог с тренером</h3><span class="pill">В браузере</span></div>
 <div id="chat" class="chat" aria-live="polite"></div><div id="samples" class="row">${['/week 1','/task 1','/hint 1','/sql 1','/help'].map(t=>`<button class="chip">${t}</button>`).join('')}</div>
 <form class="row" id="talk"><input class="fill" required maxlength="2450" id="text" aria-label="Сообщение" autocomplete="off" placeholder="/check 1 и твой ответ"><button class="primary">Отправить ↑</button></form>
 <small>Вводи только учебные ответы. Чат на странице очищается при её перезагрузке.</small></div>
 <aside class="stack panel"><h3>Как решать</h3><p>Напиши /task 2, посчитай клики в таблице. Затем отправь /check 2 и число через пробел. Подсказку даст /hint 2.</p>
 <p>Для SQL получи условие через /sql 1. Затем отправь /sql 1 и свой SELECT в одном сообщении.</p>
 <a class="btn" href="/learn#data">К таблице подборов →</a><div id="telegram" class="gap sep"></div></aside></div>`
 const chat=$('#chat'),input=$('#text')
 function bubble(msg,mine=false){
   const p=document.createElement('div');p.className='bubble'+(mine?' mine':'');p.textContent=msg
   chat.append(p);chat.scrollTop=chat.scrollHeight
 }
 async function send(text){
   if(!text.trim())return
   if(text!=='/start')bubble(text,true)
   input.value='';input.disabled=true
   try{
     const v=await api('/api/coach',{text});bubble(v.text)
     const match=text.match(/^\/(task|sql) (\d+)\s*$/)
     if(match)input.value=(match[1]==='task'?'/check ':'/sql ')+match[2]+' '
   }catch(e){bubble(e.message)}finally{input.disabled=false}
 }
 $('#talk').onsubmit=e=>{e.preventDefault();send(input.value)}
 $$('#samples button').forEach(b=>b.onclick=()=>{if(!input.disabled)send(b.textContent)})
 send('/start')
 const s=await api('/api/status').catch(()=>({}))
 $('#telegram').innerHTML=s.bot?`<a class="btn primary" href="https://t.me/${html(s.bot)}?start=course" target="_blank" rel="noopener noreferrer">Открыть @${html(s.bot)} ↗</a>`:'<b>Telegram ещё не подключён</b><small>Все задания уже доступны в этом чате. Для отметки прогресса пройди проверку в разделе «Курс».</small>'
}


const stages={new:'Новый',chat:'Диалог',confirmed:'Подтверждён',paid:'Оплачен',cancelled:'Отменён'}
const channels={quiz:'Подбор',catalog:'Карточка',dupe:'Аналог',list:'Избранное',personal:'Персональный',manual:'Вручную'}
function newcode(){
 return Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()
}
function owner(){
 let secret='',data=[],visible=[],limited=false,group='',windowDays='all',q=''
 const note='Сводка по реальным обращениям. В учебной части эти данные не используются.'
 function login(){
   root.innerHTML=`<div class="center"><div class="panel stack narrow">
   <div><span class="over">ARJENOIR  /  Только для владельца</span><h1>Продажи</h1></div>
   <p>${note}</p><form id="login" class="stack">
   <label class="gap">Ключ доступа<input required type="password" autocomplete="current-password" id="password" placeholder="ADMIN_KEY"></label>
   <button class="primary">Открыть кабинет</button><div role="status" id="authmsg" class="answer"></div></form>
   <small>Возьми значение ADMIN_KEY в настройках сервиса Render, раздел Environment. Ключ действует до его замены. При обновлении страницы вход нужно повторить.</small>
   <a href="/portfolio" class="link">Посмотреть открытый учебный отчёт ↗</a>
   </div></div>`
   $('#login').onsubmit=async e=>{
    e.preventDefault();secret=$('#password').value.trim();$('#password').value=''
    $('#login button').disabled=true
    try{await loadOrders()}catch(e){secret='';feedback($('#authmsg'),false,e.message);$('#login button').disabled=false}
   }
 }
 async function loadOrders(){
   const s=await api('/api/orders',{},secret)
   if(!secret)return
   data=s.rows;limited=s.limited
   root.innerHTML=title('Продажи <em>ARJENOIR</em>',note,'<div class="row"><button id="reload">Обновить</button><button id="out">Выйти</button></div>')+
   `<div class="stack"><div class="spread"><div class="row">
   <select id="period" aria-label="Период">${opts({all:'Всё время',7:'7 дней',30:'30 дней',90:'90 дней'},windowDays)}</select>
   <select id="group" aria-label="Стадия">${opts({'':'Все статусы',...stages},group)}</select>
   <input id="lookup" class="fill" value="${html(q)}" placeholder="Код или аромат" aria-label="Код или аромат"></div>
   <div class="row"><button id="download">CSV ↓</button><button class="primary" id="newdeal">+ Заявка</button></div></div>
   ${limited?'<p class="extra">Показаны 10 000 последних записей.</p>':''}
   <div class="cards" id="cards"></div><section id="edit" hidden class="stack panel"></section>
   <div class="panel stack"><div class="spread"><h3>Журнал заявок</h3><small id="size"></small></div>
   <div id="journal"></div><small>Дата по Москве. Период учитывает момент создания подбора. Оплаченный заказ входит в число подтверждённых.</small></div>
   <div class="pair"><div class="panel stack"><h3>По источникам</h3><div id="source"></div></div>
   <div class="panel stack"><h3>По ароматам</h3><div id="products"></div></div></div>
   <details class="panel"><summary>Как читать и обновлять данные</summary>
   <p>Новый подбор появляется при завершении анкеты, поиске аналога или открытии карточки. Прямое обращение создаёт запись при переходе. Повторный клик с тем же кодом учитывается один раз.</p>
   <p>Найди код из сообщения покупателя и отметь «Диалог». Подтверди согласованный заказ, после оплаты укажи сумму в целых рублях. Для обращения без кода создай заявку вручную. Имена клиентов и переписку в кабинет не вводи.</p>
   <p>Выручка — сумма по текущим оплаченным заказам. Конверсия — подтверждённые и оплаченные заказы от всех записей в выборке. При переводе в другой статус сумма сбрасывается. Выгрузка учитывает фильтры.</p>
   <p>Статус тренера Telegram — ${{missing:'токен не задан',pending:'проверь подключение',active:'подключён'}[s.tg]}.</p></details></div>`
   $('#out').onclick=()=>{secret='';data=[];visible=[];q='';login()}
   $('#reload').onclick=()=>loadOrders().catch(e=>notice(e.message))
   $('#newdeal').onclick=()=>edit()
   $('#download').onclick=()=>csv('ARJENOIR_sales.csv',[['Код','Создано (UTC)','Источник','Аромат','Клик','Статус','Оплата, ₽','Изменено (UTC)'],...visible.map(r=>[r.code,r.opened,channels[r.channel],prodName[r.product],Number(r.clicked),stages[r.stage],r.total,r.touched])])
   $('#lookup').oninput=e=>{q=e.target.value;draw()}
   $('#period').onchange=e=>{windowDays=e.target.value;draw()}
   $('#group').onchange=e=>{group=e.target.value;draw()}
   draw()
 }
 function edit(item){
   const o=item||{code:newcode(),product:'custom',stage:'chat',total:0}
   const section=$('#edit');section.hidden=false
   section.innerHTML=`<div class="spread"><h3>${item?'Заявка':'Новая заявка'} · ${html(o.code)}</h3><button id="hide">Закрыть</button></div>
   <form class="row"><label class="gap fill">Аромат<select id="perfume">${opts(prodName,o.product)}</select></label>
   <label class="gap fill">Этап<select id="stage">${opts(stages,o.stage)}</select></label>
   <label class="gap fill">Оплачено, ₽<input id="total" type="number" required min="1" max="10000000" step="1" value="${o.total||''}" placeholder="Сумма"></label>
   <button class="primary" style="align-self:end">Сохранить</button></form><div class="answer" role="status"></div>`
   const total=$('#total'),stage=$('#stage')
   $('#hide').onclick=()=>section.hidden=true
   stage.onchange=()=>total.disabled=stage.value!=='paid'
   stage.onchange()
   section.querySelector('form').onsubmit=async e=>{
    e.preventDefault()
    if(o.stage==='paid'&&stage.value!=='paid'&&!confirm('Сумма оплаты будет сброшена. Изменить этап?'))return
    const btn=section.querySelector('form button');btn.disabled=true
    try{
     await api('/api/order',{code:o.code,stage:stage.value,product:$('#perfume').value,total:total.disabled?0:Number(total.value),manual:!item},secret)
     notice('Изменения сохранены');if(!item){group='';q=''}
     await loadOrders()
    }catch(e){feedback(section.querySelector('.answer'),false,e.message);btn.disabled=false}
   }
   section.scrollIntoView({block:'center'})
 }
 function draw(){
   visible=data.filter(r=>(!group||r.stage===group)&&(windowDays==='all'||Date.now()-Date.parse(r.opened)<+windowDays*86400000)&&
     (!q||[r.code,prodName[r.product]].join(' ').toLowerCase().includes(q.trim().toLowerCase())))
   const isSale=r=>['paid','confirmed'].includes(r.stage)
   const leads=visible.length,confirmed=visible.filter(isSale).length,paid=visible.filter(r=>r.stage==='paid')
   const revenue=sum(paid,'total')
   $('#cards').innerHTML=tile('Заявки и подборы',leads,'кликов — '+visible.filter(r=>r.clicked).length)+tile('Заказы',confirmed,'конверсия '+pct(confirmed,leads))+tile('Оплачены',paid.length,'средний чек '+(paid.length?money(Math.round(revenue/paid.length)):'—'))+tile('Выручка, ₽',fmt(revenue),'по дате обращения')
   $('#size').textContent='Записей — '+leads
   $('#journal').innerHTML=leads?`<div class="scroll"><table><thead><tr><th>Код</th><th>Создано</th><th>Источник</th><th>Аромат</th><th>Клик</th><th>Статус</th><th>Оплата</th></tr></thead><tbody>${visible.map((r,i)=>`<tr><td><button data-edit="${i}">${html(r.code)} ↗</button></td><td>${date(r.opened)}</td><td>${channels[r.channel]}</td><td>${html(prodName[r.product])}</td><td>${r.clicked?'Да':'—'}</td><td>${stages[r.stage]}</td><td>${r.total?money(r.total):'—'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="extra">Записей пока нет. Проверь фильтры или добавь обращение кнопкой «+ Заявка».</p>'
   $$('[data-edit]').forEach(btn=>btn.onclick=()=>edit(visible[+btn.dataset.edit]))
   for(const [id,k,lookup] of [['source','channel',channels],['products','product',prodName]]){
     const grouped=Object.keys(lookup).map(t=>{
       const pool=visible.filter(r=>r[k]===t)
       return [lookup[t],pool.length,pool.filter(isSale).length,sum(pool,'total')]
     }).filter(a=>a[1]).sort((a,b)=>b[3]-a[3]||b[1]-a[1])
     $('#'+id).innerHTML=table(['Группа','Всего','Заказы','₽'],grouped)
   }
 }
 login()
}

async function start(){
 const current=$('nav a[href="'+path+'"]')
 if(current){current.setAttribute('aria-current','page');document.title=current.textContent+' · ARJENOIR Lab'}
 if(path==='/owner')return owner()
 if(path==='/bot')return coach()
 ;[course,ex,sample]=await Promise.all(['/course.json','/exercises.json','/sample.json'].map(n=>api(n)))
 if(path==='/portfolio')return portfolio()
 study();addEventListener('hashchange',study)
}
start().catch(e=>{root.innerHTML='<p class="extra">Не удалось открыть раздел. <a class="link" href="'+path+'">Повторить</a></p>';console.error(e)})
