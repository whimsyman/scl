import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { SETUPS, BEST, SEEDS } from "../data/setups.js";
import { PROPERTIES } from "../lib/properties.js";
import { ITEMS, WORKS, ROLES } from "../lib/game.js";
import { mix, INGREDIENTS, STRAINS } from "../lib/mix.js";
import { floorplan, labelFor } from "../lib/floorplan.js";
import { checkFloor, checkStaff, looseLockers } from "../tools/check.mjs";
import { temperature, roomTemp } from "../tools/sim.mjs";
import { IDS } from "../tools/plans.mjs";
import { ROUTES } from "../tools/routes.mjs";

const at = (v, s) => (Array.isArray(v) ? v[s - 1] : v);

test("every planned setup is on the site", () => assert.deepEqual(SETUPS.map((s) => s.id).sort(), [...IDS].sort()));

for (const s of SETUPS) for (let step = 1; step <= s.steps.length; step++) {
  const items = s.items.filter((i) => i.step <= step), by = Object.fromEntries(items.map((i) => [i.k, i]));
  const crew = s.workers.filter((w) => w.step <= step).map((w) => ({ ...w, stations: w.stations.filter((k) => by[k]), routes: (w.routes || []).filter((r) => r.step <= step && !(r.until < step)) }));
  test(`${s.id} step ${step}`, () => {
    assert.deepEqual(checkFloor(s.property, items), [], "fits the room and every piece can be reached");
    assert.deepEqual(checkStaff(s.property, items, crew), [], "crew stays inside the game's limits");
    assert.deepEqual(looseLockers(s.property, items), [], "lockers stand against something");
    for (const i of items) {
      const size = ITEMS[i.t], turned = i.side > 1;
      assert.deepEqual([i.w, i.h], turned ? [size.d, size.w] : [size.w, size.d], `${i.k} has the right footprint`);
      if (i.to && s.kind !== "stash") assert.ok(by[at(i.to, step)], `${i.k} sends its output somewhere that exists`);
      if (i.t === "bed") assert.ok(temperature(i, items, roomTemp(s.property)) <= 15, `${i.k} is cold enough`);
      if (i.t === "mixer") {
        const store = by["i" + i.k.slice(1)]; assert.ok(at(i.ing, step), `${i.k} has an ingredient`); assert.equal(at(store.ing, step), at(i.ing, step));
        if (!s.hand) assert.equal(crew.flatMap((w) => w.routes).filter((r) => r.to === i.k && r.from === store.k).length, 1, `${i.k} is restocked`);
      }
    }
    if (crew.length) {
      const run = new Set(crew.flatMap((w) => w.stations)), byHand = [s.handPack && "pack", ...(s.handCook ? ["kA", "oA"] : [])];
      for (const i of items) if (Object.values(WORKS).flat().includes(i.t) && !byHand.includes(i.k)) assert.ok(run.has(i.k), `${i.k} has a worker`);
    }
    const chain = items.filter((i) => i.t === "mixer").sort((a, b) => a.k.localeCompare(b.k)).map((i) => at(i.ing, step));
    assert.deepEqual(chain, s.steps[step - 1].recipe, "mixers follow the recipe");
    assert.equal(mix(s.product, chain).price, s.steps[step - 1].price);
    for (const i of items) { const l = labelFor(i, at(i.t === "mixer" ? undefined : i.ing, step) || i.short); assert.equal(l.size, undefined, `${l.lines.join(" ")} fits on ${i.k} at full size`); }
  });
}

test("full crews fill every worker slot and finish in the brick press", () => {
  for (const s of SETUPS.filter((x) => ["barn", "docks-warehouse", "manor", "bungalow"].includes(x.property) || x.kind === "line")) {
    const last = s.items.filter((i) => i.t === "mixer").sort((a, b) => a.k.localeCompare(b.k)).at(-1), press = s.items.find((i) => i.t === "press");
    assert.equal(s.workers.length, PROPERTIES[s.property].workers, `${s.id} uses every slot`);
    assert.ok(press, `${s.id} has a press`); assert.equal(at(last.to, s.steps.length), "press"); assert.equal(at(press.to, s.steps.length), "fin");
    assert.ok(s.workers.some((w) => w.role === "handler" && w.stations.includes("press")), `${s.id} has someone on the press`);
  }
});

test("every piece belongs to a step", () => { for (const s of SETUPS) for (const i of s.items) assert.ok(i.step >= 1 && i.step <= s.steps.length, `${s.id} ${i.k}`); });

