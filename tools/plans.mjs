// What each full setup contains: pieces, crew, routes and build steps. No positions here; solve.mjs places the pieces.
import { ITEMS, PRODUCTS, rankValue } from "../lib/game.js";
import { INGREDIENTS } from "../lib/mix.js";
import { PROPERTIES } from "../lib/properties.js";

export const RECIPES = {
  weed: { 1: ["Viagor"], 2: ["Cuke", "Mega Bean"], 3: ["Banana", "Cuke", "Mega Bean"], 4: ["Viagor", "Banana", "Cuke", "Mega Bean"], 8: ["Paracetamol", "Banana", "Gasoline", "Cuke", "Mega Bean", "Battery", "Banana", "Cuke"] },
  meth: { 1: ["Viagor"], 2: ["Viagor", "Horse Semen"], 3: ["Cuke", "Viagor", "Mega Bean"], 4: ["Banana", "Cuke", "Horse Semen", "Mega Bean"], 5: ["Banana", "Cuke", "Viagor", "Mega Bean", "Horse Semen"], 8: ["Banana", "Cuke", "Paracetamol", "Gasoline", "Cuke", "Battery", "Horse Semen", "Mega Bean"] },
  shroom: { 1: ["Viagor"], 2: ["Cuke", "Mega Bean"], 3: ["Cuke", "Viagor", "Mega Bean"], 4: ["Banana", "Cuke", "Horse Semen", "Mega Bean"], 8: ["Banana", "Cuke", "Paracetamol", "Gasoline", "Cuke", "Battery", "Horse Semen", "Mega Bean"] },
  coke: { 1: ["Horse Semen"], 2: ["Addy", "Horse Semen"], 3: ["Viagor", "Addy", "Horse Semen"], 4: ["Banana", "Cuke", "Horse Semen", "Mega Bean"], 8: ["Motor Oil", "Cuke", "Paracetamol", "Gasoline", "Cuke", "Battery", "Horse Semen", "Mega Bean"] },
};

