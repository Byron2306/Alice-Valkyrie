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
  for (let id = 0; id < 36; id++) {
    assert.deepEqual([0,1,2,3].map(k=>citizenPose(id,"walk",k/7)),[1,0,2,0]);
    assert.equal(citizenPose(id,"talk",0), id === 26 ? 0 : 3);
    assert.equal(citizenPose(id,"idle",1),0);
  }
  assert.equal(citizenPose(26,"shoot",0),3);
  D.rescues = Array.from({length:16},(_,i)=>i);
  assert.deepEqual(hosts.flatMap((_,i)=>returned(i)),D.rescues);
  level(3);
  state="play";
  silence();
  caches=[];
  p.ground={x:p.x-60,w:120};
  p.v=p.u=p.cut=0;
  p.rope=null;
  p.hp=maxHP();
  for(let k=0;k<300;k++) pipUpdate(STEP);
  assert.equal(pipMode(),"hop");
  p.ground.w=65;
  pipUpdate(STEP);
  assert.equal(pipMode(),"hover");
  p.v=100;
  assert.equal(pipMode(),"flight");
  speech={role:4};
  assert.equal(pipMode(),"talk");
  pip.aid=1;
  p.hp=2;
  pipUpdate(STEP);
  assert.equal(pipMode(),"heal");
  assert.ok(p.hp>2);
  assert.equal(pip.aid,0);
`);
