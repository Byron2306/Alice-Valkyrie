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
function key(k){tap.add(k);update(STEP);tap.clear()}
finishIntro();assert.equal(state,"roads");assert.equal(fair(),0);assert.equal(D.level,4);assert.equal(discount(0),30);
key("camp");assert.equal(state,"camp");key("pause");assert.equal(state,"roads");
key("ok");key("ok");assert.equal(state,"board");key("ok");assert.equal(civic.jobs[0],0);
key("pause");worldTap(30,120);for(let j=0;j<100;j++)update(STEP);worldTap(40,120);
assert.equal(state,"market");key("ok");assert(!charter(0,0));
D.coin=2000;
for(let i=0;i<5;i++){
 portIndex=i;
 for(shopRow=0;shopRow<2;shopRow++){
  trade();assert(charter(i,shopRow));let cash=D.coin;trade();assert.equal(cash,D.coin);
 }
 shopRow=2;trade();assert.equal(E.ore[0],1);
}
crossing();assert.equal(fair(),1);assert.equal(E.ore[2],1);trade();assert.equal(E.ore[1],1);
assert.equal(airMax(),45);assert.equal(maxHP(),6);assert.equal(spiritMax(),115);
level(3);assert.equal(pip.aid,3);assert.equal(battle.fury,22);
loot=Array.from({length:6},()=>({k:"star",x:p.x,y:p.y-16}));move(STEP);assert(jobReady(0));
portIndex=0;visitBoard();signOrder();const money=D.coin;signOrder();assert.equal(D.coin,money);
level(3,0);damage(foes[0],100);assert.equal(civic.jobs[0],0);
level(3);for(let e of foes.slice(0,3))damage(e,100);assert(jobReady(0));
visitBoard();signOrder();signOrder();assert.equal(orderType(0),2);assert.equal(townRank(0),2);
portIndex=1;visitBoard();assert(jobReady(0));portIndex=0;visitBoard();signOrder();signOrder();assert.equal(orderType(0),3);
level(3);damage(guardian,100);assert(jobReady(0));visitBoard();signOrder();assert.equal(orderType(0),0);signOrder();
for(let i=0;i<5;i++){
 portIndex=i;toRegion();if(state==="chat")key("ok");assert.equal(state,travelScreens[i]);
 worldTap(150,60);assert.equal(state,"roads");assert.equal(portIndex,i);
}
`);
run(`
assert.equal(civic.jobs[0],0);assert.equal(civic.rep[0],4);assert.equal(civic.day,1);
assert.equal(civic.goods.length,10);assert.equal(D.bonds[0],1);assert.equal(civic.lastOre,1);
`);
console.log(
  "Five Shores travel, touch, old saves, orders, repeat payouts, markets, stock, bonuses and reload OK",
);
