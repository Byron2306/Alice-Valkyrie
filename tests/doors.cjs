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
finishIntro();
const plans=new Set();
function step(...keys){
 tap.clear();
 for(const k of keys)if(!down.has(k))tap.add(k);
 down.clear();for(const k of keys)down.add(k);
 update(STEP);
}
function walkFloor(x){
 for(let t=0;t<950;t++){
 let dx=x-p.x;
 if(abs(dx)<8&&abs(p.v)<1)return;
 step(...(abs(dx)<8?[]:[dx<0?"left":"right"]));
 }
 throw Error("walk "+p.x+" to "+x)
}
let count=0;
for(let i=0;i<16;i++){
 level(i===0?3:i<4?i-1:3,Math.max(-1,i-4));
 const initial=land;
 for(const [n,a] of entrances().entries()){
 if(!a.name)continue;
 assert(crypt.structure.frames.some(f=>f.type==="house"&&a.x>=f.a+20&&a.x<=f.b-20&&f.bottom===a.y),a.name);
 assert(land.some(l=>!l.dx&&!l.dy&&l.x<=a.x-10&&l.x+l.w>=a.x+10&&l.y===a.y));
 assert(!spikes.some(s=>a.x>s.x-10&&a.x<s.x+s.w+10&&abs(s.y-a.y)<40));
 assert(!doors.some(b=>abs(a.x-b.x)<35&&abs(a.y-b.y)<44));
 Object.assign(p,{x:a.x,y:a.y,v:0,u:0,rope:null,ground:null,inv:2});
 down.clear();step();assert(!inside);assert.equal(entryAt(),n,a.name);
 for(let t=0;t<20&&state==="encounter";t++){step("ok");step();}
 const cash=D.coin;
 for(let pass=1;pass<=2;pass++){
 step("ok");assert(inside&&inside.room===a,a.name);
 step();walkFloor(inside.display.x);
 for(let t=0;t<350&&p.y>inside.display.y+1;t++)step("up");
 assert(inside.read,a.name);assert.equal(D.coin,cash+3);
 for(let t=0;t<350&&p.y<11*T-1;t++)step("down");
 step();walkFloor(2*T);step("ok");assert(!inside);assert.equal(land,initial);
 assert.equal(p.x,a.x);assert.equal(p.y,a.y);assert.equal(entryAt(),n);step();
 }
 count++;
 }
}
console.log(count,"front doors and round trips OK");
`);
