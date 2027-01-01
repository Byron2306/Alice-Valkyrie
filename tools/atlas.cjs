const fs = require("node:fs"),
  vm = require("node:vm");
const stub = () => {},
  canvas = { getContext: () => ({ scale: stub }), append: stub };
const ctx = {
  console,
  setTimeout: stub,
  onkeydown: null,
  onkeyup: null,
  window: { addEventListener: stub },
  document: {
    querySelector: () => canvas,
    addEventListener: stub,
    createElement: () => ({ style: {} }),
  },
};
// Run from the repository root. Capture collision bodies before the first tick.
const maps = (ctx.maps = []);
vm.runInNewContext(
  fs.readFileSync("game.js", "utf8").split("Promise.all(")[0] +
    `
for(let i=0;i<16;i++){
 level(i===0?3:i<4?i-1:3,Math.max(-1,i-4));
 maps.push({title:i<4?names[stage]:towns[region],sub:crypt.name,west:crypt.west,right:worldW,height:worldH,land,ropes,gate,spawn});
}
})();`,
  ctx,
);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1640 1640" width="1640" height="1640" font-family="sans-serif" fill="#fff2d1">
<title>Alice • Shapes of Midgard — campaign terrain</title>
<rect width="1640" height="1640" fill="#091723"/>
<text x="38" y="54" font-weight="bold" font-size="32">Alice   /   Shapes of Midgard</text>
<g font-size="18"><text x="740" y="52" fill="#8be2cd">Solid terrain</text><text x="900" y="52" fill="#ffcd72">Jump-through</text><text x="1080" y="52" fill="#8aa8cb">Climb</text><text x="1190" y="52">▼ Start</text><text x="1320" y="52" fill="#ff8172">⚑ Exit</text><text x="1510" y="52">R9D</text></g>\n`;
maps.forEach(
  ({ title, sub, west, right, height, land, ropes, gate, spawn }, i) => {
    const scale = Math.min(362 / (right - west), 286 / height);
    const x = (n) => Math.round(192 + (n - (right + west) / 2) * scale);
    const y = (n) => Math.round(215 + (n - height / 2) * scale);
    svg += `<g transform="translate(${32 + (i % 4) * 396} ${86 + Math.floor(i / 4) * 386})">
 <rect width="384" height="372" fill="#122739" rx="9"/>
 <text x="16" y="31" font-size="20" font-weight="bold">${String(i + 1).padStart(2, "0")}   ${title}</text>
 <text x="52" y="55" fill="#aec3ce" font-size="16">${sub}</text>\n`;
    let solids = "",
      lips = "",
      chains = "";
    for (const l of land) {
      if (l.wall || l.y < 0) continue;
      const a = x(l.x),
        b = x(l.x + l.w),
        c = y(l.y),
        d = y(l.y + (l.slope || 0));
      if (l.one) lips += `M${a} ${c}H${b}`;
      else solids += `M${a} ${c}L${b} ${d}V${y(l.y + l.h)}H${a}Z`;
    }
    for (const r of ropes) chains += `M${x(r.x)} ${y(r.y)}V${y(r.end)}`;
    svg += `<path fill="#8be2cd" d="${solids}"/>
 <path stroke="#8aa8cb" stroke-width="1.6" d="${chains}"/>
 <path stroke="#ffcd72" stroke-width="2.3" d="${lips}"/>
 <path d="M${x(spawn.x)} ${y(spawn.y)}l-6 -11h12Z"/>
 <path fill="#ff8172" d="M${x(gate.x)} ${y(gate.y)}v-16h14l-4 4 4 4h-11v8Z"/>
</g>\n`;
  },
);
fs.writeFileSync("docs/r9d-atlas.svg", svg + "</svg>\n");
