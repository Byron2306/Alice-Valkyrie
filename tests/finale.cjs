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
  function key(k) {
    tap.add(k); update(STEP); tap.clear();
  }
  line.story=true;
  homelandMap();
  key("ferry");
  assert.equal(state,"home");
  line.done=3;
  key("ferry");
  assert.equal(state,"finale");
  key("ok");
  function read() {
    for(let k=0;k<150 && finalRun.mode==="story";k++) key("ok");
  }
  read();
  assert.equal(finalRun.mode,"trial");
  key("pause");key("ok");
  for (let i=1;i<nave.length;i++) {
    const [x,y,w] = nave[i];
    const aim = x+w/2;
    key("jump");
    for (let n=0;n<160 && finalRun.mode==="trial";n++) {
      down.clear();
      if(abs(aim-p.x)>2) down.add(aim>p.x?"right":"left");
      update(STEP);
      if(p.ground) break;
    }
    down.clear();
    assert.equal(p.y,y,"landing "+i);
    for(let n=0;n<65 && abs(aim-p.x)>2 && finalRun.mode==="trial";n++){
      down.add(aim>p.x?"right":"left");update(STEP);down.clear();
    }
  }
  assert.equal(logbook.mark,1);
  read();
  lastHurt();
  assert.equal(p.hp,maxHP()-1);
  down.add("shot");
  for(let n=0;n<3000 && finalRun.mode==="trial";n++){
    if(finalRun.bolts.some(b=>abs(p.x-b.x)<56) && p.ground) tap.add("jump");
    if(!finalRun.pulse) tap.add("restart");
    update(STEP);tap.clear();
  }
  down.clear();
  assert.equal(logbook.mark,2);
  assert.equal(finalRun.round,2);
  read();
  lastSelect(2);
  assert.equal(finalRun.mode,"choice");
  D.bonds=[1,2,1];
  D.rescues=[0,1,2,3,4,5,6,7];
  for(let i=0;i<3;i++){
    lastSelect(i);read();
    assert.equal(finalRun.mode,"credits");
    key("ok");key("ok");read();
  }
  assert.deepEqual(logbook.seen,[0,1,2]);
  key("pause");lastSelect(2);lastSelect(1);read();
  assert.equal(logbook.last,2);
  key("ok");lastSelect(3);
  assert.equal(state,"home");
`);
run(`
  assert.equal(logbook.mark,2);
  assert.deepEqual(logbook.seen,[0,1,2]);
`);
run(`
  line.story=true;
  homelandMap();
  lastGate();
  finalTap(240,130);
  assert.equal(finalRun.scene,"open");
  finalTrial(1);
  p.x=460;
  for(let n=0;n<245;n++) update(STEP);
  assert.ok(finalRun.bolts[0].v>0);
  p.inv=0;p.hp=1;
  lastHurt();
  assert.equal(finalRun.mode,"lost");
  finalTap(240,97);
  assert.equal(finalRun.mode,"trial");
  assert.equal(p.hp,maxHP());
  assert.equal(logbook.mark,2);
  finalMenu("pause");
  finalTap(240,162);
  assert.equal(state,"home");
`);
