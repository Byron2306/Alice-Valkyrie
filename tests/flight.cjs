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
  function key(k){tap.add(k);update(STEP);tap.clear()}
  assert.equal(returningPlayer(),false);
  key("down");key("right");assert.equal(D.difficulty,2);
  key("left");assert.equal(D.difficulty,1);
  key("down");key("ok");assert.equal(state,"guide");
  key("left");assert.equal(manualPage,2);
  key("pause");assert.equal(state,"title");
  key("voice");key("pause");assert.equal(state,"title");
  assert(!localStorage.getItem("alice-knocks"));
  key("pause");key("ok");
  for(let i=0;i<4;i++){
    assert.equal(state,"intro");assert.equal(speech.id,i);
    progressVoice(speech.b-speech.a+.25);
  }
  assert(replyDue);key("ok");
  assert(learning());assert.equal(state,"play");assert.equal(speech.id,4);
  key("pause");key(binding.F1);assert.equal(state,"guide");
  key("ok");assert.equal(state,"pause");key("ok");
  key("chart");assert(mastered.has("map"));key("chart");
  assert(!hasBeacon());
  Object.assign(p,{x:beacons[0].x,y:beacons[0].y,ground:null});
  update(STEP);assert(hasBeacon());
  const horn=loot.find(questItem);
  horn.got=true;
  p.x=gate.x-100;p.y=gate.y;meet();
  assert(guardian.active);
  for(let i=0;i<8&&state==="encounter";i++)key("ok");
  state="dead";key("ok");
  assert.equal(p.x,beacons[0].x);assert.equal(p.hp,maxHP());
  assert(!guardian.active);assert(taskMet());assert(!foes.includes(guardian));
  Object.assign(p,doors[4]);key("up");
  assert.equal(state,"encounter");assert.equal(foes.filter(f=>f===guardian).length,1);
  for(let i=0;i<8&&state==="encounter";i++)key("ok");
  for(let i=0;i<6&&guardian.hp>0;i++){bossTurn(guardian,STEP);damage(guardian,3);}
  assert(drop);
  state="dead";key("ok");assert(drop);
  Object.assign(p,doors[4]);key("up");assert.equal(state,"play");
  p.x=gate.x;p.y=gate.y;update(STEP);assert.equal(state,"win");
  key("ok");assert.equal(state,"map");key("voice");key("pause");
  assert.equal(state,"map");assert(hasRelic(3));
`);
run(`
  assert(returningPlayer());
  tap.add("ok");update(STEP);assert.equal(state,"roads");
`);
