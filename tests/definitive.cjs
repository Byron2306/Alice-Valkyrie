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
  state="play";
  for(let i=0;i<12;i++){
    region=i;
    assert.equal(scoreForScene(),"score/"+Math.floor(i/3));
  }
  region=-1;
  book();
  browse(1);
  assert(!speech);
  for(let i=0;i<8;i++){
    recovered.add(i);
    browse(i ? 1 : 0);
    assert.equal(speech.line,recordings.book1[i][2]);
    assert.equal(pendingLines.length,1);
  }
  for(let i of order){
    echoes.add(i);
    browse(1);
    assert.equal(speech.line,recordings.book0[i][2]);
    assert(!pendingLines.length);
  }
  book();
  assert(!speech);
  line.story=true;
  line.done=3;
  homelandMap();
  lastGate();
  D.rescues=[0,1,2,3,4,5,6,7];
  for(let scene of ["open","challenge","glass",0,1,2]){
    turnPage(scene);
    assert.equal(scoreForScene(),scene==="challenge"?"score/5":"score/4");
    for(let i=0;i<finalScenes[scene].length;i++){
      assert.equal(speech.id,101);
      assert(speech.b>speech.a);
      turnLeaf();
    }
  }
  for(let i=0;i<16;i++){
    D.rescues[0]=i;
    assert(lastCues[pageCues(2,1)[1]]);
  }
`);
