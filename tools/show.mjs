// Prints a layout as text. Usage: node tools/show.mjs barn-coke
import { grid } from "./check.mjs";
import { plan } from "./plans.mjs";
import { LAYOUTS } from "./layouts.mjs";
import { place } from "./rows.mjs";
const CH = { pot: "P", air: "P", bed: "B", dry: "D", heat: "H", cool: "C", chem: "c", oven: "o", cauldron: "K", mixer: "M", pack: "X", press: "b", rack: "r", mrack: "r", srack: "r", closet: "R", trash: "t", locker: "l", spawn: "S", sleep: "z" };
for (const id of process.argv.slice(2)) {
  const items = place(id, LAYOUTS[id]), { property } = plan(id);
  for (const floor of new Set(items.map((i) => i.floor || 0))) {
    const g = grid(property, floor), m = g.rows.map((r) => [...r.padEnd(g.W)].map((c) => (c === "." ? "·" : c)));
    for (const i of items) if ((i.floor || 0) === floor) for (let y = i.y; y < i.y + i.h; y++) for (let x = i.x; x < i.x + i.w; x++) m[y][x] = CH[i.t];
    console.log(`\n${id}${floor ? ", upstairs" : ""}\n${m.map((r) => r.join("")).join("\n")}`);
  }
}
