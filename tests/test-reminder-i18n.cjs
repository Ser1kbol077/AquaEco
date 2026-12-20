const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const src=fs.readFileSync(__dirname+'/../reminder.js','utf8');
function run(){
 const languageSource = fs.readFileSync(__dirname+'/../i18n.js','utf8');
 const I18n=vm.runInNewContext(languageSource+'\nI18n',{document:{documentElement:{},querySelectorAll(){return []},querySelector(){return {}}}});
 let now=+new Date(2026,10,17,12,15);
 class MockDate extends Date{
   constructor(...a){super(...(a.length?a:[now]));}
   static now(){return now;}
 }
 const nodes=[];
 class El {
   constructor(){this.events={};this.attrs={};this.children=[];this.dataset={};this.classList={add(){},toggle(){}}}
   setAttribute(k,v){this.attrs[k]=v;}
   addEventListener(type,listener){(this.events[type]??=[]).push(listener);}
   emit(type){for(const fn of this.events[type]||[])fn({preventDefault(){}})}
   focus(){} scrollIntoView(){}
   showModal(){this.open=true} close(){this.open=false;this.emit('close')}
   set innerHTML(html){
     for (const match of html.matchAll(/<[a-zA-Z]+([^>]*)>/g)){
       const n=new El(),attrs=match[1];
       for(const [,k,v] of attrs.matchAll(/([\w-]+)="([^"]*)"/g))n.attrs[k]=v;
       n.dataset.remText=n.attrs['data-rem-text'];n.dataset.remLabel=n.attrs['data-rem-label'];
       n.hidden=/\bhidden\b/.test(attrs);n.value=n.attrs.value;
       this.children.push(n);
     }
   }
   querySelectorAll(s){return this.children.filter(n=>{
     if(s[0]==='#')return n.attrs.id===s.slice(1);
     if(s[0]==='.')return (n.attrs.class||'').split(' ').includes(s.slice(1));
     if(s==='.rem-dismiss') return false;
     if(s[0]==='[')return s.slice(1,-1) in n.attrs;
     if(s.endsWith(':checked'))return n.checked&&n.attrs.name==='rem-period';
     if(s.startsWith('input[value'))return n.value===s.split('"')[1];
   })}
   querySelector(s){const out=this.querySelectorAll(s)[0];assert.ok(out,s);return out;}
 }
 const key='aidyn:reminder:v1';
 let raw=JSON.stringify({enabled:true,start:'08:00',end:'19:00',interval:90,due:now});
 const original=raw;
 const localStorage={getItem(k){assert.equal(k,key);return raw},setItem(k,v){assert.equal(k,key);raw=v}};
 const document={body:{append(...els){nodes.push(...els)}},createElement(){return new El()},addEventListener(){},querySelector(){return nodes.find(n=>n.open)}};
 const timers=new Set();
 const window={clearTimeout(timer){timers.delete(timer)},setTimeout(fn){timers.add(fn);return fn},addEventListener(){}};
 const api=vm.runInNewContext(src+'\nAquaReminder',{Date:MockDate,document,localStorage,window,I18n});
 let met=false,sum=0;
 const bell=new El(),hooks={goalReached:()=>met,getAmount:()=>250,add:n=>sum+=n,openToday(){}};
 api.init(bell,hooks);
 const [panel,prompt]=nodes;
 const p=s=>panel.querySelector('#rem-'+s),n=s=>prompt.querySelector('.rem-'+s);
 const set=lang=>{I18n.apply(lang);api.translate()};
 for(const lang of ['kk','ru','en','kk','en']){
   set(lang);
   assert.equal(nodes.length,2);assert.equal(timers.size,1);assert.equal(bell.events.click.length,1);
   assert.equal(raw,original);assert.equal(prompt.hidden,false);
   assert.equal(bell.attrs['aria-label'],I18n.text('reminder'));
   assert.equal(n('log').textContent,I18n.t('250\u00a0мл қосу','Добавить 250\u00a0мл','Log 250\u00a0ml'));
   panel.querySelectorAll('[data-rem-text]').forEach(e=>{
     assert.ok(e.textContent);
     if(lang==='en')assert.doesNotMatch(e.textContent,/\p{Script=Cyrillic}/u);
   });
   bell.emit('click');
   assert.equal(panel.open,true);assert.ok(p('start').value==='08:00');assert.equal(p('end').value,'19:00');
   assert.ok(p('status').textContent.startsWith(I18n.t('Келесі еске салу бүгін','Следующее напоминание сегодня','Next reminder today')));
   p('test').emit('click');assert.equal(p('sample').hidden,false);
   assert.equal(p('test').textContent,I18n.t('Үлгіні жасыру','Скрыть пример','Hide preview'));
   panel.close();assert.equal(prompt.hidden,false);
 }
 n('later').emit('click');
 assert.equal(JSON.parse(raw).due,now+600000);assert.equal(prompt.hidden,true);
 const snoozed=raw;
 set('ru');set('kk');set('en');assert.equal(snoozed,raw);
 now+=600000;api.refresh();assert.equal(prompt.hidden,false);
 n('log').emit('click');assert.equal(sum,250);assert.equal(prompt.hidden,true);
 api.open();p('end').value='05:00';panel.emit('input');assert.match(p('status').textContent,/later/);
 set('ru');assert.match(p('status').textContent,/позже/);
 panel.emit('submit');assert.ok(panel.open);
 p('end').value='19:00';met=true;set('en');
 assert.match(p('status').textContent,/tomorrow/);
 panel.emit('submit');assert.equal(panel.open,false);
 now=JSON.parse(raw).due;api.refresh();assert.equal(prompt.hidden,true);
 assert.equal(nodes.length,2);assert.equal(timers.size,1);
 console.log('Reminder localization, persisted times, previews, validation, single timer, snooze, quick log and goal suppression passed.');
}
run();
