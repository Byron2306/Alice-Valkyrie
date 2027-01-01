const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const source = fs.readFileSync("game.js", "utf8").split("Promise.all(")[0];
const noop = () => {},
  canvas = { getContext: () => ({ scale: noop }), append: noop };
const storage = new Map([
  [
    "alice-continent-1",
    JSON.stringify({ stats: [0, 0, 0, 0], bonds: [1, 1], level: 4, coin: 0 }),
  ],
]);
function run(body) {
  vm.runInNewContext(source + body + "})();", {
    assert,
    console,
    setTimeout: noop,
    onkeydown: null,
    onkeyup: null,
    localStorage: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
    },
    window: { addEventListener: noop },
    document: {
      querySelector: () => canvas,
      addEventListener: noop,
      createElement: () => ({ style: {} }),
    },
  });
}
run(`
let total=0,decks=0,moving=0;
for(let id=0;id<16;id++){
 level(id===0?3:id<4?id-1:3,Math.max(-1,id-4));
 const {frames,rails}=crypt.structure;
 const before=JSON.stringify(land);
 planStructure(id);
 assert.equal(JSON.stringify(land),before);
 assert(frames.some(f=>f.type===(seaLevel()?"reef":"house")));
 for(const f of frames){
   assert(f.a<f.b&&f.bottom>=f.y);
   assert(f.end.every(v=>Number.isFinite(v)&&v>=f.y-1));
   total++;
 }
 for(const l of land){
   if(l.dx||l.dy||l.lift){
     const r=rails.find(r=>r.l===l);
     assert(r&&r.a<=l.x0+l.w/2&&r.b>=l.x0+l.w/2);
     assert(r.y<=l.y0+6&&r.end>=l.y0+6);
     assert(r.feet.every(([x,y])=>Number.isFinite(x+y)&&y>=r.end-1));
     moving++;
   }else if(l.one&&!l.vaultBridge){
     const x=l.x+l.w/2;
     assert(frames.some(f=>f.a<=x+1&&f.b>=x-1&&f.y===round(l.y+4))||
      land.some(b=>!b.one&&b.x<=x&&b.x+b.w>=x&&surface(b,x)<=l.y+6&&b.y+b.h>=l.y),
      'unbacked deck '+id+' '+l.x+','+l.y);
     decks++;
   }
 }
}
console.log(total,'structural sections,',decks,'static decks and',moving,'rail systems OK');
`);
