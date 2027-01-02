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
level(3,3);
for (const id of [0,1,2,3,4,5,6,7,22,23,24,25]) {
  D.weapon=id;
  for (p.combo=0;p.combo<3;p.combo++) {
    const duration=(p.combo===2?.32:.225)+([2,6].includes(id)?.11:0);
    assert.equal(cutTime(),duration);
    for(let k=0;k<=60;k++) {
      p.cut=duration*(1-k/60);
      assert(Math.abs(strikePhase()-k/60)<1e-6);
      assert(grips[poseAt(strikePhase())]);
    }
  }
}
p.dive=true;
assert.equal(poseAt(strikePhase()),15);
for(let n=0;n<100;n++) burst(5,7,gold,13,true);
assert.equal(fx.length,220);
assert(fx.every(a=>a.duration>0 && a.duration===a.life));
`);
