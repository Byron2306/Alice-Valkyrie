const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const source = fs.readFileSync("game.js", "utf8").split("Promise.all(")[0];
const noop = () => {},
  canvas = { getContext: () => ({ scale: noop }), append: noop };
for (const alternative of [1, 2]) {
  const storage = new Map([
    [
      "alice-continent-1",
      JSON.stringify({
        stats: [0, 0, 0, 0],
        coin: 71,
        done: 3,
        jobs: [2, 2, 2],
        ember: { story: true, done: 3, ore: [1, 2, 3], mail: [], edges: [] },
        line: { story: true, done: 3 },
        sea: { story: true, done: 3 },
      }),
    ],
  ]);
  const ctx = {
    assert,
    alternative,
    console,
    setTimeout: noop,
    onkeydown: null,
    onkeyup: null,
    localStorage: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
    },
    hasFile: (f) => fs.existsSync(f),
    window: { addEventListener: noop },
    document: {
      querySelector: () => canvas,
      addEventListener: noop,
      createElement: () => ({ style: {} }),
    },
  };
  vm.runInNewContext(
    source +
      `
 assert.equal(D.coin,71);
 assert.equal(D.bonds.length,0);
 for(const [name,rows] of Object.entries(recordings)){
   assert(hasFile("audio/voices/"+name+".mp3"),name);
   let prev=0;
   for(const [a,b,words] of rows){assert(a>=prev&&b>a&&words.length,name);prev=b}
 }
 for(const words of [...briefs,...side.flatMap(s=>s.slice(2)),...sites.flatMap(s=>[s[5],s[7]]),...prologues,...ends,...taunts,...diveLines,...returns,...replies,...kinThreat,...kinIntro.map(k=>k[2]),...kinEnd.map(k=>k[2])])assert(spokenPart(words),words);
 for(let i=0;i<6;i++)for(let j=0;j<cast[i][1].length;j++)assert(lineFor(keyOf(i,j))[3]);
 function input(k){tap.add(k);update(STEP);tap.clear()}
 overworld();input("camp");assert.equal(state,"camp");sit(1);answer();assert(!D.bonds[1]);
 hollowDone=true;
 for(let i=0;i<6;i++){
   sit(i);assert(speech);if(alternative===2)input("right");input("ok");
   assert.equal(D.bonds[i],alternative);assert(speech);
   input("left");input("ok");assert.equal(D.bonds[i],alternative);
 }
 input("pause");assert.equal(state,"map");assert(!speech);
 level(3,0);assert.equal(pip.aid,alternative===1?2:1);
 assert.equal(battle.fury,alternative===1?10:15);
 assert.equal(battle.mana,alternative===1?125:100);
 time=6;banter();assert.equal(speech.line,cue(alternative===1?"feathers/6":"feathers/5")[2]);
 assert.equal(pendingLines.length,1);silence();banter();assert(!speech);
 dive=0;diveFromBell();assert.equal(dialog.i,20);assert(speech);input("pause");assert(!speech);
 })();`,
    ctx,
  );
  vm.runInNewContext(
    source +
      "assert.equal(D.coin,71);assert.equal(D.bonds.length,6);assert(D.bonds.every(v=>v===alternative));})();",
    ctx,
  );
}
console.log(
  "Voice coverage, old saves, both bond paths, reload, banter and skip OK",
);
