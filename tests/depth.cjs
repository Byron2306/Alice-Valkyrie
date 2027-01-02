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
let roomCount = 0, fronts = 0, supports = 0;
assert(!houseView.toString().includes("facades"));
assert(!bearing.toString().includes("facades"));
for (let id = 0; id < 16; id++) {
  level(id > 0 && id < 4 ? id - 1 : 3, Math.max(-1, id - 4));
  assert.equal(chapterIndex(), id);
  roomCount += entrances().length - wards.length + 1;
  for(const f of crypt.structure.frames) {
    if(!exteriorFront(f)) { supports++; continue; }
    fronts++;
    assert(["house", "hall"].includes(f.type));
    if (f.bottom > crypt.top)
      assert(entrances().some(d => Math.abs(d.y - f.bottom) < 15 &&
        d.x >= f.a - 12 && d.x <= f.b + 12));
  }
  const door = entrances()[0];
  const frame = {a:door.x-30, b:door.x+30, bottom:door.y};
  for(const type of ["vault","gallery","root","reef","branch"])
    assert(!exteriorFront({...frame,type}));
  assert(!exteriorFront({...frame,type:"house",bottom:worldH+100}));
}
assert(fronts && supports);
console.log({roomCount, fronts, supports});
`);
