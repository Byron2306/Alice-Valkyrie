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
let cabins=0,uniqueRooms=new Set(),openings=0,arches=0;
for(let i=0;i<16;i++){
 level(i===0?3:i<4?i-1:3,Math.max(-1,i-4));
 uniqueRooms.add(crypt.name);
 if(i===0){
   const roots=land.filter(l=>l.solid&&l.y===12*T&&l.x>=31*T&&l.x<37*T);
   assert(roots.length>0&&roots.every(l=>l.buried&&l.y+l.h<17*T-32));
   assert(land.some(l=>l.one&&l.x===36*T&&l.y===14.5*T));
   Object.assign(p,{x:41.5*T,y:17*T,u:0,v:0,inv:100,rope:null});
   down.clear();down.add("left");
   for(let t=0;t<400&&p.x>32.5*T;t++){time+=STEP;move(STEP)}
   assert(p.x<=32.5*T&&p.y===17*T,"west passage from return well");
   down.clear();
 }
 if(i>=4)assert(!land.some(l=>l.solid&&l.w===2*T&&l.h===2*T));
 if(i===4){
 assert(!land.some(l=>l.solid&&l.x===22*T&&l.y===7*T));
 assert(!deviceName(0).includes("1"));
 woodAction(0);assert(devices[0].on);
 }
 for(let [row,x,z,rise] of crypt.cuts){
 if(rise){
 arches++;
 const floor=land.filter(l=>l.vaultBridge&&l.x>=x*T&&l.x<z*T&&abs(l.y-row*T)<2*T);
 assert.equal(floor.length,z-x);
 assert.equal(floor[0].y,row*T);assert(abs(surface(floor.at(-1),z*T)-row*T)<.01);
 }else{
 openings++;
 assert(!land.some(l=>l.solid&&l.y===row*T&&l.x<z*T&&l.x+l.w>x*T));
 if(!seaLevel())for(const a of [...spikes,...wards,...beacons,...doors,...(region>=0?devices:[])])
 assert(!(a.x>x*T&&a.x<z*T&&a.y===row*T));
 }
 }
 spikes=[];foes=[];loot=[];for(let [row,x,z,h] of crypt.cuts)if(h)for(let d of [1,-1]){
const start=(d===1?x:z)*T;
let first=land.find(l=>l.vaultBridge&&abs(l.y-row*T)<2*T&&l.x===(d===1?x:z-1)*T)
Object.assign(p,{x:start+d*2,y:surface(first,start+d*2),ground:first,v:0,u:0,rope:null,drop:0,inv:100});
down.clear();down.add(d===1?'right':'left');
for(let t=0;t<550&&p.x>x*T&&p.x<z*T;t++){time+=STEP;move(STEP)}

 assert(abs(p.y-row*T)<=6&&d*p.x>=d*(d===1?z:x)*T,"bridge "+i);
 }
 down.clear();
 for(let l of land.filter(l=>l.car)){
 cabins++;
 time=Math.PI/l.rate;
 l.y=l.y0+l.dy*T;
 Object.assign(p,{x:l.x+1.5*T,y:l.y,ground:l,u:0,v:0,inv:100,rope:null,drop:0});
 for(let t=0;t<Math.floor(2*Math.PI/l.rate/STEP);t++){
 time+=STEP;move(STEP);
 assert(Number.isFinite(l.x)&&abs(p.y-l.y)<1,"lost cabin "+i);
 assert(!land.some(b=>b.solid&&p.x+9>b.x&&p.x-9<b.x+b.w&&p.y>b.y+.1&&p.y-32<b.y+b.h),"obstruction "+i);
 }
 }
}
assert.equal(uniqueRooms.size,16);
console.log(uniqueRooms.size,"districts",openings,"openings",arches,"arched crossings",cabins,"full lift cycles OK");
`);
