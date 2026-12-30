// What goes on every shelf: which item in which slots, how much it uses a day, who fills it and who takes from it.
import { ITEMS, SUPPLIES, GOODS, JAR, BRICK, PRODUCTS, buyable, stackOf } from "./game.js";
import { INGREDIENTS, mix } from "./mix.js";

const PLANTS = ["pot", "air", "bed"];
// What you keep on each kind of shelf and which stations use it. Shelves are numbered in this order:
// the ones you fill first, then the ones your workers fill.
const KINDS = {
  supplies: { keeps: ["Granddaddy Purple Seed", "Coca Seed", "Mushroom Substrate", "Extra Long-Life Soil", "Fertilizer"], feeds: PLANTS },
  spawn: { keeps: ["Spore Syringe", "Grain Bag"], feeds: ["spawn"] },
  chem: { keeps: ["Acid", "Phosphorus", "Pseudo"], feeds: ["chem"] },
  leaf: { keeps: ["Gasoline"], feeds: ["cauldron"] },
  ing: { feeds: ["mixer"] },
  jars: { feeds: ["pack"] },
  raw: { feeds: ["mixer", "pack"] },
  finished: { feeds: [] },
};
const ORDER = Object.keys(KINDS);

const at = (v, step) => (Array.isArray(v) ? v[step - 1] : v);
const lasts = (r) => (r.slots * r.stack) / (r.day || 1);
// Price, shop and rank of anything you put on a shelf yourself.
export const goods = (name) => GOODS[name] || (INGREDIENTS[name] ? { ...INGREDIENTS[name], shop: "Gas-Mart" } : { price: mix("weed", []).price, shop: "Your other rooms" });

// The room as it is at one build step.
function now(s, step) {
  const here = s.items.filter((i) => i.step <= step), crew = s.workers.filter((w) => w.step <= step);
  const routes = crew.flatMap((w) => (w.routes || []).filter((r) => r.step <= step && !(r.until < step)).map((r) => ({ ...r, w: w.id })));
  return { q: s.steps[step - 1], here, crew, routes, all: (...t) => here.filter((i) => t.includes(i.t)).map((i) => i.k) };
}

// Every item gets a slot. The rest go to whatever runs out first, for as long as that makes the whole shelf last longer.
function deal(rows, slots) {
  const [gas, leaves] = rows;
  if (leaves?.name === "Coca Leaf") { gas.slots = Math.ceil((2 * gas.day) / gas.stack); leaves.slots = slots - gas.slots; } // leaves come and go all day, gasoline only when you bring it
  else {
    for (const r of rows) r.slots ||= 1;
    for (let left = slots - rows.reduce((a, r) => a + r.slots, 0); left > 0; ) {
      const low = Math.min(...rows.map(lasts)) * 1.001, next = rows.filter((r) => lasts(r) <= low);
      if (next.length > left) break;
      for (const r of next) r.slots++;
      left -= next.length;
    }
  }
  let from = 1;
  for (const r of rows) { r.from = from; r.to = from + r.slots - 1; from = r.to + 1; r.full = r.slots * r.stack; }
  return { rows, spare: slots - from + 1, days: Math.min(...rows.filter((r) => r.mine && r.day).map(lasts)) };
}

// One entry per shelf at this build step: { k, t, n, holds, rows, spare, days }.
// n is its number on the plan, spare the slots left over and days how long the things you bring last.
// A row is { name, slots, from, to, stack, full, day, mine }. Rows that aren't mine are brought by a worker.
export function shelves(s, step) {
  const { q, here, crew, routes, all } = now(s, step), { per, use } = SUPPLIES[s.product], runs = q.units / per, plain = `Plain ${PRODUCTS[s.product].name.toLowerCase()}`, line = s.kind === "line";
  // How much of the room's work one shelf feeds, from 0 to 1.
  const part = {
    supplies: (k) => (crew.some((w) => w.supplies) ? crew.filter((w) => w.supplies === k).flatMap((w) => w.stations).filter((x) => all(...PLANTS).includes(x)).length / all(...PLANTS).length : 1),
    chem: (k) => (routes.some((r) => r.from === k) ? routes.filter((r) => r.from === k).length / all("chem").length : 1),
  };
  const row = (name, day, mine = true) => ({ name, stack: stackOf(name), day, mine });
  const contents = (i) => {
    if (i.keep) return Object.entries(i.keep).map(([name, slots]) => ({ ...row(name, 0), slots }));
    if (i.holds === "ing") return at(i.ing, step) ? [row(at(i.ing, step), q.units)] : [];
    if (i.holds === "jars") return [row("Jar", q.brick ? 0 : q.units / JAR.size)];
    if (i.holds === "raw") return [row(plain, q.units, line)];
    if (i.holds === "finished") return [q.brick ? row("Bricks", q.units / BRICK.size, false) : row("Filled jars", q.units / JAR.size, false)];
    const share = part[i.holds]?.(i.k) ?? 1, rows = KINDS[i.holds].keeps.filter((n) => use[n]).map((n) => row(buyable(n, q.rank), runs * use[n] * share));
    if (i.holds === "supplies" && s.product === "shroom") rows.push(row("Shroom Spawn", runs * share, false));
    if (i.holds === "leaf") rows.push(row("Coca Leaf", q.units * 2, false));
    return rows;
  };
  const rank = (i) => (i.holds === "raw" && line ? -1 : ORDER.indexOf(i.holds));
  return here.filter((i) => ITEMS[i.t].slots).map((i) => ({ i, rows: contents(i) })).filter((x) => x.rows.length)
    .sort((a, b) => rank(a.i) - rank(b.i)).map(({ i, rows }, n) => ({ k: i.k, t: i.t, n: n + 1, holds: i.holds || "stash", ...deal(rows, ITEMS[i.t].slots) }));
}

