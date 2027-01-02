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
      assert.equal(Math.floor(poseAt(strikePhase())/4),weaponType());
    }
  }
}
p.dive=true;
assert.equal(poseAt(strikePhase()),15);
for(let n=0;n<100;n++) burst(5,7,gold,13,true);
assert.equal(fx.length,220);
assert(fx.every(a=>a.duration>0 && a.duration===a.life));
`);
run(`
const roster = new Set();
for (let i=0; i<16; i++) {
  level(i>0 && i<4 ? i-1 : 3, Math.max(-1,i-4));
  assert.equal(opponentRow(guardian),i);
  for (const enemy of foes) {
    const row=opponentRow(enemy);
    assert(Number.isInteger(row) && row>=0 && row<20);
    if (!enemy.boss) roster.add(row);
  }
}
for (const id of [0,1,2,3,4,5,6,7,22,23,24,25]) {
  D.weapon=id;
  p.dive=false;
  const sequence=new Set();
  for(let step=0;step<=100;step++) sequence.add(poseAt(step/100));
  assert.equal(sequence.size,4);
}
assert.equal(opponentPose({}),0);
assert.equal(opponentPose({wind:.3}),1);
assert.equal(opponentPose({cast:{}}),1);
assert.equal(opponentPose({rush:.3}),2);
assert.equal(opponentPose({release:.1}),2);
assert.equal(opponentPose({hurt:.1,rush:.3}),3);
assert.equal(roster.size,20);
console.log("Active regular enemy designs:",roster.size,Array.from(roster));
`);
