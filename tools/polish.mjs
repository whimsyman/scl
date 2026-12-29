// After solving: moves the finished and jar racks to the closest spot to packaging that keeps every rule and doesn't cost output.
import fs from "node:fs";
import { plan, IDS } from "./plans.mjs";
import { grid, checkFloor } from "./check.mjs";
import { simulate, distances } from "./sim.mjs";
import { ITEMS } from "../lib/game.js";

const file = new URL("./solved.json", import.meta.url), solved = JSON.parse(fs.readFileSync(file)), only = new RegExp(process.argv[2] || ".");
for (const id of IDS.filter((i) => only.test(i))) {
  const P = plan(id); if (!solved[id] || !P.items.some((i) => i.k === "pack")) continue;
  const pos = Object.fromEntries(solved[id].items.map((i) => [i.k, i])), items = P.items.map((i) => ({ ...i, ...pos[i.k] })), g = grid(P.property), note = [];
  const last = P.steps.length - 1, base = simulate(P, items, last).units, pack = items.find((i) => i.k === "pack");
  for (const k of ["fin", "jars"]) {
    const it = items.find((i) => i.k === k), illegal = checkFloor(P.property, items).some((e) => e.startsWith(k + " ")), far = illegal ? 99 : distances(P.property, items)("pack", k); if (far <= 5) continue;
    const { w: W, d: D } = ITEMS[it.t], old = { x: it.x, y: it.y, w: it.w, h: it.h, side: it.side }, taken = new Set();
    for (const o of items) if (o !== it && !o.floor) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) taken.add(y * g.W + x);
    const spots = [];
    for (let side = 0; side < 4; side++) { const w = side > 1 ? D : W, h = side > 1 ? W : D; for (let y = 1; y + h < g.H; y++) spot: for (let x = 1; x + w < g.W; x++) { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (!g.build[b * g.W + a] || taken.has(b * g.W + a)) continue spot; spots.push({ x, y, w, h, side, near: Math.abs(x + w / 2 - pack.x - pack.w / 2) + Math.abs(y + h / 2 - pack.y - pack.h / 2) }); } }
    spots.sort((a, b) => a.near - b.near);
    let best = null, tried = 0;
    for (const s of spots) {
      if (s.near > (best ? best.near + 3 : far) || tried > 400) break;
      Object.assign(it, { x: s.x, y: s.y, w: s.w, h: s.h, side: s.side }); tried++;
      if (P.steps.some((_, n) => checkFloor(P.property, items.filter((i) => i.step <= n + 1)).length)) continue;
      const d = distances(P.property, items)("pack", k); if (d < (best?.d ?? far) && simulate(P, items, last).units >= base) best = { ...s, d };
    }
    const to = best || old; Object.assign(it, { x: to.x, y: to.y, w: to.w, h: to.h, side: to.side }); Object.assign(pos[k], { x: to.x, y: to.y, w: to.w, h: to.h, side: to.side });
    note.push(`${k} ${illegal ? "illegal" : far} > ${best ? best.d : far}`);
  }
  if (note.length) console.log(id.padEnd(24), note.join(", "));
}
fs.writeFileSync(file, JSON.stringify(solved));
