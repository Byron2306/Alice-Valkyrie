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
for(let i=0;i<16;i++){
 level(i===0?3:i<4?i-1:3,Math.max(-1,i-4));
 assert(walkers.length>=5);
 plans.add(JSON.stringify(houses[i][3]));
 const initial=land,before=D.coin;
 for(let a of wards){
 assert(!land.some(l=>!l.one&&l.x-10<a.x&&l.x+l.w+10>a.x&&l.y<a.y&&l.y+l.h>a.y-32));
 assert(!spikes.some(s=>a.x>s.x-10&&a.x<s.x+s.w+10&&abs(s.y-a.y)<40));
 assert(seaLevel()||land.some(l=>l.x<=a.x&&l.x+l.w>=a.x&&l.y===a.y));
 assert(!doors.some(b=>abs(a.x-b.x)<33&&a.y===b.y));
 }
 for(let dest of [1,2]){
 Object.assign(p,wards[0]);down.clear();step("ok");assert(inside,"entry "+i);
 step();walkFloor(worldW/2);assert(inside.read);assert.equal(D.coin,before+9);
 let end=inside.gates[dest];walkFloor(end.x);
 for(let t=0;t<350&&p.y>end.y+1;t++)step("up");
 assert(closeTo(end),"ascent "+i+" "+dest+" "+p.x+" "+p.y);
 step("ok");assert(!inside);assert.equal(land,initial);assert.equal(entryAt(),dest);
 down.clear();step("ok");assert(inside);
 for(let t=0;t<350&&p.y<11*T-1;t++)step("down");
 step();walkFloor(2*T);step("ok");assert(!inside,"return "+i);assert.equal(entryAt(),0);
 }
 console.log(i,houses[i][0],"both branches and return OK");
}
assert.equal(plans.size,16);
`);
run(`assert.equal(D.keepsakes.length,16)`);
