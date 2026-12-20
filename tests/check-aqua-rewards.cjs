const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const mem = new Map();
const nodes = new Map();
function node() {
  return { dataset:{}, children:[], getAttribute(k){return this[k]}, setAttribute(k,v){this[k]=v},
    replaceChildren(){this.children=[]}, append(v){this.children.push(v)}, querySelector(){return this},
    addEventListener(k,v){this[k]=v}, focus(){}, showModal(){this.open=true} };
}
const get = s => {
  if(s==='dialog#rewards')return get('#rewards');
  if(s.startsWith('#products ['))return get('#products').children.find(p=>s.includes('"'+p.dataset.gift+'"'));
  if(!nodes.has(s))nodes.set(s,node());
  return nodes.get(s);
};
const api={window:{addEventListener(){}},document:{querySelector:get,createElement:node},localStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},AquaGame:{count:8},matchMedia:()=>({matches:true})};
const source=['i18n.js','rewards.js'].map(name=>fs.readFileSync(__dirname+'/../'+name,'utf8')).join('\n')+'\nAquaRewards';
function load() {
  nodes.clear();
  const wallet=vm.runInNewContext(source,{...api});
  wallet.init({setScene:id=>get('.hero').dataset.scene=id});
  wallet.credit([]);
  wallet.open();
  return wallet;
}
let w=load();
const balance=()=>get('#balance').textContent;
const choose=id=>get('#products').children.find(v=>v.dataset.gift===id).click();
const badges=['sail','beacon','peaks','book','compass','cup'];
assert.equal(balance(),0);
assert.equal(w.credit(badges),30);
assert.equal(w.credit(badges),0);
assert.equal(w.complete(0),0);
assert.equal(w.complete(9),0);
for(let n=1;n<=8;n++){assert.equal(w.complete(n),20);assert.equal(w.complete(n),0)}
assert.equal(balance(),190);
for(const [id,left] of [['mint',185],['paper',165],['swan',140],['sakura',100],['lagoon',50]]){
  choose(id); assert.equal(balance(),left);
}
w=load();
assert.equal(w.progress.length,8);
assert.equal(w.canUseScene('sakura'),true);
assert.equal(w.canUseScene('lagoon'),true);
assert.equal(get('#boat').dataset.design,'swan');
for(const id of ['paper','classic','swan','sakura','lagoon'])choose(id);
assert.equal(balance(),50);
console.log('Verified all 5 gifts, restore, balance, duplicate award protection, and switching.')
