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
let failed=[];
for(let i=0;i<16;i++){
 level(i===0?3:i<4?i-1:3,Math.max(-1,i-4));
 assert.equal(chapterIndex(),i);
 assert.equal(crossings.length,2);
 let a=castaway(),before=D.coin;
 Object.assign(p,{x:a.x,y:a.y});
 assert(!passage());rescue();rescue();
 for(let dest of [0,2]){
   travelPassage(passage());
   assert.equal(passage().i,dest);
   assert(!spikes.some(s=>p.x>s.x-10&&p.x<s.x+s.w+10&&abs(s.y-p.y)<40));
   assert(!land.some(l=>!l.one&&l.x-10<p.x&&l.x+l.w+10>p.x&&l.y<p.y&&l.y+l.h>p.y-32));
 }assert.equal(D.coin,before+12);assert.equal(castaway(),null);
 assert(returned(homePort(i)).includes(i));
 guardian.active=true;
 for(let rank of [2,3]){
 damage(guardian,999);
 let count=shots.length;
 for(let j=0;j<110;j++)bossTurn(guardian,STEP);
 assert.equal(guardian.rank,rank);
 assert(shots.length>count);
 }
 foes=[];spikes=[];streams=[];
 for(let r of crossings)for(let up of [true,false]){
 let target=up?r.y:r.end;
 Object.assign(p,{x:r.x,y:up?r.end:r.y,v:0,u:0,ground:null,rope:null,drop:0,inv:100});
 down.clear();down.add(up?"up":"down");tap.clear();
 for(let t=0;t<1900&&Math.abs(p.y-target)>2;t++){time+=STEP;move(STEP)}
 if(Math.abs(p.y-target)>2)failed.push([i,r.x/T,up,p.x/T,p.y/T,target/T]);
 }
}
assert.deepEqual(failed,[]);
level(3);land=[];p.x=80;p.y=60;p.u=80;
let archer={k:1,x:30,y:60,h:32,cd:0};foes=[archer];
tactics(archer,STEP,50,1,50);assert.equal(archer.d,-1);assert(archer.lead>0);
land.push({x:48,y:10,w:20,h:60});assert(!seesAlice(archer,50));
openRoads();worldTap(50,40);assert.equal(D.difficulty,2);
`);
run(`assert.equal(D.rescues.length,16);assert.equal(D.difficulty,2)`);
console.log(
  "64 crossings, 16 rescues, boss phases, sightlines, difficulty and save reload OK",
);
