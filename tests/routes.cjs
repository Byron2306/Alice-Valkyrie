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
function tick(...keys){keys.push('shot');if(state==='play'&&p.cut<.05&&!keys.includes('down')&&!held('sword'))keys.push('sword');
 for(let k of keys)if(!held(k))tap.add(k);
 down.clear();for(let k of keys)down.add(k);
 update(STEP);tap.clear();
 while(state==="encounter"||state==="lastWords"){tap.add("ok");update(STEP);tap.clear()}
}
function fightGuardian(){
 assert(guardian.active,'no boss '+stage+' '+p.x/24+' '+p.y/24);
 for(let i=0;i<1200&&guardian.hp>0&&state==='play';i++){
  let e=guardian;tick(...(p.d*(e.x-p.x)<0?[e.x<p.x?'left':'right']:[]),...(e.rush>0&&e.k===3?['jump']:[]))
 }
 assert(guardian.hp<=0,'guardian '+stage+' hp '+guardian.hp+' '+state);assert(drop||claim);
}
function go(x,action='',ticks=0){
 let dest=x*24;for(let i=0;i<550;i++){
  let delta=dest-p.x,keys=[];
  if(abs(delta)>1.3)keys.push(delta>0?'right':'left');
  if(action&&i<ticks)keys.push(action);
  tick(...keys);
  if(i>ticks&&abs(delta)<2&&p.ground&&abs(p.v)<3||state==='win'||state==='farewell')break;
  if(i===549)throw Error([stage,'target',x,'stuck',p.x/24,p.y/24,p.runes,state].join(' '))
 }
}
function up(x,y){go(x);for(let i=0;i<330&&p.y>y*24;i++)tick('up');tick();assert(Math.abs(p.y-y*24)<2,'chain '+x+' at '+p.y/24)}
function leap(x){go(x,'vault',45)}
level(3);
if(!combatEnabled){spikes=[];foes=[]}
descend(19.5,17);go(4);leap(2);assert.equal(p.runes,1);
descend(26.5,30);go(33);leap(39);go(41);leap(43);assert.equal(p.runes,2);
go(37);leap(32);descend(14.5,38);descend(23.5,51);descend(35.5,59);
go(31);leap(26);leap(23);assert.equal(p.runes,3);
go(27);leap(32);go(39);tick('up');tick();assert(abs(p.y-240)<1);
fightGuardian();go(44.5);assert.equal(state,'win');console.log(names[3],'all seals, door and exit OK');
for(let n=0;n<3;n++){
 assert(!locked(n));
 level(n);
 for(let r of ropes)for(let l of land)assert(!(l.solid&&r.x>l.x&&r.x<l.x+l.w&&r.y<l.y+l.h&&r.end>l.y),'blocked chain '+n+' '+r.x/24)
 if (!combatEnabled) {foes=[];spikes=[];}
  
 descend([14,8,10][n],[28,31,28][n]);
 if(n===0){descend(16,35);descend(29,43);go(30);leap(35);descend(37,50);go(35);/* east wall, climb back */up(37,43);go(35);leap(30);up(29,35);go(13);leap(8);descend(5,43);descend(13,50);go(12);leap(18);descend(25,57);go(21);leap(19)}
 if(n===1){descend(4,44);go(10);leap(16);descend(19,51);go(21);leap(27);descend(31,65);go(31);leap(37);descend(39,73);go(34);leap(31)}
 if(n===2){descend(20,38);go(25);leap(30);descend(31,50);descend(25,58);go(29);leap(34);descend(36,70);go(11);leap(8)}
 assert.equal(p.runes,1,'deep seal '+n);go([23,35,12][n]);tick('up');tick();assert(abs(p.y-432)<1,'lift '+n);
 if(n===0){up(16,9);go(15.6);tick('down','jump');for(let i=0;i<55;i++)tick();go(14);go(19);leap(25);go(35);leap(41);up(44,8);go(47);go(51);go(65)}
 if(n===1){go(11);leap(18);up(18,6);tick('down','jump');for(let i=0;i<55;i++)tick();go(16);go(25);leap(31);go(36);leap(43);go(50);leap(56);up(57,6);go(58);go(65)}
 if(n===2){up(12,7);go(10);go(12);for(let i=0;i<70;i++)tick('down');go(14);leap(19);go(26);leap(32);up(34,10);go(36);go(40);leap(45);go(65)}
 assert.equal(p.runes,3,'stage '+n+' before keep');
 if(n===0){up(80,14);go(76);up(68,10)}
 if(n===1){up(72,13);go(68);up(80,9)}
 if(n===2){up(74,14);go(80);up(68,10)}
 assert.equal(p.runes,4);
 go(89);for(let i=0;i<200&&p.y<456;i++)tick('down');fightGuardian();go(97);if(n===2){assert.equal(state,'farewell');for(let i=0;i<580;i++)tick();assert(response);tick('ok');for(let i=0;i<580;i++)tick();assert(answered);tick('ok')}assert.equal(state,'win');
 console.log(names[n],'all seals to exit OK')
}
function descend(x,y){
 go(x);
 for(let i=0;i<530&&p.y<y*24;i++)tick('down');
 tick();assert(abs(p.y-y*24)<3,'descent '+x+' stopped at '+p.y/24)
}
// Check all secret interactions independently, including no double reward.
for(let n=0;n<4;n++){
 recovered.delete(2*n);recovered.delete(2*n+1);level(n);foes=[];spikes=[];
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
assert.equal(recovered.size,8);assert.equal(maxHP(),6);
cleared=0;hollowDone=false;stage=3;overworld();
choose(0,true);assert.equal(stage,3);hollowDone=true;choose(1,true);assert.equal(stage,3);
choose(0,true);for(let i=0;i<80;i++)travel(STEP,false);
assert.equal(stage,0);assert.equal(state,'play');
console.log('Overworld travel and locks OK');
assert.equal(found,2);assert(caches.every(a=>a.open));
book();browse(1);assert.equal(speech.bank,'voices/book1');
progressVoice(speech.b-speech.a+0.25);assert.equal(speech.bank,'cast0');book();assert.equal(state,'play');
foes=[];spikes=[];down.clear();tap.clear();
p.hp=2;tick();assert.equal(p.hp,5);p.hp=2;tick();assert.equal(p.hp,2);
tick('jump');for(let i=0;i<26;i++)tick();tick('jump');assert(!p.air&&p.u< -330);
tick();tick('jump');assert(p.u> -355);
cleared=2;p.u=280;tick('jump');assert.equal(p.u,65);
p.bolt=0;tick();assert.equal(p.bolt,.34);
assert(!locked(2));cleared=1;assert(locked(2));assert(!locked(1));
console.log('Journal, saved caches, Pip, double jump, glide and star cooldown OK');
function input(...keys){
 for(let k of keys)if(!held(k))tap.add(k);
 down.clear();for(let k of keys)down.add(k);update(STEP);tap.clear()
}
function hop(x){input("vault");walkTo(x)}
function walkTo(x){
 for(let i=0;i<700&&state==="play";i++){
 let d=x*T-p.x;input(...(abs(d)>1.5?[d>0?'right':'left']:[]));
 if(abs(d)<2&&p.ground&&abs(p.v)<3)break;
 }
}
function strike(){input("sword");for(let i=0;i<50;i++)input()}
function startRoom(n){
 level(n);walkTo(1.4);input("up");input();assert(chamber,"enter "+n)
}
function finishRoom(){
 assert(chamber.solved,"unsolved "+stage);
 walkTo(28);assert.equal(state,"letter");input("ok");assert.equal(state,"play");assert(!chamber);assert(echoes.has(stage))
}
cleared=0;hollowDone=false;
level(3);walkTo(1.4);input("up");assert(!chamber);
cleared=3;hollowDone=true;assert(!ready(2));
startRoom(3);input("up");assert(!chamber);
let old=foes;input();input("up");input();
hop(9);assert.equal(p.y,240);input("left");input("shot");for(let i=0;i<230;i++)input();assert(!chamber.solved);
input("shot");input("right");for(let i=0;i<65;i++)input();input("shot");for(let i=0;i<65;i++)input();
finishRoom();assert.equal(foes,old);
recovered.delete(4);startRoom(0);for(let i=0;i<160;i++)input("right");assert(p.x<6*T);
walkTo(4);for(let i=0;i<27;i++)input("right");
for(let i=0;i<62;i++)input("right","vault");
for(let i=0;i<730&&!chamber.solved;i++)input("right","jump");
finishRoom();
startRoom(1);hop(8);strike();assert.equal(chamber.step,0);hop(15);strike();assert.equal(chamber.step,1);
hop(9);strike();assert.equal(chamber.step,2);
hop(15);hop(21);strike();assert.equal(chamber.step,3);hop(15);strike();finishRoom();
startRoom(2);hop(8);strike();strike();walkTo(12);hop(18);strike();finishRoom();
assert.equal(echoes.size,4);level(3);assert.equal(pip.aid,2);
console.log("All four letters, trial resets, gates, return and final rescue bonus OK");
cleared=0;hollowDone=false;echoes.clear();recovered.clear();stage=3;overworld();
input("ferry");assert.equal(state,"chat");input("ok");input();assert.equal(state,"continent");
function walkWood(x){
 for(let i=0;i<1550;i++){
  const dx=x*T-p.x;
  if(abs(dx)<2&&p.ground&&abs(p.v)<3)return;
  const dir=dx>0?1:-1;
  const obstacle=land.some(l=>l.solid&&l.y<p.y-5&&l.y+l.h>p.y-1&&dir*(dir>0?l.x-p.x:l.x+l.w-p.x)>0&&dir*(dir>0?l.x-p.x:l.x+l.w-p.x)<51);
  const hurtZone=spikes.some(s=>abs(s.y-p.y)<10&&dir*(s.x+s.w/2-p.x)>0&&dir*(s.x+s.w/2-p.x)<56);
  tick(...(abs(dx)>1.3?[dir===1?'right':'left']:[]),...(p.ground&&(obstacle||hurtZone)?['vault']:[]));
  if(state!=='play')return
 }
 throw Error([region,"stuck towards",x,p.x/T,p.y/T,state].join(" "))
}
function chain(x,y){
 walkWood(x);const k=p.y>y*T?"up":"down";
 for(let i=0;i<500&&abs(p.y-y*T)>1;i++)tick(k);
 tick();assert(abs(p.y-y*T)<2,[region,"chain",x,y,p.x/T,p.y/T,state].join(" "))
}
function useAt(x){walkWood(x);if(byDevice()<0&&p.ground?.one){input("down","jump");for(let i=0;i<60;i++)input()}input();input("up");input()}
for(let n=0;n<3;n++){
 selectPort(n);job(n);input("ok");input();visit();input("ok");input();
 assert.equal(region,n);assert.equal(D.jobs[n],1);
 if(!combatEnabled){foes=[];spikes=[]}
 for(let r of ropes)for(let l of land)assert(!(l.solid&&r.x>l.x&&r.x<l.x+l.w&&r.y<l.y+l.h&&r.end>l.y),"blocked chain "+n+" "+r.x/T);
 if(n===0){useAt(41);chain(34,16);chain(6,28);walkWood(2);chain(17,35);useAt(4);walkWood(49);chain(32,45);chain(45,52);useAt(43);chain(7,59);walkWood(3)}
 if(n===1){chain(33,74);useAt(31);walkWood(3);chain(5,63);chain(17,55);chain(23,48);walkWood(37);useAt(4);chain(12,35);chain(27,27);chain(34,20);useAt(30);chain(24,9);walkWood(3)}
 if(n===2){walkWood(53);chain(48,17);useAt(51);chain(17,24);chain(6,37);walkWood(2);chain(14,44);useAt(5);assert.equal(p.runes,1);useAt(11);useAt(5);chain(22,51);chain(31,62);useAt(39);useAt(50);chain(17,69);walkWood(3)}
 assert.equal(p.runes,3);assert.equal(D.bits[n],7);
 walkWood(gate.x/T-4);assert.equal(state,"chat");input("ok");input();
 for(let i=0;i<1900&&guardian.hp>0;i++){
 let dx=guardian.x-p.x;tick(...(dx*p.d<0?[dx>0?"right":"left"]:[]),...(guardian.k===3&&guardian.rush>0?["jump"]:[]))}
 assert(guardian.hp<=0&&state==="play","boss "+n+" "+state+" "+guardian.hp);
 walkWood(gate.x/T);assert.equal(state,"chat");input("ok");input();assert.equal(state,"continent");assert.equal(D.done,n+1);
 job(n);input("ok");input();assert(D.bag.includes(n));
 console.log(towns[n],"route, side quest, boss and hand-in OK")
}
sheet(true);sheetAction();assert(D.bag.includes(3));let balance=D.coin;sheetAction();assert.equal(D.coin,balance);
tab=1;focusGear=15;sheetAction();assert(wear(0));tab=0;row=3;sheetAction();assert.equal(maxHP(),6);
console.log("Shop, inventory, XP and attribute allocation OK")
input("pack");input();
for(let i=0;i<3;i++){
 discovery(i);input("ok");input();assert.equal(D.sites,i+1);
 const coins=D.coin;discovery(i);input("ok");input();assert.equal(D.coin,coins)
}
assert(D.bag.includes(6));console.log("Overworld trade chain and single payout OK");
state="map";D.level=1;D.skills=[];skillScreen();node=5;branch=0;learn();assert(!learned(5));
for(branch=0;branch<3;branch++){node=0;learn()}
assert.equal(freeSkills(),0);branch=0;node=1;learn();assert(!learned(1));
respec();assert.equal(freeSkills(),3);D.level=16;
for(branch=0;branch<3;branch++){
 respec();for(node=0;node<7;node++){learn();assert(learned(7*branch+node))}
}
branch=0;respec();D.skills=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,16,18,20];
function arena(){
 level(3);foes=[];spikes=[];down.clear();tap.clear();p.inv=0;
}
function dummy(x){
 const e={x:p.x+x,y:p.y,base:p.y,h:28,w:20,hp:60,max:60,k:0,d:1,cd:99,wind:0,rush:0,hurt:0,a:p.x+x,b:p.x+x};foes.push(e);return e
}
arena();let target=dummy(48);p.hp=3;input("guard");hurt();assert.equal(p.hp,4);assert.equal(target.hp,54);
fire(p.x,p.y-15,-150,0,true);combat(STEP);assert.equal(shots[0].evil,false);
p.hp=1;hurt(true);assert.equal(p.hp,2);assert(battle.last);
arena();let startX=p.x;target=dummy(44);input("dash");for(let k=0;k<55;k++)input();assert(p.x>startX+80&&target.hp<=51);
arena();land.push({x:105,y:170,w:24,h:70,solid:true});input("dash");for(let k=0;k<45;k++)input();assert(p.x<=96);
arena();target=dummy(90);input("sigil");assert(target.hp<60);assert(battle.sigil);assert(battle.mana<spiritMax());
D.skills=[14,15,17,19];assert.equal(cost(2),28);assert.equal(spiritMax(),140);battle.mana=0;damage(target,70);assert.equal(battle.mana,12);
console.log("21 skill nodes, point limits, guard, reflection, rescue, dash collision, rune and spirit OK");
cleared=3;recovered.clear();for(let i=0;i<8;i++)recovered.add(i);for(let i=0;i<4;i++)echoes.add(i);assert(legends.every(owned));
state="continent";sheet(true);D.coin=1000;for(row=3;row<9;row++)sheetAction();assert([1,2,3,9,10,11].every(owned));
equipItem(4);arena();target=dummy(34);input("sword");assert(target.chill>0&&land.includes(battle.plates[0]));let frozen=battle.plates[0];for(let i=0;i<330;i++)input();assert(!land.includes(frozen));
equipItem(5);arena();target=dummy(64);let second=dummy(110);input("sword");assert(target.hp<60&&second.hp<60);
equipItem(6);arena();target=dummy(-33);p.chain=.4;p.combo=1;input("sword");assert(target.hp<55);
equipItem(7);arena();input("sword");assert.equal(shots.filter(s=>s.arrow).length,3);
equipItem(12);assert.equal(lifeBonus(),3);equipItem(13);arena();target=dummy(50);hurt();assert(target.chill>0);equipItem(14);assert.equal(spiritMax(),170);
console.log("Weapon families, frozen platforms, armour, purchases and all legendary milestones OK")
// Walk each Emberlands route with ordinary input. No relics required.
D.weapon=0;D.armour=8;D.wear=-1;D.skills=[];D.stats=[0,0,0,0];cleared=0;echoes.clear();hollowDone=false;recovered.clear();stage=3;region=-1;overworld();
input('east');assert.equal(state,'chat');input('ok');input();assert.equal(state,'east');
chooseEast(1);visitEast();assert.equal(state,"east");chooseEast(0);
forgeOpen();forgeStart();assert(!furnace);input("pause");input();
function station(x){
 useAt(x);
 if(region===3){
   assert(ride,"missed cart "+x+" at "+p.x/T+" y "+p.y/T);
   if(!p.runes){for(let i=0;i<180&&ride;i++)input();assert(!ride&&!p.runes);useAt(x)}
   for(let i=0;i<850&&ride;i++){
    const obstacle=ride.obstacles.find(o=>!o.done),gap=obstacle?obstacle.at-ride.distance:999;
    if(gap<56)input(obstacle.low?'jump':'down');else input()
   }
   assert(!ride);input()
 }else{
   assert.equal(state,'mechanism',region+" at "+x+" y "+p.y/T);
   const orderD=region===4?[0,1,2]:[2,1,0];
   for(let j of orderD){
    if(state!=='mechanism')break;
    while(task.slot!==j){input('right');input()}
    for(let m=0;m<4&&state==='mechanism'&&task.turns[j]!==task.target[j];m++){input('ok');input()}
   }
   assert.equal(state,'play')
 }
}
for(let n=0;n<3;n++){
 chooseEast(n);visitEast();input("ok");input();
 assert.equal(region,3+n);
 if(!combatEnabled){foes=[];spikes=[]}
 for(let r of ropes)for(let l of land)assert(!(l.solid&&r.x>l.x&&r.x<l.x+l.w&&r.y<l.y+l.h&&r.end>l.y),"blocked chain "+n+" "+r.x/T+" "+r.y/T);
 if(n===0){
  station(6);chain(52,17);chain(48,25);station(50);chain(10,37);chain(5,45);station(7);chain(52,56);chain(37,64);chain(31,72)
 }
 if(n===1){
  chain(13,80);station(9);chain(24,72);chain(44,60);chain(49,52);station(43);chain(39,40);chain(24,31);chain(16,23);station(11);chain(29,9)
 }
 if(n===2){
  chain(37,17);station(41);chain(22,29);chain(16,37);chain(7,45);chain(14,57);station(6);chain(4,65);chain(32,73);chain(43,85);station(37);chain(17,93)
 }
 assert.equal(p.runes,3);walkWood(gate.x/T-4);assert.equal(state,"chat");input("ok");input();
 for(let t=0;t<1800&&guardian.hp>0&&state==='play';t++){
  let dx=guardian.x-p.x;tick(...(dx*p.d<0?[dx>0?"right":"left"]:[]),...(guardian.k===3&&guardian.rush>0?['jump']:[]))
 }
 assert(guardian.hp<=0&&state==="play","boss "+n+" "+state+" "+guardian.hp);
 walkWood(gate.x/T);assert.equal(state,'chat');input("ok");input();assert.equal(state,'east');assert.equal(E.done,n+1);
 console.log(towns[n+3],"all stations, route and boss OK");
}
input('smith');input();assert.equal(state,'forge');
D.coin=1200;recipe=5;for(supply=0;supply<3;supply++)for(let j=0;j<16;j++)forgeStart();
assert.equal(D.coin,624);supply=0;
const oldLife=lifeBonus();
for(recipe=0;recipe<5;recipe++){
 const before=E.ore.slice();forgeStart();hammer();assert.equal(furnace.hammer,0);input("pause");input();assert(!furnace);assert.deepEqual(E.ore,before);
 forgeStart();
 for(let j=0;j<3;j++){
  for(let t=0;t<250&&abs(heat()-sweet())>.08;t++)input();
  input("ok");input()
 }
 assert(!furnace);
 if(recipe<3)assert(owned(22+recipe)&&D.weapon===22+recipe);
 forgeStart();assert(!furnace);assert.deepEqual(E.ore,before.map((v,i)=>v-price(recipe)[i]))
}
assert(E.edges.includes(24)&&E.mail.includes(D.armour)&&lifeBonus()===oldLife+1);
equipItem(22);arena();target=dummy(30);second=dummy(90);p.chain=.4;p.combo=1;input("sword");assert(second.hp<60);
equipItem(23);arena();target=dummy(35);input("sword");assert(target.chill>0&&shots.some(s=>s.ice));
equipItem(24);arena();battle.mana=0;target=dummy(45);second=dummy(90);input("sword");for(let j=0;j<36;j++)input();assert(target.slow>0&&second.slow>0&&battle.mana>=10);
console.log("Forge purchases, misses, cancellations, unique crafts, upgrades and legendary attacks OK");
level(3,4);foes=[];spikes=[];let vein=veins[0],amount=E.ore[vein.kind];
Object.assign(p,{x:vein.x,y:vein.y,cut:.2});eastTick();eastTick();assert.equal(E.ore[vein.kind],amount+2);
Object.assign(p,{x:pits[0].x+24,y:pits[0].y,inv:0});let health=p.hp;eastTick();assert(p.hp<health);
health=p.hp;p.inv=0;devices[0].on=true;eastTick();assert.equal(p.hp,health);
console.log("Mining once per deposit and coolant protection OK");
state="map";region=-1;D.weapon=0;D.armour=8;D.wear=-1;
input("depth");input();input("ok");input();assert.equal(state,"sea");
dive=1;diveFromBell();assert.equal(state,"sea");
function swimTo(goal){
 const tx=Math.round(goal.x/T),ty=Math.round(goal.y/T),key=(x,y)=>y*50+x;
 let q=[[tx,ty]],next=new Map([[key(tx,ty),null]]);
 for(let [x,y] of q)for(let [a,b] of [[x+1,y],[x-1,y],[x,y-1],[x,y+1]]){
   if(a<1||a>45||b<3||b>64||next.has(key(a,b))||land.some(l=>l.solid&&a*T+10>l.x&&a*T-10<l.x+l.w&&b*T-35<l.y+l.h&&b*T+5>l.y))continue;
   next.set(key(a,b),[x,y]);q.push([a,b])
 }
 for(let t=0;t<3000&&state==="play";t++){
   if(Math.hypot(goal.x-p.x,goal.y-p.y)<14)return;
   let x=Math.round(p.x/T),y=Math.round(p.y/T);
   let pt=next.get(key(x,y));
   if(pt===undefined)pt=next.get(key(...q.reduce((a,b)=>Math.hypot(a[0]-p.x/T,a[1]-p.y/T)<Math.hypot(b[0]-p.x/T,b[1]-p.y/T)?a:b)))||[tx,ty];
   let [u,v]=pt||[tx,ty],dx=u*T-p.x-p.v*.045,dy=v*T-p.y-p.u*.045;
   tick(...(Math.abs(dx)>4?[dx>0?"right":"left"]:[]),...(Math.abs(dy)>4?[dy>0?"down":"up"]:[]))
 }
 assert.equal(state,'chat','swim '+region+' goal '+tx+','+ty+' at '+p.x/T+','+p.y/T+' '+state+' hp '+p.hp);
}
function tackle(i){
 while(lock.cursor!==i){input('right');input()}
 input('ok');input()
}
for(dive=0;dive<3;dive++){
 diveFromBell();input('ok');input();assert.equal(region,6+dive);
 if(!combatEnabled){foes=[];mines=[]}
 for(let a of devices){
  swimTo(a);input();if(state==='play')input('up');input();assert.equal(state,"lock");
  input("pause");input();input("up");input();assert.equal(state,"lock");
  if(!dive){
   let solution=[[12,6,12,3,9,5,6,10,3],[10,10,12,9,6,9,10,3,10],[12,6,12,5,5,5,3,9,3]][a.index];
   for(let i=0;i<9&&lock;i++)while(lock&&lock.cells[i]!==solution[i])tackle(i)
  }else if(dive===1){
   while(lock.listen>0)input();
   tackle((lock.song[0]+1)%3);assert(lock.listen>0);while(lock.listen>0)input();
   for(let i of lock.song)tackle(i)
  }else for(let i of [[0,4],[1,5,6],[0,2,4,7]][a.index])tackle(i);
  assert(a.on&&state==="play",dive+" seal "+a.index+" "+lock?.cells)
 }
 swimTo(point(30,61));assert.equal(state,"chat");input('ok');input();
 for(let t=0;t<2400&&guardian.hp>0&&state==='play';t++){
  let dx=guardian.x-p.x,dy=guardian.y-p.y;
  tick(...(Math.abs(dx)>50||p.d*dx<0?[dx>0?"right":"left"]:[]),...(Math.abs(dy)>22?[dy>0?'down':'up']:[]))
 }
 assert(guardian.hp<=0&&state==="play","guardian "+dive+" hp "+guardian.hp+" "+state);
 swimTo(gate);assert.equal(state,"chat");input("ok");input();assert.equal(state,"sea");assert(owned(25+dive));assert.equal(sea.done,dive+1);
 console.log(towns[6+dive],"swim route, seals, boss and reward OK");
}
for(let i=25;i<=27;i++){equipItem(i);assert(equipped(i))}
assert.equal(airMax(),60);assert.equal(lifeBonus(),2);arena();target=dummy(44);battle.mana=0;input("sword");assert(shots.length>=2&&battle.mana>=5);
level(3,6);p.air=.001;let hpBefore=p.hp;input();assert.equal(p.hp,hpBefore-1);assert.equal(p.air,60);
p.air=5;Object.assign(p,vents[0]);input();assert.equal(p.air,60);
console.log("Trident, armour, amulet, air recovery and exhaustion OK");
level(3,6);foes=[];Object.assign(p,point(18,5));let x0=p.x;input();const drift=p.x-x0;assert(drift>0);
devices[0].on=true;input();assert(Math.abs(p.x-x0)<.001);D.wear=-1;input();assert(Math.abs(x0-p.x-2*drift)<.001);
input("right","jump");assert(p.kick>0&&p.v>300);
assert(!unlocked());input("pause");input();input("up");assert.equal(state,"sea");
console.log("Flow reversal, Siren’s Eye resistance, kick, exit lock and return OK");
// The homeland must be traversable with a starter loadout.
D.skills=[];D.stats=[0,0,0,0];D.weapon=0;D.armour=8;D.wear=-1;cleared=0;echoes.clear();recovered.clear();hollowDone=false;
input("home");input();assert.equal(state,"chat");input("ok");input();assert.equal(state,"home");
homeIndex=2;homeEnter();assert.equal(state,"home");
for(homeIndex=0;homeIndex<3;homeIndex++){
 homeEnter();input("ok");input();assert.equal(region,homeIndex+9);
 if(!combatEnabled){foes=[];spikes=[]}
 for(let r of ropes)for(let l of land)assert(!(l.solid&&r.x>l.x&&r.x<l.x+l.w&&r.y<l.y+l.h&&r.end>l.y),"blocked chain "+region+" "+r.x/T+" "+r.y/T);
 assert(!taskMet());
 if(region===9){
 chain(9,17);chain(23,25);chain(36,38);chain(42,46);walkWood(43);input("sword");input();assert(kinReady());
 chain(34,54);chain(26,68);chain(38,76)
 }
 if(region===10){
 chain(15,79);chain(21,71);chain(33,59);chain(24,51);chain(16,39);chain(6,31);chain(11,17);chain(5,9);walkWood(19)
 }
 if(region===11){
 chain(12,21);chain(22,29);chain(14,39);chain(26,47);chain(11,57);chain(4,65);chain(16,75);walkWood(6);
 input("spell0");input();assert.equal(kin.step,0);
 for(let i of [1,0,2,1]){
  for(let t=0;t<800&&(battle.cool[i]>0||battle.mana<runeCost(i));t++)input();
  input("spell"+i);input()
 }
 assert(kinReady());chain(24,83);chain(35,95)
 }
 assert(taskMet());walkWood(44);assert.equal(state,'chat');input("ok");input();
 for(let i=0;i<2100&&guardian.hp>0&&state==="play";i++){
 let dx=guardian.x-p.x;tick(...(dx*p.d<0?[dx>0?"right":"left"]:[]),...(i%180===10?["spell2"]:[]),...(i%60===22?["spell0"]:[]))}
 assert(guardian.hp<=0&&state==="play","boss "+homeIndex+" "+state+" "+guardian.hp);
 walkWood(47);assert.equal(state,'chat');for(let i=0;i<4&&state==="chat";i++){input("ok");input()}
 assert.equal(state,'home');assert.equal(line.done,homeIndex+1);console.log(towns[region<0?9+homeIndex:region],"objective, boss and story OK")
}
arena();target=dummy(47);second=dummy(110);input("runes");input();assert.equal(state,"runes");input("spell1");input();
assert(target.chill>0);let lastHP=target.hp;for(let k=0;k<10;k++)input();input("spell2");input();assert(lastHP-target.hp>=11&&second.hp<60);for(let k=0;k<10;k++)input();battle.fury=100;p.hp=1;input("spell3");input();assert(p.hp>=3&&battle.dawn>0&&battle.fury===0);
console.log("Ice, chain shatter, rune menu and fury OK")
// Optional relics cannot lock an exit, and optional stations can be skipped.
for(let n of [0,1,2,3]){
 level(n);assert.equal(taskMet(),n===2);for(let a of loot)if(questItem(a))a.got=true;
 assert(taskMet());claim=true;assert(unlocked());assert.equal(p.runes,0)
}
for(let [r,steps] of [[0,[1]],[1,[0,1,2]],[2,[1]],[3,[0,2]],[4,[2]],[5,[0]],[6,[]],[7,[2]],[8,[1,2]]]){
 level(3,r);
 for(let k of steps){assert(!taskMet());devices[k].on=true;p.runes++}
 assert(taskMet());assert(!unlocked());claim=true;assert(unlocked())
}
arena();target=dummy(44);input("spell0");assert.equal(shots.filter(s=>s.flame).length,5);
for(let i=0;i<50;i++)input();assert.equal(target.hp,56);
console.log("Alternative gates, optional relics and spear damage cap OK")
})();`,
  ctx,
);