// B botanists, each with [plants, dryers]. pairs = cook pairs. mix = mixers in the chain. mixC / cookC = stations per chemist.
// steps: which botanists, cook pairs and mixers exist at each build step.
const big = (o) => ({ mix: 8, raw: true, ...o });
export const CONFIG = {
  "motel-room-weed": { loose: true, hand: true, B: [[4, 2]], mix: 0, one: true },
  "motel-room-meth": { loose: true, hand: true, pairs: 2, mix: 0, one: true },
  "motel-room-shroom": { loose: true, hand: true, B: [[3, 1]], mix: 0, one: true },
  "motel-room-coke": { loose: true, hand: true, B: [[3, 0]], pairs: 1, mix: 0, one: true },

  "sweatshop-weed": { loose: true, B: [[4, 4]], mix: 0, one: true, handPack: true },
  "sweatshop-shroom": { loose: true, B: [[4, 3]], mix: 0, one: true, handPack: true },
  "sweatshop-meth": { loose: true, pairs: 2, cookC: [2], mix: 0, one: true, handPack: true },
  "sweatshop-coke": { loose: true, B: [[4, 2]], pairs: 1, mix: 0, one: true, handPack: true, handCook: true },

  "storage-unit-weed": { loose: true, B: [[4, 4]], mix: 3, mixC: [3], H: 1, small: true, steps: [{ B: 1, mix: 0 }, { B: 1, mix: 3 }] },
  "storage-unit-shroom": { loose: true, B: [[4, 3]], mix: 2, mixC: [2], H: 1, small: true, steps: [{ B: 1, mix: 0 }, { B: 1, mix: 2 }] },
  "storage-unit-meth": { loose: true, pairs: 3, cookC: [2, 1], mix: 1, mixC: [0, 1], H: 1, steps: [{ pairs: 2, mix: 0 }, { pairs: 3, mix: 1 }] },
  "storage-unit-coke": { loose: true, B: [[4, 2]], pairs: 1, cookC: [1], mix: 1, mixC: [1], H: 1, small: true, direct: true, steps: [{ B: 1, pairs: 1, mix: 0 }, { B: 1, pairs: 1, mix: 1 }] },

  "storage-unit-line": { loose: true, mix: 3, mixC: [2, 1], H: 1, raw: true, small: true, one: true },
  "motel-room-stash": { loose: true, hand: true, stash: true, mix: 0, one: true },

  "bungalow-weed": { B: [[4, 4], [4, 4]], mix: 4, mixC: [2, 2], H: 1, steps: [{ B: 1, mix: 0 }, { B: 1, mix: 4 }, { B: 2, mix: 4 }] },
  "bungalow-shroom": { B: [[4, 3], [4, 3]], mix: 4, mixC: [4], H: 2, raw: true, steps: [{ B: 1, mix: 0 }, { B: 1, mix: 4 }, { B: 2, mix: 4 }] },
  "bungalow-meth": { pairs: 4, cookC: [2, 2], mix: 4, mixC: [0, 0, 4], H: 2, raw: true, steps: [{ pairs: 2, mix: 0 }, { pairs: 2, mix: 4 }, { pairs: 4, mix: 4 }] },
  "bungalow-coke": { loose: true, B: [[4, 2], [4, 2]], pairs: 2, cookC: [2], mix: 4, mixC: [0, 4], H: 1, direct: true, steps: [{ B: 1, pairs: 1, mix: 0 }, { B: 1, pairs: 1, mix: 4 }, { B: 2, pairs: 2, mix: 4 }] },

  "barn-weed": big({ B: [[4, 4], [4, 4], [4, 4]], mixC: [2, 2, 2, 2], H: 2, cans: 3, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 4 }, { B: 3, mix: 8, clean: true }] }),
  "barn-shroom": big({ B: [[4, 3], [4, 3], [4, 3]], mixC: [2, 2, 2, 2], H: 3, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 4 }, { B: 3, mix: 8 }] }),
  "barn-meth": big({ pairs: 7, cookC: [2, 2, 2, 1], mixC: [0, 0, 0, 2, 3, 3], H: 4, steps: [{ pairs: 2, mix: 0 }, { pairs: 4, mix: 4 }, { pairs: 7, mix: 8 }] }),
  "barn-coke": big({ B: [[5, 3], [5, 3], [5, 3]], pairs: 4, cookC: [2, 2], mixC: [0, 0, 4, 4], H: 3, steps: [{ B: 1, pairs: 2, mix: 0 }, { B: 2, pairs: 3, mix: 4 }, { B: 3, pairs: 4, mix: 8 }] }),
};
for (const p of ["docks-warehouse", "manor"]) {
  CONFIG[p + "-weed"] = big({ B: [[4, 4], [4, 4], [4, 4], [4, 4]], mixC: [2, 2, 2, 2], H: 3, cans: 4, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 4 }, { B: 4, mix: 8, clean: true }] });
  CONFIG[p + "-shroom"] = big({ B: [[4, 3], [4, 3], [4, 3], [4, 3]], mixC: [2, 2, 2, 2], H: 3, cans: 4, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 4 }, { B: 4, mix: 8, clean: true }] });
  CONFIG[p + "-meth"] = big({ pairs: 9, cookC: [2, 2, 2, 2, 1], mixC: [0, 0, 0, 0, 2, 3, 3], H: 4, cans: 2, steps: [{ pairs: 2, mix: 0 }, { pairs: 5, mix: 4 }, { pairs: 9, mix: 8, clean: true }] });
  CONFIG[p + "-coke"] = big({ B: [[5, 3], [5, 3], [5, 3], [5, 3]], pairs: 5, cookC: [2, 2, 1], mixC: [0, 0, 0, 4, 4], H: 3, steps: [{ B: 1, pairs: 2, mix: 0 }, { B: 2, pairs: 3, mix: 4 }, { B: 4, pairs: 5, mix: 8 }] });
}
// Four cook pairs keep up with the leaves, which leaves a fifth chemist free to shorten the mixing rounds.
Object.assign(CONFIG["docks-warehouse-coke"], { pairs: 4, cookC: [2, 2], mixC: [0, 0, 2, 3, 3], steps: [{ B: 1, pairs: 2, mix: 0 }, { B: 2, pairs: 3, mix: 4 }, { B: 4, pairs: 4, mix: 8 }] });
// The manor's wings have less floor than the barn, so three pairs fit there.
Object.assign(CONFIG["manor-coke"], { B: [[5, 3], [5, 3], [5, 3]], pairs: 3, cookC: [2, 1], mixC: [0, 2, 3, 3], H: 4, cans: 1, steps: [{ B: 1, pairs: 1, mix: 0 }, { B: 2, pairs: 2, mix: 4 }, { B: 3, pairs: 3, mix: 8, clean: true }] });

