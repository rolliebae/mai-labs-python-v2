const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'public',f),'utf8');
class El {
 constructor(tag='div'){this.tag=tag;this.listeners={};this.children=[];this.value='';this.innerHTML='';this.textContent='';this.dataset={};}
 addEventListener(name,fn){this.listeners[name]=fn;}
 replaceChildren(...children){this.children=children;}
 append(...nodes){this.children.push(...nodes)}
 prepend(node){this.children.unshift(node)}
}
const els=Object.fromEntries(['#dupe-input','#dupe-results','#dupe-originals','#dupe-form','.dupe-examples','#find','#collection-area'].map(x=>[x,new El()]));
const doc={querySelector:s=>els[s],createElement:tag=>new El(tag)};
const ctx=vm.createContext({document:doc,console});
vm.runInContext(read('collection.js')+ '\n' + read('dupes-data.js'),ctx);
// Reuse the production helpers rather than approximate implementations.
const app=read('app.js');
const helpers=app.split('\n').filter(line=>/^const (url|ic|byId|escape|fold|full|photo|tg)=/.test(line)).join('\n');
vm.runInContext(helpers+'\n'+read('dupes.js'),ctx);
function search(q){els['#dupe-input'].value=q;let canceled=false;els['#dupe-form'].listeners.submit({preventDefault:()=>canceled=true});assert.equal(canceled,true);return els['#dupe-results'].innerHTML}
function resultCount(html){return (html.match(/<article class="dupe-card">/g)||[]).length}
const html=search('Armani Power of You');
assert.equal(resultCount(html),3);
assert.match(html,/DUA She Is Power/);
assert.match(html,/Lattafa Ana Abiyedh Passion/);
assert.equal((html.match(/Возможность заказа уточнить/g)||[]).length,3);
assert.match(html,/Похожее направление/);
assert.match(html,/Близкий дюп/);
const links=[...html.matchAll(/href="([^"]+)"/g)].filter(x=>x[1].startsWith('https:')).map(x=>new URL(x[1]));
assert.equal(links.length,3);
assert.equal(links[0].host,'t.me');assert.equal(links[0].pathname,'/arjenoir');
assert.match(links[0].searchParams.get('text'),/Armani Power of You.*DUA She Is Power/);
assert.equal(resultCount(search('power of you')),3);
assert.equal(resultCount(search('Пауэр оф Ю')),3);
assert.equal(resultCount(search('   ARMANI POWER OF YOU  ')),3);
assert.equal(resultCount(search('Armani')),0);
const unknown=search('notfound <img src=x onerror=alert(1)>');
assert.match(unknown,/Пока нет проверенного аналога/);
assert.doesNotMatch(unknown,/<img/);
assert.equal(resultCount(search('Tom Ford Lost Cherry')),2);
assert.match(els['#dupe-results'].innerHTML,/data-id="cherry"/);
assert.match(els['#dupe-results'].innerHTML,/В коллекции/);
assert.equal(resultCount(search('MFK Baccarat Rouge 540')),1);
assert.equal(search(''), '');
assert.equal(els['#dupe-originals'].children.length,11);
els['#find'].value='Armani Power of You';els['#find'].listeners.input();
assert.match(els['#collection-area'].children[0].children[1].textContent,/Посмотреть варианты/);
els['#collection-area'].children[0].children[1].listeners.click();
assert.equal(resultCount(els['#dupe-results'].innerHTML),3);
console.log('PASS: 11 originals, full/short/Russian query, case, unknown input, safe escaping, catalog detail handoff, data list and Telegram draft URLs.');
