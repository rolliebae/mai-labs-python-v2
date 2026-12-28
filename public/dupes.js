'use strict';
(() => {
 const input=document.querySelector('#dupe-input'), results=document.querySelector('#dupe-results');
 if(!input||!results) return;
 document.querySelector('#dupe-originals').replaceChildren(...dupeOriginals.map(item=>{
   const option=document.createElement('option');option.value=item.name;return option;
 }));
 const findOriginal=query=>{
   const q=fold(query.trim());
   if(!q)return null;
   return dupeOriginals.find(item=>[item.name,...item.aliases].some(alias=>fold(alias)===q))||null;
 };
 const inquiry=(original,alternative)=>'Здравствуйте! Ищу аналог «'+original+'». '+(alternative?'Интересует «'+alternative+'». Подскажите, пожалуйста, можно ли заказать, какие объёмы и цена?':'Поможете подобрать похожий аромат и уточнить возможность заказа?');
 function render(query){
   const q=query.trim().slice(0,160);
   input.value=q;
   if(!q){results.innerHTML='';return;}
   const item=findOriginal(q);
   if(!item){
     const mood=[['сладк','sweet'],['свеж','fresh'],['древес','wood'],['цветоч','flower'],['фрукт','fruit'],['прян','spice']].find(([key])=>fold(q).includes(key));
     const options=perfumes.filter(p=>mood?p.family.includes(mood[1]):fold(q).length>=3&&fold([p.name,p.brand,...p.notes,p.more].join(' ')).includes(fold(q))).slice(0,3);
     if(options.length){
       results.innerHTML='<h3 class="dupe-result-title">По вашему описанию</h3><div class="dupe-grid">'+options.map(p=>'<article class="dupe-card"><button class="dupe-photo" data-id="'+p.id+'">'+photo(p)+'</button><h3>'+escape(full(p))+'</h3><p>'+escape(p.notes.join(' · '))+'</p><p>'+escape(p.tip)+'</p>'+tg(message(p),'Уточнить в Telegram')+'</article>').join('')+'</div>';
       ledger.attach(results,ledger.create('dupe',options.length===1?options[0].id:'selection'));return;
     }
     results.innerHTML='<div class="dupe-no-result"><h3>Пока нет проверенного аналога</h3><p>Для «'+escape(q)+'» в справочнике ещё нет совпадения. Не будем предлагать случайный аромат.</p>'+tg(inquiry(q),'Уточнить подбор в Telegram')+'</div>';
     if(typeof ledger!=='undefined')ledger.attach(results,ledger.create('dupe','custom'));
     return;
   }
   const cards=item.options.map(opt=>{
     const p=opt.inCatalog?byId(opt.inCatalog):null,name=p?full(p):opt.name;
     const label=opt.kind==='inspired'?'Близкий дюп · заявлено брендом':'Похожее направление';
     const photoMarkup=p?'<button type="button" class="dupe-photo" data-id="'+escape(p.id)+'" aria-label="Открыть '+escape(name)+'">'+photo(p)+'</button>':'';
     return '<article class="dupe-card">'+photoMarkup+'<div class="dupe-type">'+escape(label)+'</div><h3>'+escape(name)+'</h3><p>'+escape(opt.why)+'</p><div class="dupe-availability">'+(p?'В коллекции · наличие уточнить':'Возможность заказа уточнить')+'</div>'+tg(inquiry(item.name,name),'Уточнить в Telegram')+(p?'<button class="dupe-details" type="button" data-id="'+escape(p.id)+'">Подробнее об аромате</button>':'')+'</article>';
   }).join('');
   results.innerHTML='<h3 class="dupe-result-title">Аналоги к «'+escape(item.name)+'»</h3><div class="dupe-grid">'+cards+'</div>';
   if(typeof ledger!=='undefined')ledger.attach(results,ledger.create('dupe',item.options.length>1?'selection':item.options[0].inCatalog||'outside'));
 }
 document.querySelector('#dupe-form').addEventListener('submit',ev=>{ev.preventDefault();render(input.value)});
 document.querySelector('.dupe-examples').addEventListener('click',ev=>{
   const button=ev.target.closest('[data-dupe-example]');if(button)render(button.dataset.dupeExample);
 });
 // Если посетитель ищет оригинал в каталоге, предложим отдельный подбор.
 const catalogFind=document.querySelector('#find'), collection=document.querySelector('#collection-area');
 function offerFinder(){
   const item=findOriginal(catalogFind.value);if(!item)return;
   const box=document.createElement('div');box.className='dupe-cross';
   const label=document.createElement('p');label.textContent='Вы ищете оригинал «'+item.name+'»?';
   const link=document.createElement('a');link.textContent='Посмотреть варианты аналогов';link.href='#dupes';
   link.addEventListener('click',()=>render(catalogFind.value));box.append(label,link);collection.prepend(box);
 }
 catalogFind.addEventListener('input',offerFinder);
})();