const L = "ABCDEFGHIJ";
export function plan(id) {
  const [, property, kind] = id.match(/^(.*)-(weed|meth|shroom|coke|line|stash)$/), c = CONFIG[id], product = PRODUCTS[kind] ? kind : "weed";
  if (c.stash) return stash(id, property, c);
  const steps = c.steps || [{ B: c.B?.length || 0, pairs: c.pairs || 0, mix: c.mix }], S = steps.length;
  const items = [], modules = [], workers = [], flows = [], hand = [];
  const add = (k, t, name, short, o = {}) => { const i = { k, t, name, short, step: 1, ...o }; items.push(i); return k; };
  const since = (test) => steps.findIndex(test) + 1;
  const flow = (a, b, trips) => flows.push([a, b, trips]);
  const grow = product === "weed" || product === "coke" ? "pot" : "bed", n = c.mix;
  const recipes = steps.map((s) => (s.mix ? RECIPES[product][s.mix] : []));

  // Where finished-but-unmixed product goes. Later targets are used until the earlier ones are built.
  const mixIn = (s) => (s.mix ? "m" + (n - s.mix + 1) : "pack");
  const rawTo = steps.map(mixIn);
  const toMix = c.raw ? steps.map(() => "raw") : rawTo;

  const cook = product === "coke" ? "k" : "c";
  (c.B || []).forEach(([plants, dryers], b) => {
    const step = c.steps ? since((s) => s.B > b) : 1, no = (i) => c.B.slice(0, b).reduce((a, x) => a + x[i], 0);
    const w = c.hand ? null : { id: "b" + (b + 1), role: "botanist", step, stations: [], supplies: "sup" + (b + 1) };
    const mod = { type: "bay", plants: [], dryers: [], air: [], sup: "sup" + (b + 1) };
    add("sup" + (b + 1), c.hand ? "srack" : c.supRack || "mrack", c.B.length > 1 ? `Supplies rack ${b + 1}` : "Supplies rack", c.B.length > 1 ? `Sup ${b + 1}` : "Supplies", { step, holds: "supplies" });
    const out = product === "coke" ? steps.map(() => "leaf") : toMix;
    for (let i = 0; i < dryers; i++) {
      const k = "d" + (no(1) + i + 1); mod.dryers.push(k);
      let to = out; if (c.direct && product === "coke") { const p = c.pairs > 1 ? b : 0; to = steps.map((s) => "k" + L[Math.min(p, s.pairs - 1)]); }
      add(k, "dry", `Drying Rack ${no(1) + i + 1}`, `D${no(1) + i + 1}`, { step: product === "weed" && S > 1 ? Math.max(2, step) : step, to });
      flow(k, to[S - 1], 2.5);
    }
    for (let i = 0; i < plants; i++) {
      const k = "p" + (no(0) + i + 1), to = dryers ? steps.map((_, x) => (product === "weed" && S > 1 && !x ? toMix[0] : mod.dryers[Math.min(dryers - 1, Math.floor((i * dryers) / plants))])) : out;
      mod.plants.push(k); add(k, grow, `${grow === "pot" ? "Pot" : "Mushroom Bed"} ${no(0) + i + 1}`, `${grow === "pot" ? "P" : "B"}${no(0) + i + 1}`, { step, to });
      flow("sup" + (b + 1), k, 4); flow(k, to[S - 1], 3);
    }
    if (product === "coke" && !c.cold) { mod.air.push(add("ac" + (b + 1), "heat", `Heater ${b + 1}`, "Heat", { step })); }
    if (product === "shroom") mod.air.push(add("ac" + (b + 1), "cool", `Cooler ${b + 1}`, "Cool", { step }));
    if (product === "weed" && c.cans > b) mod.air.push(add("t" + (b + 1), "trash", `Trash Can ${b + 1}`, "Can", { step: S }));
    // In small rooms pieces are placed one by one, so pull each heater or cooler towards its plants.
    if (c.loose && product !== "weed") for (const k of [...mod.plants, ...mod.plants]) flow(mod.air[0], k, 9);
    modules.push(mod);
    if (w) { w.stations.push(...(product === "shroom" ? ["sp" + (b + 1)] : []), ...mod.plants, ...mod.dryers); workers.push(w); }
  });
  if (product === "shroom") {
    // Botanists plant only from their own supplies rack, so each one needs a spawn station that fills it.
    const many = c.B.length > 1;
    add("spsup", "srack", "Spawn supplies rack", "Spawn sup", { holds: "spawn" });
    modules.push({ type: "single", k: "spsup" });
    c.B.forEach((_, b) => {
      const k = "sp" + (b + 1), step = c.steps ? since((s) => s.B > b) : 1;
      add(k, "spawn", "Mushroom Spawn Station" + (many ? ` ${b + 1}` : ""), "Spawn" + (many ? ` ${b + 1}` : ""), { step, to: steps.map(() => "sup" + (b + 1)) });
      modules.push({ type: "single", k }); flow("spsup", k, 3); flow(k, "sup" + (b + 1), 10);
    });
  }
  if (product === "coke" && !c.direct) { add("leaf", "rack", "Leaf and gas rack", "Leaf + gas", { holds: "leaf" }); modules.push({ type: "single", k: "leaf" }); }
  if (c.raw) { add("raw", "rack", `Plain ${PRODUCTS[product].name.toLowerCase()} rack`, "Plain", { holds: "raw" }); modules.push({ type: "single", k: "raw" }); flow("raw", rawTo[S - 1], 20); }
  const chemRacks = product === "meth" ? Math.ceil((c.pairs || 0) / 4) : 0;
  for (let i = 0; i < chemRacks; i++) { add("cs" + (i + 1), c.hand ? "srack" : "rack", chemRacks > 1 ? `Chemical rack ${i + 1}` : "Chemical rack", chemRacks > 1 ? `Sup ${i + 1}` : "Chemicals", { holds: "chem", step: i ? since((s) => s.pairs > i * 4) : 1 }); modules.push({ type: "single", k: "cs" + (i + 1) }); }
  for (let i = 0; i < (c.pairs || 0); i++) {
    const step = c.steps ? since((s) => s.pairs > i) : 1, a = cook + L[i], o = "o" + L[i], many = c.pairs > 1;
    add(a, product === "coke" ? "cauldron" : "chem", (product === "coke" ? "Cauldron" : "Chemistry Station") + (many ? " " + L[i] : ""), (product === "coke" ? "Cauldron" : "Chem") + (many ? " " + L[i] : ""), { step, to: steps.map(() => o) });
    add(o, "oven", "Lab Oven" + (many ? " " + L[i] : ""), "Oven" + (many ? " " + L[i] : ""), { step, to: toMix });
    modules.push({ type: "pair", a, o });
    flow(a, o, 4); flow(o, toMix[S - 1], 4);
    if (product === "coke") { if (!c.direct) flow("leaf", a, 10); } else flow("cs" + (Math.floor(i / 4) + 1), a, 2);
  }
  for (let i = 1; i <= n; i++) {
    const step = since((s) => s.mix >= n - i + 1), at = (s) => recipes[s][i - 1 - (n - steps[s].mix)];
    add("m" + i, "mixer", "Mixing Station " + i, "Mixer " + i, { step, to: steps.map(() => (i < n ? "m" + (i + 1) : "pack")), ing: steps.map((_, s) => at(s) || null) });
    add("i" + i, n === 8 ? "closet" : c.small ? "srack" : "rack", "Ingredient storage " + i, "", { step, holds: "ing", ing: steps.map((_, s) => at(s) || null) });
    flow("i" + i, "m" + i, 10); if (i < n) flow("m" + i, "m" + (i + 1), 10); else flow("m" + i, "pack", 10);
  }
  for (let i = 1; i <= n; i += 2) modules.push(i < n ? { type: "mix", m: ["m" + i, "m" + (i + 1)], r: ["i" + i, "i" + (i + 1)] } : { type: "mix", m: ["m" + i], r: ["i" + i] });
  add("pack", "pack", "Packaging Station", "Packaging", { to: steps.map(() => "fin") });
  add("jars", "srack", "Jar rack", "Jars", { holds: "jars" });
  add("fin", n === 8 ? "closet" : c.small ? "srack" : "rack", "Finished product", "Finished", { holds: "finished" });
  modules.push({ type: "single", k: "pack" }, { type: "single", k: "jars" }, { type: "single", k: "fin" });
  flow("jars", "pack", 4); flow("pack", "fin", 3);
  if (product !== "weed" && c.cans) for (let i = 1; i <= c.cans; i++) { add("t" + i, "trash", "Trash Can " + i, "Can", { step: S }); modules.push({ type: "single", k: "t" + i }); }

  // Crew
  const nC = Math.max(c.cookC?.length || 0, c.mixC?.length || 0); let pi = 0, mi = 1;
  for (let i = 0; i < nC; i++) {
    const st = []; for (let j = 0; j < (c.cookC?.[i] || 0); j++, pi++) st.push(cook + L[pi], "o" + L[pi]);
    for (let j = 0; j < (c.mixC?.[i] || 0); j++) st.push("m" + mi++);
    workers.push({ id: "c" + (i + 1), role: "chemist", step: Math.min(...st.map((k) => items.find((x) => x.k === k).step)), stations: st });
  }
  if (c.H) {
    // Handler 1 packs and runs the first step alone. After that the routes are split evenly, neighbours together.
    const stepOf = (k) => items.find((x) => x.k === k).step;
    const first = [{ from: "jars", to: "pack", step: 1 }];
    if (product === "shroom") first.push({ from: "spsup", to: "sp1", step: 1 });
    const cooks = [];
    if (product === "meth") for (let i = 0; i < c.pairs; i++) cooks.push(["cs" + (Math.floor(i / 4) + 1), "c" + L[i]]);
    if (product === "coke" && !c.direct) for (let i = 0; i < c.pairs; i++) cooks.push(["leaf", "k" + L[i]]);
    const alone = c.H > 1 && S > 1, solo = [];
    if (c.raw && !steps[0].mix) solo.push({ from: "raw", to: "pack", step: 1, until: since((q) => q.mix) - 1 });
    if (alone) for (const [from, to] of cooks) if (stepOf(to) === 1) solo.push({ from, to, step: 1, until: 1 });
    const rest = [];
    for (let i = n; i >= 1; i--) rest.push([{ from: "i" + i, to: "m" + i, step: stepOf("m" + i) }]);
    if (n && c.raw) { const legs = []; steps.forEach((q, x) => { if (q.mix && rawTo[x] !== rawTo[x - 1]) legs.push({ from: "raw", to: rawTo[x], step: x + 1 }); }); legs.forEach((q, i) => { if (legs[i + 1]) q.until = legs[i + 1].step - 1; }); rest.push(legs); }
    if (product === "shroom") for (let b = 2; b <= c.B.length; b++) rest.push([{ from: "spsup", to: "sp" + b, step: stepOf("sp" + b) }]);
    for (const [from, to] of cooks) rest.push([{ from, to, step: alone ? Math.max(2, stepOf(to)) : stepOf(to) }]);
    const hs = Array.from({ length: c.H }, (_, i) => ({ role: "handler", stations: i ? [] : ["pack"], routes: i ? [] : [...first, ...solo] }));
    let left = rest.length, used = first.length;
    for (let h = 0; h < c.H; h++) {
      let room = Math.min(5, Math.ceil((left + (h ? 0 : used)) / (c.H - h))) - (h ? 0 : used);
      while (room-- > 0 && rest.length) { hs[h].routes.push(...rest.shift()); left--; }
    }
    if (rest.length) throw Error(id + ": handlers have no room for " + rest.length + " routes");
    for (const h of hs) h.step = h === hs[0] ? 1 : Math.min(...h.routes.map((q) => q.step));
    hs.sort((x, y) => x.step - y.step).forEach((h, i) => { h.id = "h" + (i + 1); workers.push(h); });
  }
  if (c.cans) workers.push({ id: "x1", role: "cleaner", step: S, stations: Array.from({ length: c.cans }, (_, i) => "t" + (i + 1)) });
  for (const w of workers) { add("lk_" + w.id, "locker", "Locker", w.id.toUpperCase(), { step: w.step, owner: w.id }); }
  if (workers.length) modules.push({ type: "lockers", k: workers.map((w) => "lk_" + w.id) });

  const steppedRank = steps.map((_, s) => {
    const here = items.filter((i) => i.step <= s + 1 && i.t !== "closet").map((i) => ITEMS[i.t].rank).concat(PRODUCTS[product].rank, recipes[s].map((g) => INGREDIENTS[g].rank));
    if (property === "motel-room" && workers.length === 0) here.push("Hoodlum I");
    return here.reduce((a, r) => (rankValue(r) > rankValue(a) ? r : a));
  });
  return { id, property, product, kind, steps, recipes, ranks: steppedRank, items, modules, workers, flows, config: c, limit: PROPERTIES[property].workers };
}

// No production: a bed and big closets, for a room you can't hire anyone in.
function stash(id, property, config) {
  const step = 1, items = [
    { k: "bed", t: "sleep", name: "Bed", short: "Bed", step, note: "Sleep here to end the day and save." },
    { k: "s1", t: "closet", name: "Finished jars", short: "Finished", step, note: "Jars ready for dealers and customers." },
    { k: "s2", t: "closet", name: "Mixing ingredients", short: "Ingredients", step, note: "Bulk ingredients for the mix lines in your other properties." },
    { k: "s3", t: "closet", name: "Growing supplies", short: "Growing", step, note: "Seeds, soil, fertilizer and mushroom supplies." },
    { k: "s4", t: "closet", name: "Jars and gear", short: "Jars, gear", step, note: "Empty jars, spare lights, racks and stations." },
  ];
  return { id, property, product: "weed", kind: "stash", steps: [{ mix: 0 }], recipes: [[]], ranks: ["Bagman I"], items, modules: items.map((i) => ({ type: "single", k: i.k })), workers: [], flows: [["bed", "s1", 2], ["s1", "s2", 4], ["s2", "s3", 4], ["s3", "s4", 4]], config, limit: 0 };
}
export const IDS = Object.keys(CONFIG);
