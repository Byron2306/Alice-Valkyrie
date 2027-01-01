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
let exposed=0,seams=0;
function audit(){
 const before=JSON.stringify(land);
 for(const l of land){
   const joins=rimJoins(l);
   for(const d of [-1,1]){
     const x=l.x+(d>0?l.w:0),y=surface(l,x),covered=joins[d>0?1:0];
     const r=rimShape(l,d,covered,rimMaterial(l));
     if(l.y+l.h-y-covered<1){assert(!r);seams++;continue}
     assert(r);
     assert.equal(r.points[0][0],x);assert.equal(r.points[0][1],y);
     assert((x-r.points.at(-1)[0])*d>0);
     assert(Math.abs(r.points.at(-1)[1]-(l.y+l.h))<.01);
     assert(r.points.every(([u,v],i)=>Number.isFinite(u+v)&&(!i||v>=r.points[i-1][1]-.01)));
     if(!covered)assert((r.points[1][0]-x)*d>0);
     exposed++;
   }
 }
 assert.equal(before,JSON.stringify(land));
}
for(let id=0;id<16;id++){
 level(id===0?3:id<4?id-1:3,Math.max(-1,id-4));
 audit();
 for(let i=0;i<entrances().length;i++){
 visitHouse(i);audit();leaveHouse(0);
 }
}
assert(seams>0&&exposed>0);
console.log(exposed,"shaped ends and",seams,"flush joins in 16 levels and 59 interiors OK");
`);
