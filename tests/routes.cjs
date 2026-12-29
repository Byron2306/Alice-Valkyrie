// Exercise the actual fixed-step physics without requiring a browser.
const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const stub = () => {},
  canvas = { getContext: () => ({ scale: stub }), append: stub };
const ctx = {
  combatEnabled: !process.argv.includes("--geometry"),
  assert,
  console,
  setTimeout: stub,
  onkeydown: null,
  onkeyup: null,
  window: { addEventListener: stub },
  document: {
    querySelector: () => canvas,
    addEventListener: stub,
    createElement: () => ({ style: {} }),
  },
};
vm.runInNewContext(
  fs.readFileSync("game.js", "utf8").split("Promise.all(")[0] +
    `
function tick(...keys){keys.push('shot');if(p.cut<.05&&!keys.includes('down')&&!held('sword'))keys.push('sword');
 for(let k of keys)if(!held(k))tap.add(k);
 down.clear();for(let k of keys)down.add(k);
 update(STEP);tap.clear();
}
function go(x,action='',ticks=0){
 let dest=x*24;for(let i=0;i<550;i++){
  let delta=dest-p.x,keys=[];
  if(abs(delta)>1.3)keys.push(delta>0?'right':'left');
  if(action&&i<ticks)keys.push(action);
  tick(...keys);
  if(i>ticks&&abs(delta)<2&&p.ground&&abs(p.v)<3||state==='win')break;
  if(i===549)throw Error([stage,'target',x,'stuck',p.x/24,p.y/24,p.runes,state].join(' '))
 }
}
function up(x,y){go(x);for(let i=0;i<330&&p.y>y*24;i++)tick('up');tick();assert(Math.abs(p.y-y*24)<2,'chain '+x+' at '+p.y/24)}
function leap(x){go(x,'vault',45)}
for(let n=0;n<3;n++){
 level(n);
 for(let r of ropes)for(let l of land)assert(!(l.solid&&r.x>l.x&&r.x<l.x+l.w&&r.y<l.y+l.h&&r.end>l.y),'blocked chain '+n+' '+r.x/24)
 if (!combatEnabled) {foes=[];spikes=[];}
  
 descend(8,28);
 if(n===0){descend(16,35);descend(29,42);go(30);leap(35);descend(37,49);go(35);/* east wall, climb back */up(37,42);go(35);leap(30);up(29,35);go(13);leap(8);descend(5,42);descend(13,49);go(12);leap(18);descend(25,56);go(21);leap(19)}
 if(n===1){descend(4,35);go(10);leap(16);descend(19,42);go(21);leap(27);descend(31,49);go(31);leap(37);descend(39,56);go(34);leap(31)}
 if(n===2){descend(20,35);go(25);leap(30);descend(31,42);descend(25,49);go(29);leap(34);descend(36,56);go(11);leap(8)}
 assert.equal(p.runes,1,'deep seal '+n);go([23,35,12][n]);tick('up');tick();assert(abs(p.y-432)<1,'lift '+n);
 if(n===0){up(16,9);go(15.6);tick('down','jump');for(let i=0;i<55;i++)tick();go(14);go(19);leap(25);go(35);leap(41);up(44,8);go(47);go(51);go(65)}
 if(n===1){go(11);leap(18);up(18,6);tick('down','jump');for(let i=0;i<55;i++)tick();go(16);go(25);leap(31);go(36);leap(43);go(50);leap(56);up(57,6);go(58);go(65)}
 if(n===2){up(12,7);go(10);go(12);for(let i=0;i<70;i++)tick('down');go(14);leap(19);go(26);leap(32);up(34,10);go(36);go(40);leap(45);go(65)}
 assert.equal(p.runes,3,'stage '+n+' before keep');
 if(n===0){up(80,14);go(76);up(68,10)}
 if(n===1){up(72,13);go(68);up(80,9)}
 if(n===2){up(74,14);go(80);up(68,10)}
 assert.equal(p.runes,4);
 go(89);for(let i=0;i<110;i++)tick('down');if(combatEnabled&&n===2){for(let i=0;i<1200&&foes.find(e=>e.k===3).hp>0;i++){let e=foes.find(e=>e.k===3);tick(...(p.d*(e.x-p.x)<0?[e.x<p.x?'left':'right']:[]),...(e.rush>0?['jump']:[]))}}go(97);assert.equal(state,'win');
 console.log(names[n],'all seals to exit OK')
}
function descend(x,y){
 go(x);
 for(let i=0;i<400&&p.y<y*24;i++)tick('down');
 tick();assert(abs(p.y-y*24)<3,'descent '+x+' stopped at '+p.y/24)
}
level(3);
if(!combatEnabled){spikes=[];foes=[]}
descend(19.5,17);go(4);leap(2);assert.equal(p.runes,1);
descend(26.5,25);go(33);leap(39);go(41);leap(43);assert.equal(p.runes,2);
go(37);leap(32);descend(14.5,33);descend(23.5,41);descend(35.5,49);
go(31);leap(26);leap(23);assert.equal(p.runes,3);
go(27);leap(32);go(39);tick('up');tick();assert(abs(p.y-240)<1);
go(44.5);assert.equal(state,'win');console.log(names[3],'all seals, door and exit OK');
// Check all secret interactions independently, including no double reward.
for(let n=0;n<4;n++){
 level(n);foes=[];spikes=[];
 assert.equal(caches.length,2);
 for(const a of caches){
  Object.assign(p,{x:a.x-19,y:a.y,d:1,cut:0,u:0,v:0,rope:null,ground:null});
  down.clear();tap.clear();let before=stars;
  tick('sword');assert(a.open);assert(stars>=before+35);
  const paid=stars;tick('sword');assert.equal(stars,paid);
 }
 assert.equal(found,2);
}
console.log('8 cache interactions OK');
open=0;stage=3;overworld();
choose(1,true);assert.equal(stage,3);
choose(0,true);for(let i=0;i<80;i++)travel(STEP,false);
assert.equal(stage,0);assert.equal(state,'play');
console.log('Overworld travel and locks OK');
})();`,
  ctx,
);
