const vm = require('node:vm');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const file = fs.readFileSync(__dirname+'/../game.js','utf8');
const source = file.replace('return {render,count:levels.length};','return {render,makeBoard,levels,flow,getHint,mask,turn,active:()=>board,load:start};');
const I18n={lang:'kk',t(...choices){return choices[['kk','ru','en'].indexOf(this.lang)]}};
const game=vm.runInNewContext(source+'\nAquaGame;', {I18n});
const mk=()=>({style:{},classList:{toggle(){}},focus(){},setAttribute(){},querySelector(){return mk()}});
const sink=mk();
const fake={querySelector(){return sink},querySelectorAll(){return []},getBoundingClientRect(){return {top:0}}};
sink.children=Array.from({length:25},mk);
const given=[];
const api={progress:given,complete(n){assert(!given.includes(n));given.push(n);return 20},openRewards(){}};
game.render(fake,api);
for(let k=1;k<=game.levels.length;k++){
  const [n,route,turns,stones]=game.levels[k-1];
  assert.equal(turns.length,route.length-2);
  assert.equal(route.length,new Set(route).size);
  for(let i=1;i<route.length;i++) {
    assert.equal(Math.abs(route[i]%n-route[i-1]%n)+Math.abs(Math.floor(route[i]/n)-Math.floor(route[i-1]/n)),1);
  }
  const raw=game.makeBoard(k);
  assert(!game.flow(raw).has(route.at(-1)));
  const targets=raw.cells.filter(c=>c.target);
  targets.forEach(c=>{ for(let i=0;i<4 && game.mask(c)!==c.target;i++)c.turn++; });
  assert.equal(game.flow(raw).size,route.length);
  for(let replay=0;replay<2;replay++) {
    game.load(k);
    const b=game.active();
    if(k===1){ const first=game.getHint(b);assert.equal(first.i,4);assert.equal(first.turns,1); }
    while (!b.win && b.moves<80) {
      const hint=game.getHint(b);
      assert(hint);
      game.turn(hint.i);
    }
    assert(b.win);assert.equal(b.points,replay?0:20);
    assert.equal(given.length,k);
    for (const lang of ['kk','ru','en']) {
      I18n.lang=lang;
      game.render(fake,api);
      assert.equal(b,game.active());
      assert(fake.innerHTML.includes({kk:'Су жолы',ru:'Путь воды',en:'Water Path'}[lang]));
      assert(!fake.innerHTML.includes('undefined'));
    }
    if(!replay) console.log('Level',k,'— moves via hints:',b.moves);
  }
}
assert.equal(given.length,8);
console.log('All eight routes, win checks, replay guards and translations passed');
