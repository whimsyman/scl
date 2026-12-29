// Prints a solved layout as text. Usage: node tools/show.mjs barn-coke
import fs from "node:fs";
import { grid } from "./check.mjs";
import { plan } from "./plans.mjs";
const all = JSON.parse(fs.readFileSync(new URL("./solved.json", import.meta.url)));
const CH = { pot: "P", bed: "B", dry: "D", heat: "H", cool: "C", chem: "c", oven: "o", cauldron: "K", mixer: "M", pack: "X", rack: "r", mrack: "r", srack: "r", closet: "R", trash: "t", locker: "l", spawn: "S", sleep: "z" };
for (const id of process.argv.slice(2)) {
  const { items } = all[id], p = plan(id), g = grid(p.property);
  const m = g.rows.map((r) => [...r.padEnd(g.W)].map((c) => (c === "." ? "·" : c)));
  for (const i of items) if (!i.floor) for (let y = i.y; y < i.y + i.h; y++) for (let x = i.x; x < i.x + i.w; x++) m[y][x] = CH[i.t];
  console.log("\n" + id + "\n" + m.map((r) => r.join("")).join("\n"));
}
