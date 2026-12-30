// Turns the drawn layouts into data/setups.js. Usage: node tools/build.mjs
import fs from "node:fs";
import { IDS, RECIPES, SEEDS } from "./plans.mjs";
import { room, active } from "./room.mjs";
import { simulate } from "./sim.mjs";
import { ROUTES } from "./routes.mjs";
import { checkFloor, checkStaff, looseLockers } from "./check.mjs";
import { ITEMS, ROLES, HIRE_MORE, SUPPLIES, JAR, GOODS, buyable } from "../lib/game.js";
import { mix, INGREDIENTS } from "../lib/mix.js";

const cost = (name) => (GOODS[name] || INGREDIENTS[name]).price;
const LIGHTS = 240; // a suspension rack and a full spectrum light over every pot
const SLOW = { b: "Botanists", c: "Chemists", h: "Handlers" };
// How much each cauldron makes next to the others, only kept when it isn't the same for all of them.
const uneven = (o) => { const v = Object.entries(o).map(([k, n]) => [k, +n.toFixed(1)]); return v.some((x) => x[1] !== v[0][1]) ? Object.fromEntries(v) : undefined; };

// When the plants outrun the mixers by a tenth or more: what they could make, and how many botanists are already enough.
function spare(p, items, s, r) {
  const grows = p.workers.filter((w) => w.role === "botanist" && w.step <= s + 1), caps = ["Growing", "Drying", ...grows.map((w) => w.id)].map((k) => r.caps[k]).filter(Boolean), could = Math.floor(Math.min(...caps) * 0.95);
  if (r.limit !== "Mixing" || !grows.length || could < r.units * 1.1 || !items.some((i) => i.holds === "raw" && i.step <= s + 1)) return;
  const crew = grows.findIndex((_, n) => {
    const off = grows.slice(n + 1), gone = off.flatMap((w) => w.stations), rest = p.workers.filter((w) => !off.includes(w)).map((w) => ({ ...w, routes: w.routes?.filter((q) => !gone.includes(q.to)) }));
    return simulate({ ...p, workers: rest }, items.filter((i) => !gone.includes(i.k)), s).units >= r.units;
  }) + 1;
  return { could, crew: crew < grows.length ? crew : undefined };
}

const out = [], open = [];
for (const id of IDS) {
  const { p, items, days } = room(id);
  // The mix line gets its product from your other rooms, so plain weed counts as a cost at its own price.
  const sup = SUPPLIES[p.product], grown = (rank) => (p.kind === "line" ? mix(p.product, []).price : Object.entries(sup.use).reduce((a, [name, n]) => a + n * cost(buyable(name, rank)), 0) / sup.per);
  const steps = p.steps.map((_, s) => {
    const here = items.filter((i) => i.step <= s + 1), on = (k) => here.some((i) => i.k === k), crew = p.workers.filter((w) => w.step <= s + 1);
    const errors = [...checkFloor(p.property, here), ...looseLockers(p.property, here), ...checkStaff(p.property, here, crew.map((w) => ({ ...w, stations: w.stations.filter(on), routes: active(w, s + 1) })))];
    if (errors.length) throw Error(`${id} step ${s + 1}: ${errors.join("; ")}`);
    const r = days[s], m = mix(p.product, p.recipes[s]), brick = here.some((i) => i.to?.[s] === "press");
    const wages = crew.reduce((a, w) => a + ROLES[w.role].pay, 0), hire = crew.reduce((a, w, i) => a + ROLES[w.role].fee + Math.min(HIRE_MORE.most, HIRE_MORE.each * i), 0);
    const gear = here.filter((i) => !i.own).reduce((a, i) => a + ITEMS[i.t].price + (["pot", "air"].includes(i.t) ? LIGHTS : 0), 0);
    return { rank: p.ranks[s], recipe: p.recipes[s], units: r.units, price: m.price, wages, hire, gear, brick: brick || undefined, supplies: Math.round(r.units * (grown(p.ranks[s]) + m.cost + (brick ? 0 : cost("Jar") / JAR.size))), sales: r.units * m.price, limit: SLOW[r.limit.replace(/\d$/, "")] || r.limit, busy: r.usage, spare: spare(p, items, s, r), runs: crew.length ? undefined : r.runs, leaves: uneven(r.leaves), temps: s === p.steps.length - 1 ? r.temps : undefined };
  });
  if (p.workers.filter((w) => w.role === "handler").length > 1 && !ROUTES[id]) open.push(id);
  const clean = (l) => (l && l.every((x) => x === l[0]) ? l[0] : l);
  out.push({
    id, property: p.property, product: p.product, kind: p.kind === p.product ? undefined : p.kind, note: p.note, hand: p.workers.length === 0, handPack: !!p.config.handPack, handCook: !!p.config.handCook, steps,
    items: items.map((i) => ({ k: i.k, t: i.t, name: i.name, short: i.short, step: i.step, x: i.x, y: i.y, w: i.w, h: i.h, side: i.side, floor: i.floor || undefined, to: clean(i.to), ing: i.ing && clean(i.ing), holds: i.holds, keep: i.keep, owner: i.owner, own: i.own, note: i.note })),
    workers: p.workers.map((w) => ({ id: w.id, role: w.role, step: w.step, stations: w.stations, supplies: w.supplies, routes: w.routes })),
  });
}
const js = "// Made by tools/build.mjs. Change tools/plans.mjs or tools/layouts.mjs and run it again instead of editing this file.\n" +
  "export const BEST = " + JSON.stringify(RECIPES) + ";\n" +
  "export const SEEDS = " + JSON.stringify(SEEDS) + ";\n" +
  "export const SETUPS = [\n" + out.map((s) => JSON.stringify(s)).join(",\n") + "\n];\n";
fs.writeFileSync(new URL("../data/setups.js", import.meta.url), js);
for (const s of out) console.log(s.id.padEnd(24), s.steps.map((q) => `${q.units}/day $${q.price} net $${q.sales - q.supplies - q.wages} (${q.limit})`).join(" > "));
console.log(out.length, "setups,", Math.round(js.length / 1024), "KB");
if (open.length) console.log("Routes not fixed yet in tools/routes.mjs:", open.join(", "));