// People have built these rooms, and their ticks are saved under each piece's key. A layout may only change on purpose.
test("no published layout changes by accident", () => {
  const kept = JSON.parse(fs.readFileSync(new URL("layouts.json", import.meta.url), "utf8")), sorted = (rows) => rows.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  for (const s of SETUPS) {
    const code = createHash("sha256").update(JSON.stringify([sorted(s.items.map((i) => [i.k, i.t, i.floor || 0, i.x, i.y, i.w, i.h, i.side, i.step])), sorted(s.workers.map((w) => [w.id, w.role, w.step]))])).digest("hex").slice(0, 12);
    assert.equal(code, kept[s.id], `${s.id}: a piece or worker moved, turned, or changed its type, step or key. If you meant that, put ${code} in tests/layouts.json`);
  }
});

test("hiring gets $100 dearer with every worker, up to $500", () => {
  for (const s of SETUPS) s.steps.forEach((q, n) => assert.equal(q.hire, s.workers.filter((w) => w.step <= n + 1).reduce((a, w, i) => a + ROLES[w.role].fee + Math.min(500, 100 * i), 0), `${s.id} step ${n + 1}`));
});

test("the cost counts every piece you have to buy", () => {
  for (const s of SETUPS) s.steps.forEach((q, n) => assert.equal(q.gear, s.items.filter((i) => i.step <= n + 1 && !i.own).reduce((a, i) => a + ITEMS[i.t].price + (["pot", "air"].includes(i.t) ? 240 : 0), 0), `${s.id} step ${n + 1}`));
  assert.deepEqual(SETUPS.filter((s) => s.items.some((i) => i.own)).map((s) => s.id), ["motel-room-stash", "sewer-office-stash"], "only these two keep the bed that's already there");
});

// Handler routes are written down, so a better estimate can't reshuffle the routes people have already set.
test("rooms with several handlers have fixed routes", () => {
  assert.deepEqual(Object.keys(ROUTES).sort(), SETUPS.filter((s) => s.workers.filter((w) => w.role === "handler").length > 1).map((s) => s.id).sort());
});

test("a note about spare product means there's really more than the mixers take", () => {
  for (const s of SETUPS) s.steps.forEach((q, n) => { if (!q.spare) return;
    const growers = s.workers.filter((w) => w.role === "botanist" && w.step <= n + 1).length;
    assert.equal(q.limit, "Mixing", s.id); assert.ok(q.spare.could >= q.units * 1.1, s.id); assert.ok(s.items.some((i) => i.holds === "raw" && i.step <= n + 1), s.id); assert.ok(!q.spare.crew || q.spare.crew < growers, s.id); });
});

test("the listed recipes are the most profitable ones", () => {
  const names = Object.keys(INGREDIENTS), all = [[]]; for (let n = 0, layer = [[]]; n < 3; n++) all.push(...(layer = layer.flatMap((r) => names.map((i) => [...r, i]))));
  for (const [base, list, seed] of [...Object.entries(BEST).map(([b, l]) => [b, l]), ...Object.entries(SEEDS).map(([n, l]) => ["weed", l, n])]) for (const size of [1, 2, 3]) {
    const profit = (r) => { const m = mix(base, r, seed); return m.price - m.cost; };
    assert.equal(profit(list[size]), Math.max(...all.filter((r) => r.length === size).map(profit)), `${seed || base} with ${size}`);
  }
  assert.deepEqual(Object.keys(SEEDS).sort(), Object.keys(STRAINS).filter((n) => n !== "Granddaddy Purple").sort());
});

// When one ingredient turns several effects, the order the game lists its effects in decides the result.
test("effects turn in the game's own order", () => {
  for (const [recipe, price] of [["Banana, Cuke, Mega Bean", 84], ["Viagor, Banana, Cuke, Mega Bean", 100], ["Viagor, Banana, Mega Bean, Cuke", 103], ["Viagor, Cuke, Mega Bean", 92], ["Banana, Cuke, Horse Semen, Mega Bean", 112]]) assert.equal(mix("weed", recipe.split(", ")).price, price, recipe);
  for (const [seed, price] of [["Green Crack", 171], ["OG Kush", 171], ["Sour Diesel", 163]]) assert.equal(mix("weed", SEEDS[seed][8], seed).price, price, seed);
});

test("mix engine matches known in-game prices", () => {
  for (const [base, n, price] of [["coke", 8, 735], ["meth", 8, 340], ["shroom", 8, 316], ["weed", 8, 165], ["coke", 2, 303]]) assert.equal(mix(base, BEST[base][n]).price, price);
});

test("floor plans draw every piece", () => {
  for (const s of SETUPS) for (let floor = 0; floor < PROPERTIES[s.property].floors.length; floor++) {
    const svg = floorplan(s, { floor, step: s.steps.length, zoom: 10, title: (i) => i.name, label: (i) => i.short, alt: s.id });
    assert.equal(svg.split("data-piece=").length - 1, s.items.filter((i) => (i.floor || 0) === floor).length); assert.ok(!/NaN|undefined/.test(svg), s.id);
  }
});