// Cauldrons in rooms with no gasoline shelf: you put a stack straight into each one. More leaves means more batches,
// so a cauldron that several drying racks feed burns through its gasoline faster.
export function byHand(s, step) {
  const { q, here, all } = now(s, step), kettles = all("cauldron"), name = "Gasoline", stack = stackOf(name);
  if (!kettles.length || here.some((i) => i.holds === "leaf")) return [];
  const day = (q.units / SUPPLIES.coke.per) * SUPPLIES.coke.use[name], leaves = (k) => q.leaves?.[k] ?? 1, sum = kettles.reduce((a, k) => a + leaves(k), 0);
  return kettles.map((k) => ({ k, t: "cauldron", holds: "station", ...deal([{ name, stack, day: (day * leaves(k)) / sum, mine: true }], 1) }));
}

// Everything you buy, one entry per item: { name, price, shop, day, use, fill, where }. use is what a day really takes, day the
// same in whole items and fill what it takes to fill every shelf once.
export const sold = (name) => name in GOODS || name in INGREDIENTS;
export function shopping(s, step) {
  const out = {};
  for (const x of [...shelves(s, step), ...byHand(s, step)]) for (const r of x.rows) if (r.mine && (r.day || (x.holds === "stash" && sold(r.name)))) {
    const o = (out[r.name] ||= { name: r.name, ...goods(r.name), day: 0, fill: 0, where: [] });
    o.day += r.day; o.fill += r.full; o.where.push(x);
  }
  return Object.values(out).map((o) => ({ ...o, use: o.day, day: Math.ceil(o.day - 1e-9) }));
}

// Who takes things off a shelf and the stations they go to: [{ w, to }]. w is null when that's you.
export function takers(s, step, k) {
  const { here, crew, routes, all } = now(s, step), i = here.find((x) => x.k === k), out = crew.filter((w) => w.supplies === k).map((w) => ({ w: w.id, to: w.stations.filter((x) => all(...PLANTS).includes(x)) }));
  for (const r of routes.filter((r) => r.from === k)) { const o = out.find((x) => x.w === r.w); o ? o.to.push(r.to) : out.push({ w: r.w, to: [r.to] }); }
  const to = i?.holds === "ing" ? all("mixer").filter((x) => x.slice(1) === k.slice(1)) : all(...(KINDS[i?.holds]?.feeds || [])); // mixer 2 takes from i2
  return out.length || !to.length ? out : [{ w: null, to }];
}

// Who fills a shelf and the stations it comes from: [{ w, from }].
export function bringers(s, step, k) {
  const { here, crew } = now(s, step), out = [];
  for (const i of here.filter((x) => at(x.to, step) === k)) { const w = crew.find((c) => c.stations.includes(i.k))?.id ?? null, o = out.find((x) => x.w === w); o ? o.from.push(i.k) : out.push({ w, from: [i.k] }); }
  return out;
}

// The same things on another piece: which slots they would get there and how long they would last.
export const fitted = (x, t) => deal(x.rows.map((r) => ({ ...r, slots: 0 })), ITEMS[t].slots);
// The closet that stands on the same tiles as a rack, and how long the same things would last in it.
export function bigger(x) {
  const t = ITEMS[x.t].swap;
  return t && Number.isFinite(x.days) ? { t, days: fitted(x, t).days } : null;
}
