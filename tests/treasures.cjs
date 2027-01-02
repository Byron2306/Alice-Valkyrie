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
storage.clear();
run(`
  const ids=new Set();
  for(let id=0;id<16;id++){
    const enter=()=>level(id>3?3:order[id],id>3?id-4:-1);
    enter();
    const chests=loot.filter(a=>a.k==="secret");
    assert.deepEqual(chests.map(a=>a.id).sort(),treasureKeys(id).sort());
    for(const a of chests){
      assert(!ids.has(a.id));
      ids.add(a.id);
      const money=D.coin,stock=E.ore.reduce((a,b)=>a+b);
      openTreasure(a);openTreasure(a);
      assert.equal(D.coin,money+(a.note?35:25));
      assert.equal(E.ore.reduce((a,b)=>a+b),stock+1);
    }
    enter();
    assert(!loot.some(a=>a.k==="secret"));
  }
  console.log(ids.size,"unique chests verified across all levels");
  sheet();skillTap(345,22);assert.equal(tab,4);
  makeLegacy();assert(!hasLegacy(0));
  screenFrom="map";
  for(row=0;row<5;row++){
    const [, , ,gold,ore]=legacies[row],money=D.coin,before=E.ore.slice();
    assert.equal(legacyStatus(row),"");
    sheetAction();sheetAction();
    assert(hasLegacy(row));
    assert.equal(D.coin,money-gold);
    assert.deepEqual(E.ore,before.map((v,i)=>v-ore[i]));
  }
`);
run(`
  assert.equal(D.legacies.length,5);
  level(3);assert.equal(battle.fury,15);
  down.add("shot");move(STEP);assert.equal(p.bolt,0.52*.85);
  battle.perfect=1;battle.mana=0;guardHit();guardHit();assert.equal(battle.mana,20);
  battle.mana=100;invoke(0);assert.equal(battle.cool[0],spells[0][4]*.88);
  forgeOpen();E.done=1;E.ore=[4,1,1];forgeStart();
  assert.deepEqual(price(0),[4,1,1]);
  for(let i=0;i<3;i++){furnace.phase=Math.acos(1-2*sweet());hammer()}
  assert.deepEqual(E.ore,[1,0,0]);assert(owned(22));
  recipe=5;supply=1;swap=true;const cash=D.coin;
  forgeStart();assert.equal(E.ore[1],0);
  E.ore[2]=3;forgeStart();assert.deepEqual(E.ore,[1,1,0]);assert.equal(D.coin,cash);
`);
storage.clear();
run(`
  level(3,3);const a=veins[0];
  Object.assign(p,{x:a.x,y:a.y,cut:.2});eastTick();
  assert(a.mined);level(3,3);assert(veins[0].mined);
  assert(fieldPay("test",5,4,1));assert(!fieldPay("test",5,4,1));
  crossing();level(3,3);assert(!veins[0].mined);assert(fieldPay("test",5,4,1));
  for(let i=0;i<5;i++)assert(goodsPrice(i,2)<12);
  state="continent";sheet(true);D.coin=200;
  const paid=smithPrice(shopList[0]);sheetAction();assert.equal(D.coin,200-paid);
  earn(10000,0);assert.equal(D.level,16);assert.equal(D.xp,0);
  assert.equal(D.points,16);assert.equal(freeSkills(),18);
`);
storage.set("alice-continent-1",JSON.stringify({stats:[0,0,0,0],level:12,xp:42,coin:90,chests:["wing-0-Apple loft","loft-0-0"]}));
run(`
  assert.equal(D.level,12);assert.equal(D.xp,42);assert.equal(D.coin,90);
  assert.deepEqual(finds(0),[1,3]);assert(!hasLegacy(0));
  level(3);assert.equal(loot.filter(a=>a.k==="secret").length,2);
`);
