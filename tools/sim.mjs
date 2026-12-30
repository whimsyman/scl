// Estimates one in-game day. Growth, cook, mix, press and walking times are read from the game's own files (0.4.9).
// Workers have 21 hours (07:00 to 04:00). Machines that are running go on through the night, plants don't.
import { PROPERTIES } from "../lib/properties.js";
import { grid, solidMap, stands, reach } from "./check.mjs";

const SHIFT = 1260, SPEED = 2.4; // minutes, and tiles a minute: workers walk 1.2 metres a second, a tile is half a metre
export const YIELD = { weed: 12, coke: 12, shroom: 16 };
const GROW_H = { weed: 9 / 1.55, coke: 36 / 1.55, shroom: 18 };
// Hours a plant lasts between waterings, and how much an air pot speeds it up.
const WATER_H = { pot: 7.3, air: 3.7, bed: 6.5 }, POT_SPEED = { air: 1.15 };
const PRESS = 16.5, JAR = 3; // minutes a handler needs for one brick of 20 or one jar of 5
// What one machine makes in a day when a worker runs it. A batch that ends at night waits until morning.
const DAY = { chem: 29, cauldron: 37, oven: 37 }, HAND = { chem: 30, cauldron: 40, oven: 40, mixer: 480 };
const PLANTS = ["pot", "air", "bed"];
const R2 = 64; // AC reach squared, in tiles: 4 metres, two tiles each

// base is how warm the room is without any AC units.
export const ROOM = 20, roomTemp = (property) => PROPERTIES[property].temp ?? ROOM;
export function temperature(item, items, base = ROOM) {
  const cells = []; for (let y = 0; y < item.h; y++) for (let x = 0; x < item.w; x++) cells.push([item.x + x + 0.5, item.y + y + 0.5]);
  const acs = items.filter((i) => (i.t === "heat" || i.t === "cool") && (i.floor || 0) === (item.floor || 0));
  let sum = 0;
  for (const [cx, cy] of cells) {
    let w = 0, t = 0;
    for (const a of acs) { const k = Math.max(0, 1 - ((a.x + 1 - cx) ** 2 + (a.y + 1 - cy) ** 2) / R2); w += k; t += k * (a.t === "heat" ? 40 : 0); }
    sum += w > 1 ? t / w : base + (w ? t / w - base : 0) * w;
  }
  return sum / cells.length;
}
export const growSpeed = (product, temp) => (product === "shroom" ? (temp > 15 ? 0 : 1) : temp > 20 ? 1 + 0.5 * Math.min((temp - 20) / 20, 1) : 1);
const drySpeed = (temp) => (temp > 20 ? 1 + 0.5 * Math.min((temp - 20) / 20, 1) : 1);

export function distances(property, items) {
  const { W, H } = grid(property), here = items.filter((i) => !i.floor), r = reach(property, 0, solidMap(here, W, H)), cache = {};
  const from = (k) => {
    if (cache[k]) return cache[k];
    const d = new Int32Array(W * H).fill(-1), q = [];
    for (const [x, y] of stands(here.find((i) => i.k === k), W, H)) if (r.seen[y * W + x] >= 0) { d[y * W + x] = 0; q.push([x, y]); }
    for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (y + b) * W + x + a; if (r.ok(x + a, y + b) && d[n] < 0) { d[n] = d[y * W + x] + 1; q.push([x + a, y + b]); } } }
    return (cache[k] = d);
  };
  return (a, b) => { const d = from(a); let best = 1e9; for (const [x, y] of stands(here.find((i) => i.k === b), W, H)) if (d[y * W + x] >= 0) best = Math.min(best, d[y * W + x]); return best; };
}

