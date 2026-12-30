import test from "node:test";
import assert from "node:assert/strict";
import { SETUPS } from "../data/setups.js";
import { ITEMS, LIGHT, SUPPLIES, GOODS, SHOPS, JAR, buyable, rankValue, stackOf } from "../lib/game.js";
import { INGREDIENTS } from "../lib/mix.js";
import { shelves, byHand, shopping, takers, bringers, bigger, fitted, goods, sold } from "../lib/shelves.js";
import { tagSpots, TAG } from "../lib/floorplan.js";

const each = (run) => { for (const s of SETUPS) for (let step = 1; step <= s.steps.length; step++) run(s, step, `${s.id} step ${step}`, s.steps[step - 1]); };
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a} is not ${b}`);
const at = (v, step) => (Array.isArray(v) ? v[step - 1] : v);

test("slots run in order and fit the piece", () => each((s, step, name) => {
  shelves(s, step).forEach((x, n) => {
    assert.equal(x.n, n + 1, `${name} numbers its shelves in order`); let next = 1;
    for (const r of x.rows) { assert.ok(r.slots >= 1, `${name} ${x.k} has a slot for ${r.name}`); assert.equal(r.from, next); assert.equal(r.to, r.from + r.slots - 1); assert.equal(r.full, r.slots * stackOf(r.name)); next = r.to + 1; }
    assert.equal(next - 1 + x.spare, ITEMS[x.t].slots, `${name} ${x.k} uses the slots it has`);
  });
}));

test("a shelf lasts as long as the first thing that runs out", () => each((s, step, name) => {
  for (const x of [...shelves(s, step), ...byHand(s, step)]) {
    const own = x.rows.filter((r) => r.mine && r.day).map((r) => (r.slots * stackOf(r.name)) / r.day);
    own.length ? near(x.days, Math.min(...own), `${name} ${x.k}`) : assert.equal(x.days, Infinity, `${name} ${x.k}`);
  }
}));

test("every storage piece in use is on the list", () => each((s, step, name) => {
  const listed = new Set(shelves(s, step).map((x) => x.k));
  for (const i of s.items) if (i.step <= step && ITEMS[i.t].slots && !(i.ing && !at(i.ing, step))) assert.ok(listed.has(i.k), `${name} lists ${i.k}`);
}));

test("every supply has a place and the daily amounts add up", () => each((s, step, name, q) => {
  if (s.kind === "stash") return;
  const want = {}, have = {}, add = (o, k, n) => (o[k] = (o[k] || 0) + n), { per, use } = SUPPLIES[s.product];
  if (s.kind === "line") add(want, "Plain weed", q.units); else for (const k in use) add(want, buyable(k, q.rank), (q.units / per) * use[k]);
  for (const g of q.recipe) add(want, g, q.units);
  if (!q.brick) add(want, "Jar", q.units / JAR.size);
  for (const x of [...shelves(s, step), ...byHand(s, step)]) for (const r of x.rows) if (r.mine && r.day) add(have, r.name, r.day);
  assert.deepEqual(Object.keys(have).sort(), Object.keys(want).sort(), name);
  for (const k in want) near(have[k], want[k], `${name} ${k}`);
  for (const o of shopping(s, step)) assert.equal(o.day, Math.ceil(want[o.name] - 1e-9), `${name} buys enough ${o.name}`);
  const cost = shopping(s, step).reduce((a, o) => a + o.use * o.price, 0); assert.ok(Math.abs(cost - q.supplies) <= 1, `${name} costs ${cost} a day, not ${q.supplies}`);
}));

test("a cauldron with more leaves runs out of gasoline sooner", () => each((s, step, name, q) => {
  const list = byHand(s, step), leaves = (x) => q.leaves?.[x.k] ?? 1;
  for (const a of list) for (const b of list) assert.equal(Math.sign(leaves(a) - leaves(b)), Math.sign(b.days - a.days), `${name} ${a.k} and ${b.k}`);
}));

test("you can buy everything at the rank of its step", () => each((s, step, name, q) => {
  for (const o of shopping(s, step)) {
    assert.ok(SHOPS[o.shop], `${o.shop} is a known shop`); assert.ok(o.price > 0 && o.fill > 0, `${name} ${o.name}`);
    if (sold(o.name) && s.kind !== "stash") assert.ok(rankValue(goods(o.name).rank) <= rankValue(q.rank), `${name} needs ${o.name} before it unlocks`);
  }
}));

test("someone uses every shelf, and every product shelf gets filled", () => each((s, step, name) => {
  if (s.kind === "stash") return;
  const on = new Set(s.items.filter((i) => i.step <= step).map((i) => i.k));
  for (const x of shelves(s, step)) {
    const to = takers(s, step, x.k).flatMap((t) => t.to);
    if (x.holds !== "finished") assert.ok(to.length, `${name} ${x.k} feeds something`);
    for (const k of to) assert.ok(on.has(k), `${name} ${x.k} feeds ${k}, which is there`);
    if (x.rows.some((r) => !r.mine)) assert.ok(bringers(s, step, x.k).length, `${name} ${x.k} gets filled`);
  }
}));

test("shelves name the workers who really use them", () => each((s, step, name) => {
  const here = Object.fromEntries(s.items.filter((i) => i.step <= step).map((i) => [i.k, i])), crew = s.workers.filter((w) => w.step <= step), taken = new Set();
  const named = (list, key, w, k, what) => assert.ok(list.some((x) => x.w === w && x[key].includes(k)), `${name}: ${what}`);
  for (const w of crew) {
    const run = w.stations.filter((k) => here[k]);
    for (const r of (w.routes || []).filter((r) => r.step <= step && !(r.until < step))) { named(takers(s, step, r.from), "to", w.id, r.to, `${w.id} takes ${r.from} to ${r.to}`); taken.add(r.from); }
    if (w.supplies) { for (const k of run.filter((k) => ["pot", "air", "bed"].includes(here[k].t))) named(takers(s, step, w.supplies), "to", w.id, k, `${w.id} plants ${k} from ${w.supplies}`); taken.add(w.supplies); }
    for (const k of run) { const to = at(here[k].to, step); if (to && ITEMS[here[to].t].slots) named(bringers(s, step, to), "from", w.id, k, `${w.id} brings ${k} to ${to}`); }
  }
  for (const x of shelves(s, step)) for (const t of takers(s, step, x.k)) assert.ok(taken.has(x.k) ? crew.some((w) => w.id === t.w) : t.w === null, `${name}: ${t.w || "you"} at ${x.k}`);
}));

test("an upgrade fits the same tiles and lasts at least as long", () => each((s, step, name) => {
  for (const x of shelves(s, step)) {
    const b = bigger(x); assert.equal(!!b, !!ITEMS[x.t].swap && Number.isFinite(x.days), `${name} ${x.k}`); if (!b) continue;
    assert.deepEqual([ITEMS[b.t].w, ITEMS[b.t].d], [ITEMS[x.t].w, ITEMS[x.t].d]); assert.ok(b.days >= x.days - 1e-9, `${name} ${x.k}`);
    if (x.rows.length === 1) near(b.days, (ITEMS[b.t].slots * x.rows[0].stack) / x.rows[0].day, `${name} ${x.k}`);
  }
}));

test("a smaller piece never lasts longer", () => each((s, step, name) => {
  for (const x of shelves(s, step)) for (const t of ["srack", "mrack", "rack", "lcloset", "closet"]) {
    const on = fitted(x, t); if (!Number.isFinite(x.days)) continue;
    if (on.rows.at(-1).to <= ITEMS[t].slots) assert.ok(ITEMS[t].slots >= ITEMS[x.t].slots ? on.days >= x.days - 1e-9 : on.days <= x.days + 1e-9, `${name} ${x.k} on ${t}`);
  }
}));

test("storage windows have full rows", () => { for (const t of Object.values(ITEMS)) if (t.slots) assert.equal(t.slots % t.cols, 0, t.name); });

// These come from the sources, so a typo here would put wrong advice on every page.
test("gear that unlocks late has the right rank and slots", () => {
  assert.equal(LIGHT.rank, "Peddler V"); assert.equal(ITEMS.press.rank, "Bagman V");
  for (const [k, slots] of Object.entries({ scloset: 6, mcloset: 8, lcloset: 12, closet: 20 })) { assert.equal(ITEMS[k].rank, "Bagman I", k); assert.equal(ITEMS[k].slots, slots, k); }
});

test("every supply has a shop, a price and a stack size", () => {
  for (const [name, g] of Object.entries(GOODS)) { assert.ok(SHOPS[g.shop], name); assert.ok(g.price > 0, name); if (g.before) assert.ok(GOODS[g.before], name); }
  for (const name of Object.keys(INGREDIENTS)) assert.equal(stackOf(name), 20);
  for (const name of [...Object.keys(GOODS), "Shroom Spawn"]) assert.equal(stackOf(name), name === "Jar" ? 20 : 10, name);
});

test("shelf numbers on the plan never cover each other or another piece", () => each((s, step, name) => {
  const tags = Object.fromEntries(shelves(s, step).map((x) => [x.k, x.n]));
  for (const floor of [0, 1]) {
    const items = s.items.filter((i) => i.step <= step && (i.floor || 0) === floor), spots = Object.entries(tagSpots(items, tags));
    for (const [k, a] of spots) {
      for (const [o, b] of spots) if (o > k) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 1e-6 || Math.abs(a.y - b.y) >= TAG.high - 1e-6, `${name}: ${k} and ${o}`);
      for (const i of items) if (i.k !== k) { const dx = Math.min(a.x + a.w / 2, i.x + i.w) - Math.max(a.x - a.w / 2, i.x), dy = Math.min(a.y + TAG.high / 2, i.y + i.h) - Math.max(a.y - TAG.high / 2, i.y); assert.ok(dx < 0.2 || dy < 0.2, `${name}: the number of ${k} covers ${i.k}`); }
    }
  }
}));
