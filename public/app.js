'use strict';
const $=s=>document.querySelector(s);
const dlg=$('#modal'), box=$('#modalBody'), find=$('#find');
const url=(text='')=>'https://t.me/'+shop.telegram+(text?'?text='+encodeURIComponent(text):'');
const ic=s=>`<svg aria-hidden="true"><use href="#${s}"/></svg>`;
const labels={all:'Все',fresh:'Свежие',wood:'Древесные',spice:'Пряные',sweet:'Сладкие',flower:'Цветочные',fruit:'Фруктовые'};
const byId=id=>perfumes.find(p=>p.id===id);
const escape=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fold=s=>s.toLowerCase().replace(/ё/g,'е').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zа-я0-9]/g,'');
const full=p=>p.brand+' '+p.name;
const photo=p=>`<div class="bottle" style="--scale:${p.fill}" data-bottle="${p.id}"><img src="img/${p.photo}" alt="${full(p)}" loading="lazy"></div>`;
const initialView={type:'none'};
let quizPick=null;
let activeView=initialView, category='all', lastFocus, timer;
let favs=new Set();
try{favs=new Set(JSON.parse(localStorage.getItem('arjenoir_likes')||'[]').filter(a=>byId(a)))}catch{}
const saved=()=>perfumes.filter(p=>favs.has(p.id));
const star=p=>`<button data-like="${p.id}" class="square save" aria-label="Сохранить ${p.name}" aria-pressed="${favs.has(p.id)}">${ic('heart')}</button>`;
const message=p=>`Здравствуйте! Интересует ${full(p)}. Подскажите, пожалуйста, какие объёмы есть и сколько они стоят?`;
const tg=(text,label='Узнать цену',extra='')=>`<a class="cta dark ${extra}" href="${url(text)}" target="_blank" rel="noopener noreferrer">${ic('plane')}${label}</a>`;
const toast=msg=>{let e=$('#toast');e.textContent=msg;e.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('visible'),1900)};
function refreshHearts(){
  $('#counter').hidden=favs.size===0;$('#counter').textContent=favs.size;
  $('[data-favs]').setAttribute('aria-label','Избранное, '+favs.size);
  document.querySelectorAll('[data-like]').forEach(n=>{
    const yes=favs.has(n.dataset.like);
    n.setAttribute('aria-pressed',String(yes));
    n.setAttribute('aria-label',(yes?'Убрать из избранного ':'Добавить в избранное ')+byId(n.dataset.like).name);
  });
}
function toggleHeart(id){
 if(favs.has(id))favs.delete(id);else favs.add(id);
 try{localStorage.setItem('arjenoir_likes',JSON.stringify([...favs]))}catch{}
 refreshHearts();
 if(activeView.type==='saved')showSaved();
 else if(!dlg.open)toast(favs.has(id)?'Сохранено в избранное':'Удалено из избранного');
}
function card(p){
 return `<article class="card">
   <div class="frame"><button class="viewpic" aria-label="Посмотреть ${p.name}" data-id="${p.id}">${photo(p)}</button>${star(p)}</div>
   <div class="info"><div class="maker">${p.brand}</div>
   <h3><button data-id="${p.id}">${p.name} ${ic('up')}</button></h3>
   <p>${p.notes.join(' ·\u00a0')}</p>
   <div class="buy"><a href="${url(message(p))}" target="_blank" rel="noopener noreferrer" aria-label="Узнать цену ${p.name} в Telegram">Узнать цену ${ic('plane')}</a></div></div>
 </article>`
}
function catalog(){
 const needle=fold(find.value.trim());
 $('[data-clear]').hidden=!find.value.length;
 document.querySelectorAll('[data-family]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.family===category)));
 const visible=perfumes.filter(p=>(category==='all'||p.family.includes(category))&&
     (!needle||fold([full(p),p.name+' '+p.brand,...p.notes,p.more,p.mood,p.text,p.also].join(' ')).includes(needle)));
 $('#amount').textContent=String(visible.length).padStart(2,'0');
 const hint=needle&&visible.some(p=>fold(p.also).includes(needle))&&!visible.some(p=>fold(full(p)).includes(needle))?
   '<p class="search-hint">Возможно, вам понравится это направление. Сходство ароматов лучше оценить на коже.</p>':'';
 $('#collection-area').innerHTML=visible.length?hint+'<div class="grid">'+visible.map(card).join('')+(visible.length===perfumes.length?'<button class="ask-tile" data-personal>'+ic('spark')+'<span>Ищете другой аромат?</span><small>Спросить в чате '+ic('arrow')+'</small></button>':'')+'</div>':
  `<div class="empty"><h3>Такого сочетания пока нет</h3><p>Попробуйте другую ноту или пришлите название аромата в Telegram.</p>
   <div class="actions"><button data-reset class="cta outline">Показать все</button><button data-personal class="cta dark">Спросить об аромате ${ic('arrow')}</button></div></div>`;
 refreshHearts()
}
$('#filters').innerHTML=Object.entries(labels).map(([v,n])=>`<button data-family="${v}">${n}</button>`).join('');
find.addEventListener('input',catalog);
catalog();
function closeModal(){if(dlg.open)dlg.close()}
dlg.addEventListener('close',()=>{
 if(dlg.open)return;
 document.documentElement.classList.remove('modal-on');
 activeView=initialView;
 if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
});
dlg.addEventListener('click',ev=>{
 if(ev.target===dlg){
   const b=dlg.getBoundingClientRect();
   if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)closeModal()
 }
});
function modal(type,html,args={}){
 const wasOpen=dlg.open;
 if(!wasOpen)lastFocus=document.activeElement;
 activeView={type,...args};
 dlg.dataset.mode=type;
 box.innerHTML=html;
 document.documentElement.classList.add('modal-on');
 if(!wasOpen)dlg.showModal();
 dlg.scrollTop=0;box.scrollTop=0;
 const t=$('#dialogTitle');
 if(t){t.tabIndex=-1;t.focus({preventScroll:true})}
 refreshHearts();
}
function backButton(label){return `<button class="goback" data-back>${ic('arrow')}${label}</button>`}
function product(id){
 const p=byId(id);if(!p)return;
 const from=activeView.type;
 const ticket=from==='result'&&quizPick?quizPick:ledger.create('catalog',id);
 const nav=from==='saved'?backButton('Избранное'):from==='result'?backButton('Подборка'):'';
 const second=p.id==='scorpio'?`<button class="enlarge" data-enlarge aria-label="Показать крупный план флакона" aria-pressed="false">${ic('search')}<span>Детали флакона</span></button>`:'';
 modal('item',`<div class="product"><div class="frame">${photo(p)}${second}</div>
   <div class="spec">${nav}<div class="maker">${p.brand}</div><h2 id="dialogTitle">${p.name}</h2>
   <p class="accent">${p.notes.join(' ·\u00a0')}</p>
   <p>${p.text}</p><p>${p.tip}</p>
   <details><summary>Другие ноты ${ic('plus')}</summary><p>${p.more}.</p></details>
   <div class="actions">${tg(message(p))}${star(p)}</div><p class="fine">Объём, цену и наличие уточним в Telegram.</p></div></div>`,{from,id});
 ledger.attach(box,ticket);
}
const mini=p=>`<div class="mini"><button data-id="${p.id}" aria-label="Открыть ${p.name}">${photo(p)}<span><small class="maker">${p.brand}</small><b>${p.name}</b><span>${p.notes.join(' ·\u00a0')}</span></span></button>${star(p)}</div>`;
function showSaved(){
 const arr=saved(); const draft='Здравствуйте! Мне понравились эти ароматы — '+arr.map(full).join(', ')+'. Подскажите, пожалуйста, какие есть объёмы и цены?';
 modal('saved',`<div class="pad"><div class="kicker"><i></i>Моя коллекция</div><h2 id="dialogTitle">Избранное</h2>${arr.length?
  `<p>Отправьте свой список в Telegram, чтобы узнать цены и сравнить ароматы.</p><div class="shortlist">${arr.map(mini).join('')}</div>${arr.length>1?'<details class="compare"><summary>Сравнить ароматы</summary><div>'+arr.map(p=>'<article><b>'+p.name+'</b><p>'+p.mood+'</p><small>'+p.tip+'</small></article>').join('')+'</div></details>':''}${tg(draft,'Узнать цены в Telegram','stretch')}`:
  `<p>Сохраните понравившиеся ароматы с помощью сердечка. Так будет проще сравнить их и уточнить цены одним сообщением.</p><a href="#collection" class="cta dark" data-close>К коллекции ${ic('arrow')}</a>`}</div>`)
}
function menu(){
 modal('menu',`<div class="pad"><h2 class="brand" id="dialogTitle">ARJENOIR</h2><nav><a href="#collection" data-close>Коллекция${ic('arrow')}</a><a href="#dupes" data-close>Найти дюп${ic('arrow')}</a><button data-quiz>Подобрать аромат${ic('arrow')}</button><button data-favs>Избранное (${favs.size})${ic('heart')}</button><a href="#order" data-close>Как заказать${ic('arrow')}</a><a href="${url()}" target="_blank" rel="noopener noreferrer">Telegram${ic('plane')}</a></nav></div>`)
}
const questions=[
 {title:'Для какого случая?',hint:'Выберите один вариант.',options:{day:'На каждый день',office:'В офис или на учёбу',warm:'На жару',evening:'На вечер',cool:'На холодный сезон',gift:'В подарок'}},
 {title:'Что вам нравится?',hint:'Выберите одно или два направления.',options:{fresh:'Цитрусы и свежесть',sweet:'Ваниль и десерты',spice:'Пряности',wood:'Древесные ноты',flower:'Цветы',fruit:'Фрукты и ягоды',any:'Пока не знаю'}},
 {title:'Что исключить?',hint:'Можно выбрать несколько вариантов.',options:{booze:'Алкогольные ноты',tobacco:'Табак',sweet:'Выраженную сладость',flower:'Цветочные ноты',any:'Нет ограничений'}}
];
let answers=[[],[],[]],step=0,freeText='';
function quiz(n=0){
 step=n;
 const q=questions[step];
 modal('quiz',`<div class="pad">
   <div class="kicker">Подбор аромата <span>${n+1} / 3</span></div>
   <div class="progress"><div style="width:${(n+1)*100/3}%"></div></div>
   <h2 id="dialogTitle">${q.title}</h2><p id="step-hint">${q.hint}</p>
   <div class="choices" role="group" aria-labelledby="dialogTitle">${Object.entries(q.options).map(([v,l])=>`<button data-answer="${v}">${l}<span></span></button>`).join('')}</div>
   <div class="actions">${n?backButton('Назад'):''}<button class="cta dark next" data-next>${n===2?'Моя подборка':'Далее'} ${ic('arrow')}</button></div></div>`);
 paintOptions();
}
function paintOptions(){
 const a=answers[step];
 document.querySelectorAll('[data-answer]').forEach(b=>{
   const selected=a.includes(b.dataset.answer);
   b.setAttribute('aria-pressed',String(selected));
   b.disabled=step===1&&a.length===2&&!selected&&b.dataset.answer!=='any';
   b.querySelector('span').textContent=selected?'✓':'';
 });
 $('[data-next]').disabled=!a.length
}
function choose(v){
 let a=answers[step];
 if(a.includes(v))a=a.filter(x=>x!==v);
 else if(step===0||v==='any'||a.includes('any'))a=[v];
 else if(step===2||a.length<2)a=[...a,v];
 answers[step]=a;paintOptions()
}
function match(input){
 const [event,likes,avoid]=input;
 const viable=perfumes.filter(p=>!p.exclude.some(x=>avoid.includes(x)));
 const ranked=viable.map(p=>{
   const count=likes.filter(x=>p.family.includes(x)).length;
   const situation=p.occasions.includes(event[0]);
   const score=count*4+(situation?3:0);
   return {p,count,situation,score}
 }).filter(r=>(likes.includes('any')||r.count>0)&&(event.includes('gift')||r.situation));
 ranked.sort((a,b)=>b.score-a.score);
 return ranked.slice(0,2).map(r=>r.p)
}
const response=i=>answers[i].map(k=>questions[i].options[k].toLowerCase()).join(', ');
function draftBlock(value,button='Открыть Telegram'){
 return `<label for="draft">Ваше сообщение</label><textarea id="draft" rows="5" maxlength="850">${escape(value)}</textarea>
 <div class="actions draft-actions"><button class="cta outline" data-copy>Скопировать</button>${tg(value,button)}</div>
 <p class="fine">Текст можно изменить. Отправьте его самостоятельно в чате с @arjenoir.</p>`;
}
function attachDraft(ticket){
 const t=$('#draft'),link=$('.draft-actions a');
 function sync(){link.href=url(t.value.trim());freeText=t.value;ledger.stamp(link,ticket);}
 t.addEventListener('input',sync);sync();
}
function result(){
 let suited=match(answers);
 if(!quizPick)quizPick=ledger.create('quiz',suited.length===1?suited[0].id:suited.length?'selection':'custom');
 const f=answers[1].includes('any')?'Направление пока выбираю.':'Люблю '+response(1)+'.';
 const avoid=answers[2].includes('any')?'':' Хочу исключить '+response(2)+'.';
 const list=suited.length?(suited.length>1?' Интересуют ':' Интересует ')+suited.map(full).join(' и ')+'. Подскажите, пожалуйста, объёмы и цены?':' Поможете подобрать варианты и узнать цены?';
 const text=freeText||'Здравствуйте! Ищу аромат '+response(0)+'. '+f+avoid+list;
 modal('result',`<div class="pad">${backButton('Изменить ответы')}<h2 id="dialogTitle">${suited.length?'Ваша подборка':'Подберём вручную'}</h2>
 <p>${suited.length?'Откройте карточку, чтобы узнать больше, или уточните цены в чате.':'В коллекции пока нет точного совпадения. Напишите о своих предпочтениях, чтобы я мог предложить другие ароматы.'}</p>
 ${suited.length?'<div class="shortlist">'+suited.map(mini).join('')+'</div>':''}
 ${draftBlock(text)}<button class="again" data-quiz>Начать заново</button></div>`);
 attachDraft(quizPick)
}
function personal(){
 quizPick=ledger.create('personal','custom',false);
 const v=find.value.trim().slice(0,100);
 modal('personal',`<div class="pad"><div class="kicker"><i></i>Персональный запрос</div><h2 id="dialogTitle">Похожий аромат</h2>
 <p>Укажите любимый парфюм, что в нём нравится и пожелания по бюджету. Фото флакона можно добавить в чате.</p>${draftBlock('Здравствуйте! '+(v?'Ищу что-то в духе «'+v+'».':'Хочу подобрать аромат по любимому флакону.')+' Поможете с выбором?')}</div>`);
 attachDraft(quizPick)
}
async function copyText(){
 const area=$('#draft'),button=$('[data-copy]');
 const ticket=$('.draft-actions a')?.dataset.ticket;
 const val=area.value+(ticket?'\nКод подбора · '+ticket:'');
 try{await navigator.clipboard.writeText(val);button.textContent='Готово'}
 catch{area.focus();area.select();area.setSelectionRange(0,area.value.length);
   try{button.textContent=document.execCommand('copy')?'Готово':'Текст выделен'}catch{button.textContent='Текст выделен'}}
 setTimeout(()=>button.textContent='Скопировать',2000);
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button,a');if(!target)return;
 const d=target.dataset;
 if('close' in d)closeModal();
 else if('menu' in d)menu();
 else if('quiz' in d){quizPick=null;answers=[[],[],[]];freeText='';quiz()}
 else if('personal' in d)personal();
 else if('answer' in d)choose(d.answer);
 else if('next' in d){quizPick=null;freeText='';if(step<2)quiz(step+1);else result()}
 else if('back' in d){
  if(activeView.type==='item'){if(activeView.from==='saved')showSaved();else result()}
  else if(activeView.type==='result')quiz(2);
  else quiz(Math.max(0,step-1))
 }
 else if('copy' in d)copyText();
 else if('like' in d)toggleHeart(d.like);
 else if('favs' in d)showSaved();
 else if('id' in d)product(d.id);
 else if('family' in d){category=d.family;catalog()}
 else if('clear' in d||'reset' in d){if('reset' in d)category='all';find.value='';catalog();if('clear' in d)find.focus()}
 else if('enlarge' in d){
   const detail=target.getAttribute('aria-pressed')!=='true';
   target.setAttribute('aria-pressed',String(detail));
   target.querySelector('span').textContent=detail?'Исходный ракурс':'Детали флакона';
   $('.product .frame').classList.toggle('zoom',detail);
   $('.product img').src=detail?'img/scorpio-detail.webp':'img/scorpio.jpg';
 }
});

