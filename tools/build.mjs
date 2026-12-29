// Turns the solved positions into data/setups.js. Usage: node tools/build.mjs
import fs from "node:fs";
import { plan, IDS, RECIPES } from "./plans.mjs";
import { simulate } from "./sim.mjs";
import { checkFloor, checkStaff } from "./check.mjs";
import { ITEMS, ROLES } from "../lib/game.js";
import { mix } from "../lib/mix.js";

const solved = JSON.parse(fs.readFileSync(new URL("./solved.json", import.meta.url)));
// Supplies per finished unit. Prices from the builder data and the wiki.
export const SUPPLIES = {
  weed: { per: 12, use: { "Granddaddy Purple Seed": [1, 45, "granddaddypurpleseed"], "Extra Long-Life Soil": [1 / 3, 60, "extralonglifesoil"], Fertilizer: [1, 30, "fertilizer"] } },
  shroom: { per: 16, use: { "Spore Syringe": [1, 120, "sporesyringe"], "Grain Bag": [1, 20, "grainbag"], "Mushroom Substrate": [1, 60, "mushroomsubstrate"], Fertilizer: [1, 30, "fertilizer"] } },
  meth: { per: 10, use: { Acid: [1, 40, "acid"], Phosphorus: [1, 40, "phosphorus"], Pseudo: [1, 80, "pseudo"] } },
  coke: { per: 6, use: { "Coca Seed": [1, 150, "cocaseed"], "Extra Long-Life Soil": [1 / 3, 60, "extralonglifesoil"], Fertilizer: [1, 30, "fertilizer"], Gasoline: [0.6, 5, "gasoline"] } },
};
export const JAR = { size: 5, price: 3 };

// Rough output of a hand-run room: the same sums without a crew.
const out = [];
for (const id of IDS) {
  const S = solved[id]; if (!S) { console.log("skipped (no layout yet):", id); continue; }
  const p = plan(id), at = Object.fromEntries(S.items.map((i) => [i.k, i]));
  const items = p.items.map((i) => { const a = at[i.k]; if (!a) throw Error(`${id}: ${i.k} has no position, solve it again`); return { ...i, t: a.t, x: a.x, y: a.y, w: a.w, h: a.h, side: a.side, floor: a.floor || 0, bay: a.bay }; });
  // The mix line buys its product from your other rooms, so plain weed counts as a cost at its own price.
  const sup = SUPPLIES[p.product], unitCost = p.kind === "line" ? mix(p.product, []).price + JAR.price / JAR.size : Object.values(sup.use).reduce((a, [n, c]) => a + n * c, 0) / sup.per + JAR.price / JAR.size;
  const steps = p.steps.map((_, s) => {
    const errors = [...checkFloor(p.property, items.filter((i) => i.step <= s + 1)), ...checkStaff(p.property, items.filter((i) => i.step <= s + 1), p.workers.filter((w) => w.step <= s + 1).map((w) => ({ ...w, stations: w.stations.filter((k) => at[k].step <= s + 1 && items.find((i) => i.k === k).step <= s + 1), routes: (w.routes || []).filter((r) => r.step <= s + 1 && !(r.until < s + 1)) })))];
    if (errors.length) throw Error(`${id} step ${s + 1}: ${errors.join("; ")}`);
    const r = simulate(p, items, s), m = mix(p.product, p.recipes[s]), crew = p.workers.filter((w) => w.step <= s + 1), here = items.filter((i) => i.step <= s + 1);
    const wages = crew.reduce((a, w) => a + ROLES[w.role].pay, 0), hire = crew.reduce((a, w, i) => a + ROLES[w.role].fee + 100 * i, 0);
    const gear = here.reduce((a, i) => a + ITEMS[i.t].price + (i.t === "pot" ? 240 : 0), 0);
    const names = { b: "Growing and drying", c: "Chemists", h: "Handlers" };
    return { rank: p.ranks[s], recipe: p.recipes[s], units: r.units, price: m.price, wages, hire, gear, supplies: Math.round(r.units * (unitCost + m.cost)), sales: r.units * m.price, limit: /^[bch]\d$/.test(r.limit) ? names[r.limit[0]] : r.limit, busy: r.usage, temps: s === p.steps.length - 1 ? r.temps : undefined };
  });
  const clean = (l) => (l && l.every((x) => x === l[0]) ? l[0] : l);
  out.push({
    id, property: p.property, product: p.product, kind: p.kind === p.product ? undefined : p.kind, hand: p.workers.length === 0, handPack: !!p.config.handPack, handCook: !!p.config.handCook, steps,
    items: items.map((i) => ({ k: i.k, t: i.t, name: i.name, short: i.short, step: i.step, x: i.x, y: i.y, w: i.w, h: i.h, side: i.side, floor: i.floor || undefined, to: clean(i.to), ing: i.ing && clean(i.ing), holds: i.holds, owner: i.owner, note: i.note })),
    workers: p.workers.map((w) => ({ id: w.id, role: w.role, step: w.step, stations: w.stations, supplies: w.supplies, routes: w.routes })),
  });
}
const js = "// Made by tools/build.mjs. Change tools/plans.mjs and run it again instead of editing this file.\n" +
  "export const SUPPLIES = " + JSON.stringify(SUPPLIES) + ";\nexport const JAR = " + JSON.stringify(JAR) + ";\nexport const BEST = " + JSON.stringify(RECIPES) + ";\n" +
  "export const SETUPS = [\n" + out.map((s) => JSON.stringify(s)).join(",\n") + "\n];\n";
fs.mkdirSync(new URL("../data/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../data/setups.js", import.meta.url), js);
for (const s of out) console.log(s.id.padEnd(24), s.steps.map((q) => `${q.units}/day $${q.price} net $${q.sales - q.supplies - q.wages} (${q.limit})`).join(" > "));
console.log(out.length, "setups,", Math.round(js.length / 1024), "KB");