// Returns units a day at build step s (0-based), each worker's load, what holds the line back and how much each cauldron could make.
// far: walking distances from distances(), when they are already known.
export function simulate(plan, items, s, far) {
  const { product, property } = plan, base = roomTemp(property), last = s + 1, here = items.filter((i) => i.step <= last), by = Object.fromEntries(here.map((i) => [i.k, i]));
  const dist = far || distances(property, here), walk = (a, b) => Math.max(0.5, dist(a, b) / SPEED), trip = (a, b) => 2 * walk(a, b) + 2.5;
  const crew = plan.workers.filter((w) => w.step <= last).map((w) => ({ ...w, stations: w.stations.filter((k) => by[k]), routes: (w.routes || []).filter((r) => r.step <= last && !(r.until < last)) }));
  const to = (i) => i.to?.[s], perCoke = product === "coke" ? 2 : 1;
  // load is minutes per finished unit, fixed is minutes a day that don't depend on output (watering).
  const caps = [], load = Object.fromEntries(crew.map((w) => [w.id, 0])), fixed = { ...load }, who = {};
  for (const w of crew) for (const k of w.stations) who[k] = w.id;
  const type = (...t) => here.filter((i) => t.includes(i.t));
  // Growing: plants per day limited by growth speed, shared in proportion to speed.
  const plants = type(...PLANTS), grown = {};
  let growCap = 0;
  for (const p of plants) { p.temp = temperature(p, here, base); grown[p.k] = (24 / GROW_H[product]) * growSpeed(product, p.temp) * (POT_SPEED[p.t] || 1) * YIELD[product]; growCap += grown[p.k]; }
  if (plants.length) caps.push(["Growing", growCap / perCoke]);
  const dryers = type("dry"); let dryCap = 0; const dried = {};
  for (const d of dryers) { d.temp = temperature(d, here, base); dried[d.k] = 40 * drySpeed(d.temp); dryCap += dried[d.k]; }
  // Each dryer only gets what its own plants send it.
  const wet = {}; for (const p of plants) if (by[to(p)]?.t === "dry") wet[to(p)] = (wet[to(p)] || 0) + grown[p.k];
  if (dryers.length && Object.keys(wet).length) { for (const d of dryers) dried[d.k] = Math.min(dried[d.k], wet[d.k] || 0); const real = dryers.reduce((a, d) => a + dried[d.k], 0); if (real < growCap * 0.999) caps.push(["Drying", real / perCoke]); }
  const add = (k, min) => { const w = who[k]; if (w) load[w] += min; };
  const share = (list, cap) => { const t = list.reduce((a, i) => a + cap[i.k], 0); return (i) => cap[i.k] / t; };
  if (plants.length) {
    const f = share(plants, grown);
    for (const p of plants) {
      const cycles = (f(p) * perCoke) / YIELD[product], sup = plan.workers.find((w) => w.stations.includes(p.k))?.supplies || "sup1", fetch = walk(sup, p.k);
      // Seed 15, fertilizer 10, one for each bud. Soil is 10 more every third harvest, substrate at every one.
      const soil = product === "shroom" ? 1 : 1 / 3;
      add(p.k, cycles * (25 + 10 * soil + YIELD[product] + (2 + soil) * (2 * fetch + 1.5) + trip(p.k, to(p))));
      if (who[p.k]) fixed[who[p.k]] += (24 / WATER_H[p.t]) * (10.25 + fetch);
    }
  }
  if (dryers.length) { const f = share(dryers, dried); for (const d of dryers) add(d.k, ((f(d) * perCoke) / 20) * (20.5 + trip(d.k, to(d)))); }
  const spawns = type("spawn"); for (const i of spawns) add(i.k, (1 / 16 / spawns.length) * (6 + trip(i.k, to(i)) / 5));
  const chems = type("chem"), ovens = type("oven"), kettles = type("cauldron"), leaves = {};
  const day = (i) => (who[i.k] ? DAY : HAND)[i.t];
  if (chems.length) { caps.push(["Chemistry Stations", chems.length * day(chems[0])]); for (const c of chems) add(c.k, (1 / chems.length / 10) * (21.5 + trip(c.k, to(c)))); }
  if (kettles.length) {
    const feed = {}, src = (dryers.length ? dryers : plants).filter((i) => by[to(i)]?.t === "cauldron"), amount = dryers.length ? dried : grown;
    for (const i of src) feed[to(i)] = (feed[to(i)] || 0) + amount[i.k] / 2;
    for (const k of kettles) leaves[k.k] = src.length ? Math.min(day(k), feed[k.k] || 0) : day(k);
    caps.push(["Cauldrons", kettles.reduce((a, k) => a + leaves[k.k], 0)]);
    for (const c of kettles) add(c.k, (1 / kettles.length / 10) * (15 + trip(c.k, to(c)))); }
  if (ovens.length) { caps.push(["Lab Ovens", ovens.length * day(ovens[0])]); for (const c of ovens) add(c.k, (1 / ovens.length / 10) * (20.1 + trip(c.k, to(c)))); }
  // A mixer stands still while a chemist loads it (20.5 minutes for 20 units) and until its output is empty again.
  for (const m of type("mixer")) { const t = trip(m.k, to(m)); caps.push(["Mixing", who[m.k] ? (20 * (SHIFT + 60)) / (80.5 + t) : HAND.mixer]); add(m.k, (1 / 20) * (20.5 + t)); }
  // Only the machine the line ends in does the work: jars of 5 or bricks of 20.
  const ends = new Set(here.map(to)), end = ends.has("press") ? "press" : "pack";
  if (who[end]) add(end, end === "press" ? PRESS / 20 + trip("press", "fin") / 400 : JAR / 5 + trip("pack", "fin") / 100);
  for (const w of crew) for (const r of w.routes) {
    const b = by[r.to], t = trip(r.from, r.to), same = here.filter((i) => i.t === b.t).length;
    load[w.id] += b.t === "chem" ? (0.3 / 10 / same) * t : b.t === "cauldron" ? (((2 / 20) + 1 / 100) / same) * t : b.t === "spawn" ? (2 / 16 / 4 / same) * t : r.from === "jars" ? (end === "pack" ? t / 100 : 0) : t / 20;
  }
  for (const w of crew) if (load[w.id] > 0) caps.push([w.id, Math.max(0, SHIFT - fixed[w.id]) / load[w.id]]);
  if (!caps.length) return { units: 0, limit: "", usage: {}, crew, caps: {}, temps: {}, leaves };
  const [limit, out] = caps.reduce((a, b) => (b[1] < a[1] ? b : a), ["", 1e9]);
  const units = Math.floor(out * 0.95);
  const usage = Object.fromEntries(crew.map((w) => [w.id, Math.round(((load[w.id] * units + fixed[w.id]) / SHIFT) * 100)]));
  // For rooms you run by hand: how many hours one run of a station takes, and how many runs a day each one needs for this output.
  const runs = {}, run = (list, hours, per) => { if (list.length) runs[list[0].t] = [+hours.toFixed(1), +((units * (list[0].t === "dry" || PLANTS.includes(list[0].t) ? perCoke : 1)) / per / list.length).toFixed(1)]; };
  run(plants, (24 * YIELD[product] * plants.length) / growCap, YIELD[product]); run(dryers, (24 * 20 * dryers.length) / dryCap, 20);
  run(chems, 8, 10); run(kettles, 6, 10); run(ovens, 6, 10); run(type("mixer").slice(0, 1), 1, 20);
  return { units, limit, usage, runs, crew, caps: Object.fromEntries(caps.map(([a, b]) => [a, Math.round(b)])), temps: Object.fromEntries([...plants, ...dryers].map((i) => [i.k, Math.round(i.temp)])), leaves };
}
