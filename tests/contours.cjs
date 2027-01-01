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
let wingCount=0,chains=0;
for(let i=0;i<16;i++){
  const enter=()=>level(i===0?3:i<4?i-1:3,Math.max(-1,i-4));
  enter();
  if(seaLevel()){
    // Flood the reef with Alice's body clearance, including her head.
    const seen=new Set(),queue=[[3,6]];
    for(const [x,y] of queue){
      const key=x+100*y;
      if(seen.has(key)||x<1||x>45||y<3||y>63)continue;
      if(land.some(l=>l.solid&&x*T+9>l.x&&x*T-9<l.x+l.w&&y*T-30<l.y+l.h&&y*T>l.y))continue;
      seen.add(key);
      queue.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);
    }
    for(const a of [...devices,...wards,...beacons,...vents,...loot.filter(l=>l.k==="secret"),gate,castaway()]){
      assert(seen.has(round(a.x/T)+100*round(a.y/T)),[i,"reef",a.x/T,a.y/T].join(" "));
    }
    continue;
  }
  const step=(key)=>{
    down.clear();tap.clear();if(key)down.add(key);time+=STEP;move(STEP);
  };
  for(const wing of crypt.wings){
    wingCount++;
    const {edge,side,runs,chest,stamp,name,ys}=wing;
    const place=(x,y)=>Object.assign(p,{x,y,ground:null,rope:null,v:0,u:0,inv:100,drop:0});
    const walk=(x,y)=>{
      for(let t=0;t<1100;t++){
        const dx=x-p.x;
        if(abs(dx)<2&&p.ground&&abs(p.v)<3)break;
        step(abs(dx)<1.3?null:dx<0?"left":"right");
      }
      assert(abs(p.x-x)<2&&abs(p.y-y)<3,[name,"walk",x/T,y/T,p.x/T,p.y/T].join(" "));
    };
    // Start just inside the branch. Traverse all connections down and up.
    place((edge+side)*T,ys[0]*T);
    for(const d of [1,-1]){
      for(const r of d===1?runs:[...runs].reverse()){
        chains++;
        const start=d===1?r.y:r.end,goal=d===1?r.end:r.y;
        walk(r.x,start);
        for(let t=0;t<560&&abs(p.y-goal)>1;t++)step(d===1?"down":"up");
        step();
        assert(abs(p.y-goal)<3,[name,"chain",goal/T,p.y/T].join(" "));
      }
    }
    const floor=chest.y+.65*T;
    place((edge+side)*T,floor);
    walk(chest.x,floor);
    assert(D.chests.includes(stamp),stamp);
    walk((edge+side)*T,floor);
  }
  enter();
  assert(!loot.some(a=>a.note),"repeat reward "+i);
}
assert.equal(wingCount,21);
console.log(wingCount,"wings",chains,"chain traversals, one-time rewards and three reef surveys OK");
`);
