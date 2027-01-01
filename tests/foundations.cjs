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
let shores=0,braces=0;
for(let i=0;i<16;i++){
 level(i===0?3:i<4?i-1:3,Math.max(-1,i-4));
 const {frames,moorings}=crypt.structure;
 assert.equal(moorings.length,seaLevel()?4:0);
 for(const m of moorings){
   assert(m.base>m.y);
   assert(land.some(l=>!l.one&&l.x<=m.x&&l.x+l.w>m.x&&surface(l,m.x)===m.base));
   if(m.exit)assert.equal(m.y,gate.y);
   shores++;
 }
 for(const f of frames.filter(f=>f.type==="branch"||f.type==="gallery")){
   const inset=Math.min(10,Math.floor((f.b-f.a)*.21));
   const xs=[f.a+inset+4,(f.a+f.b)/2,f.b-inset-4];
   for(let k=0;k<3;k++){
     const x=xs[k],y=f.end[k];
     if(y===worldH||y===f.y)continue;
     assert(land.some(l=>!l.dx&&!l.dy&&!l.lift&&l.x<=x&&l.x+l.w>=x&&abs(surface(l,x)-y)<=1),[i,x,y]);
     braces++;
   }
 }
}
console.log(shores,"reef door foundations,",braces,"contact points OK");
`);
