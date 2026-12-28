'use strict';
// Only an opaque code, a source, a catalog key and a click flag leave this page.
const ledger=(()=>{
 const picks=new Map()
 let recent=new Map()
 function send(p,clicked){
   if(!p)return
   fetch('/api/pick',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...p,clicked}),keepalive:true})
    .then(r=>{if(!r.ok)throw Error()})
    .catch(()=>{if(clicked)toast('Сохрани код обращения в сообщении')})
 }
 function create(channel,product='custom',track=true){
   const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()
   const p={code,channel,product}
   picks.set(code,p)
   if(track)send(p,false)
   return p
 }
 function stamp(el,p){
   if(!el||!p)return
   el.dataset.ticket=p.code
   const a=new URL(el.href)
   const t=(a.searchParams.get('text')||'Здравствуйте! Хочу уточнить наличие аромата.').replace(/\nКод подбора · [A-F0-9]{12}$/,'')
   a.searchParams.set('text',t+'\nКод подбора · '+p.code)
   el.href=a.href
 }
 function attach(node,p){
   if(!p)return
   node.querySelectorAll('a[href^="https://t.me/arjenoir"]').forEach(a=>stamp(a,p))
 }
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href^="https://t.me/arjenoir"]')
   if(!a)return
   let p=picks.get(a.dataset.ticket)
   if(!p){
     const id=a.closest('.card')?.querySelector('[data-id]')?.dataset.id
     const saved=a.closest('[data-mode="saved"]')
     const k=id||(saved?'selection':'custom')
     p=recent.get(k)||create(id?'catalog':saved?'list':'personal',k,false)
     recent.set(k,p)
   }
   stamp(a,p)
   if(a.dataset.sent!=='yes'){
     send(p,true)
     a.dataset.sent='yes'
   }
 },true)
 return {create,stamp,attach}
})()

