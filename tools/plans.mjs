// What each full setup contains: pieces, crew, routes and build steps. No positions here; layouts.mjs draws the rooms.
import { ITEMS, PRODUCTS, rankValue } from "../lib/game.js";
import { INGREDIENTS } from "../lib/mix.js";
import { PROPERTIES } from "../lib/properties.js";

export const RECIPES = {
  weed: { 1: ["Viagor"], 2: ["Cuke", "Mega Bean"], 3: ["Viagor", "Cuke", "Mega Bean"], 4: ["Banana", "Cuke", "Horse Semen", "Mega Bean"], 5: ["Banana", "Cuke", "Viagor", "Horse Semen", "Mega Bean"], 6: ["Cuke", "Paracetamol", "Gasoline", "Cuke", "Mega Bean", "Battery"], 7: ["Cuke", "Energy Drink", "Paracetamol", "Gasoline", "Cuke", "Mega Bean", "Battery"], 8: ["Paracetamol", "Banana", "Gasoline", "Cuke", "Mega Bean", "Battery", "Banana", "Cuke"] },
  meth: { 1: ["Viagor"], 2: ["Viagor", "Horse Semen"], 3: ["Cuke", "Viagor", "Mega Bean"], 4: ["Banana", "Cuke", "Horse Semen", "Mega Bean"], 5: ["Banana", "Cuke", "Viagor", "Horse Semen", "Mega Bean"], 6: ["Cuke", "Paracetamol", "Gasoline", "Cuke", "Mega Bean", "Battery"], 7: ["Motor Oil", "Cuke", "Paracetamol", "Gasoline", "Cuke", "Battery", "Mega Bean"], 8: ["Banana", "Cuke", "Paracetamol", "Gasoline", "Cuke", "Battery", "Horse Semen", "Mega Bean"] },
  shroom: { 1: ["Viagor"], 2: ["Cuke", "Mega Bean"], 3: ["Cuke", "Viagor", "Mega Bean"], 4: ["Banana", "Cuke", "Horse Semen", "Mega Bean"], 5: ["Banana", "Cuke", "Viagor", "Horse Semen", "Mega Bean"], 6: ["Cuke", "Paracetamol", "Gasoline", "Cuke", "Mega Bean", "Battery"], 7: ["Motor Oil", "Cuke", "Paracetamol", "Gasoline", "Cuke", "Battery", "Mega Bean"], 8: ["Banana", "Cuke", "Paracetamol", "Gasoline", "Cuke", "Battery", "Horse Semen", "Mega Bean"] },
  coke: { 1: ["Horse Semen"], 2: ["Addy", "Horse Semen"], 3: ["Viagor", "Addy", "Horse Semen"], 4: ["Banana", "Cuke", "Horse Semen", "Mega Bean"], 5: ["Mega Bean", "Cuke", "Banana", "Horse Semen", "Iodine"], 6: ["Viagor", "Mega Bean", "Cuke", "Banana", "Horse Semen", "Iodine"], 7: ["Motor Oil", "Cuke", "Paracetamol", "Gasoline", "Cuke", "Battery", "Mega Bean"], 8: ["Motor Oil", "Cuke", "Paracetamol", "Gasoline", "Cuke", "Battery", "Horse Semen", "Mega Bean"] },
};

// The best ones for the other weed seeds. The setups all grow Granddaddy Purple, which RECIPES.weed is for.
export const SEEDS = {
  "OG Kush": { 1: ["Mouth Wash"], 2: ["Cuke", "Mega Bean"], 3: ["Cuke", "Viagor", "Mega Bean"], 4: ["Cuke", "Viagor", "Mouth Wash", "Mega Bean"], 5: ["Mega Bean", "Cuke", "Banana", "Horse Semen", "Iodine"], 6: ["Viagor", "Mega Bean", "Cuke", "Banana", "Horse Semen", "Iodine"], 7: ["Banana", "Gasoline", "Cuke", "Mega Bean", "Battery", "Banana", "Cuke"], 8: ["Banana", "Gasoline", "Paracetamol", "Cuke", "Mega Bean", "Battery", "Cuke", "Banana"] },
  "Sour Diesel": { 1: ["Iodine"], 2: ["Viagor", "Iodine"], 3: ["Viagor", "Iodine", "Horse Semen"], 4: ["Cuke", "Mega Bean", "Iodine", "Motor Oil"], 5: ["Cuke", "Viagor", "Mega Bean", "Iodine", "Motor Oil"], 6: ["Banana", "Cuke", "Horse Semen", "Mega Bean", "Iodine", "Motor Oil"], 7: ["Banana", "Cuke", "Viagor", "Horse Semen", "Mega Bean", "Iodine", "Motor Oil"], 8: ["Cuke", "Iodine", "Banana", "Gasoline", "Cuke", "Viagor", "Mega Bean", "Banana"] },
  "Green Crack": { 1: ["Mega Bean"], 2: ["Viagor", "Mega Bean"], 3: ["Banana", "Horse Semen", "Iodine"], 4: ["Gasoline", "Cuke", "Viagor", "Mega Bean"], 5: ["Paracetamol", "Gasoline", "Cuke", "Mega Bean", "Battery"], 6: ["Paracetamol", "Mega Bean", "Motor Oil", "Cuke", "Mega Bean", "Battery"], 7: ["Paracetamol", "Cuke", "Gasoline", "Cuke", "Mega Bean", "Chili", "Battery"], 8: ["Paracetamol", "Banana", "Gasoline", "Cuke", "Mega Bean", "Battery", "Cuke", "Banana"] },
};

// B: botanists, each [plants, dryers]. pairs: cook pairs. mix: mixers in the chain. cookC / mixC: pairs and mixers per chemist.
// H: handlers. air: air pots instead of moisture-preserving ones. press: the full line ends in a brick press.
// share: which supplies rack each botanist uses. spawn: which botanists run a spawn station. cs: cook pairs per chemical rack.
// ovens: fewer lab ovens than chemistry stations, for rooms you run yourself. Three ovens keep up with four stations.
// leaf: leaves wait on a rack and handlers load the cauldrons. Without it the drying racks feed the cauldrons directly.
// ac: heaters or coolers per bay when it needs more than one.
// recipe: this room's own recipe, when the best one needs a higher rank than the rest of it.
// steps: which botanists, cook pairs and mixers exist at each build step.
const line = { mix: 8, raw: true, press: true }, MIX4 = [2, 2, 2, 2];
export const CONFIG = {
  "motel-room-weed": { hand: true, B: [[4, 2]], mix: 0, one: true },
  "motel-room-meth": { hand: true, pairs: 2, mix: 0, one: true },
  "motel-room-shroom": { hand: true, B: [[3, 1]], mix: 0, one: true },
  "motel-room-coke": { hand: true, B: [[3, 0]], pairs: 1, mix: 0, one: true },
  "motel-room-stash": { hand: true, stash: true, mix: 0, one: true },

  "sweatshop-weed": { B: [[4, 4]], mix: 0, one: true, handPack: true },
  "sweatshop-shroom": { B: [[4, 3]], mix: 0, one: true, handPack: true },
  "sweatshop-meth": { pairs: 2, cookC: [2], mix: 0, one: true, handPack: true },
  "sweatshop-coke": { air: true, B: [[4, 2]], pairs: 1, mix: 0, one: true, handPack: true, handCook: true },

  "sewer-office-shroom": { hand: true, B: [[4, 2], [2, 1]], share: [1, 1], spawn: [1, 0], ac: [0, 0], mix: 3, press: true, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 3 }] },
  "sewer-office-weed": { hand: true, B: [[3, 2], [3, 2]], share: [1, 1], mix: 3, press: true, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 3 }] },
  "sewer-office-meth": { hand: true, pairs: 4, ovens: 3, mix: 3, press: true, steps: [{ pairs: 2, mix: 0 }, { pairs: 4, mix: 3 }] },
  "sewer-office-stash": { hand: true, stash: true, mix: 0, one: true },
  "sewer-office-coke": { hand: true, air: true, B: [[6, 2]], ac: [0], pairs: 1, mix: 3, press: true, steps: [{ B: 1, pairs: 1, mix: 0 }, { B: 1, pairs: 1, mix: 3 }] },

  "storage-unit-weed": { B: [[4, 3]], mix: 3, mixC: [3], H: 1, small: true, steps: [{ B: 1, mix: 0 }, { B: 1, mix: 3 }] },
  "storage-unit-shroom": { B: [[4, 2]], mix: 2, mixC: [2], H: 1, small: true, steps: [{ B: 1, mix: 0 }, { B: 1, mix: 2 }] },
  "storage-unit-meth": { pairs: 3, cookC: [2, 1], mix: 1, mixC: [0, 1], H: 1, small: true, steps: [{ pairs: 2, mix: 0 }, { pairs: 3, mix: 1 }] },
  "storage-unit-coke": { air: true, B: [[4, 2]], pairs: 1, cookC: [1], mix: 1, mixC: [1], H: 1, small: true, steps: [{ B: 1, pairs: 1, mix: 0 }, { B: 1, pairs: 1, mix: 1 }] },
  "storage-unit-line": { mix: 4, recipe: ["Viagor", "Banana", "Mega Bean", "Cuke"], mixC: [2, 2], H: 1, raw: true, small: true, press: true, one: true },

  "bungalow-weed": { B: [[4, 4], [4, 4]], mix: 4, mixC: [2, 2], H: 1, press: true, steps: [{ B: 1, mix: 0 }, { B: 1, mix: 4 }, { B: 2, mix: 4 }] },
  "bungalow-shroom": { B: [[4, 3], [4, 3]], mix: 4, mixC: [4], H: 2, raw: true, press: true, steps: [{ B: 1, mix: 0 }, { B: 1, mix: 4 }, { B: 2, mix: 4 }] },
  "bungalow-meth": { pairs: 4, cookC: [2, 2], mix: 4, mixC: [0, 0, 4], H: 2, raw: true, press: true, steps: [{ pairs: 2, mix: 0 }, { pairs: 2, mix: 4 }, { pairs: 4, mix: 4 }] },
  "bungalow-coke": { air: true, B: [[4, 2], [4, 2]], pairs: 2, cookC: [2], mix: 4, mixC: [0, 4], H: 1, press: true, steps: [{ B: 1, pairs: 1, mix: 0 }, { B: 1, pairs: 1, mix: 4 }, { B: 2, pairs: 2, mix: 4 }] },

  "barn-weed": { ...line, B: [[4, 4], [4, 4], [4, 4]], mixC: MIX4, H: 2, cans: 3, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 4 }, { B: 3, mix: 8 }] },
  "barn-shroom": { ...line, B: [[4, 3], [5, 3], [5, 3], [5, 3]], share: [1, 1, 1, 1], spawn: [1, 0, 0, 0], mixC: MIX4, H: 2, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 4 }, { B: 4, mix: 8 }] },
  "barn-meth": { ...line, pairs: 8, cookC: [2, 2, 1, 1, 1, 1], mixC: [0, 0, 2, 2, 2, 2], H: 4, cs: [4, 4], steps: [{ pairs: 2, mix: 0 }, { pairs: 4, mix: 4 }, { pairs: 8, mix: 8 }] },
  "barn-coke": { ...line, air: true, B: [[5, 3], [5, 3], [5, 3]], ac: [1, 1, 2], pairs: 5, cookC: [2, 2, 1], mixC: [0, 0, 2, 3, 3], H: 2, steps: [{ B: 1, pairs: 2, mix: 0 }, { B: 2, pairs: 3, mix: 4 }, { B: 3, pairs: 5, mix: 8 }] },

  "docks-warehouse-weed": { ...line, B: [[4, 4], [4, 4], [4, 4], [4, 4]], mixC: MIX4, H: 3, cans: 4, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 4 }, { B: 4, mix: 8 }] },
  "docks-warehouse-shroom": { ...line, B: [[4, 3], [5, 3], [5, 3], [5, 3], [4, 3]], share: [1, 1, 1, 2, 2], spawn: [1, 0, 0, 0, 1], mixC: MIX4, H: 3, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 4 }, { B: 5, mix: 8 }] },
  "docks-warehouse-meth": { ...line, pairs: 11, cookC: [2, 2, 2, 2, 1, 1, 1], mixC: [0, 0, 0, 0, 2, 2, 2, 2], H: 4, cs: [4, 4, 3], steps: [{ pairs: 2, mix: 0 }, { pairs: 6, mix: 4 }, { pairs: 11, mix: 8 }] },
  "docks-warehouse-coke": { ...line, air: true, leaf: true, B: [[5, 3], [5, 3], [5, 3], [5, 3]], pairs: 6, cookC: [2, 1, 1, 1, 1], mixC: [0, 2, 2, 2, 2], H: 3, steps: [{ B: 1, pairs: 2, mix: 0 }, { B: 2, pairs: 3, mix: 4 }, { B: 4, pairs: 6, mix: 8 }] },

  "manor-weed": { ...line, B: [[4, 4], [4, 4], [4, 4], [4, 4]], mixC: MIX4, H: 3, cans: 4, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 4 }, { B: 4, mix: 8 }] },
  "manor-shroom": { ...line, B: [[4, 3], [5, 3], [5, 3], [4, 3], [4, 3]], share: [1, 1, 2, 2, 3], spawn: [1, 0, 0, 1, 1], mixC: MIX4, H: 3, steps: [{ B: 1, mix: 0 }, { B: 2, mix: 4 }, { B: 5, mix: 8 }] },
  "manor-meth": { ...line, pairs: 11, cookC: [2, 2, 2, 2, 1, 1, 1], mixC: [0, 0, 0, 0, 2, 2, 2, 2], H: 4, cs: [4, 4, 3], steps: [{ pairs: 2, mix: 0 }, { pairs: 6, mix: 4 }, { pairs: 11, mix: 8 }] },
  "manor-coke": { ...line, air: true, leaf: true, B: [[5, 3], [5, 3], [5, 3]], pairs: 4, cookC: [2, 2], mixC: [0, 0, 2, 3, 3], H: 3, cans: 2, steps: [{ B: 1, pairs: 1, mix: 0 }, { B: 2, pairs: 2, mix: 4 }, { B: 3, pairs: 4, mix: 8 }] },
};

const L = "ABCDEFGHIJKL";
// split: which routes each handler takes, as positions in the route list. Without one they are shared out in order;
// room.mjs tries other ways and keeps the best.
export function plan(id, split) {
  const [, property, kind] = id.match(/^(.*)-(weed|meth|shroom|coke|line|stash)$/), c = CONFIG[id], product = PRODUCTS[kind] ? kind : "weed";
  if (c.stash) return stash(id, property, c);
  const steps = c.steps || [{ B: c.B?.length || 0, pairs: c.pairs || 0, mix: c.mix }], S = steps.length;
  const items = [], modules = [], workers = [];
  const add = (k, t, name, short, o = {}) => { const i = { k, t, name, short, step: 1, ...o }; items.push(i); return k; };
  const since = (test) => steps.findIndex(test) + 1;
  const grow = product === "shroom" ? "bed" : c.air ? "air" : "pot", n = c.mix, plantName = { pot: "Pot", air: "Air Pot", bed: "Mushroom Bed" }[grow];
  // The line ends in the packaging station until the full step, then in the brick press.
  const last = steps.map((_, s) => (c.press && s === S - 1 ? "press" : "pack"));
  const recipes = steps.map((s) => (s.mix ? c.recipe || RECIPES[product][s.mix] : []));

  // Where finished-but-unmixed product goes. Later targets are used until the earlier ones are built.
  const mixIn = (s, x) => (s.mix ? "m" + (n - s.mix + 1) : last[x]);
  const rawTo = steps.map(mixIn);
  const toMix = c.raw ? steps.map(() => "raw") : rawTo;

  const cook = product === "coke" ? "k" : "c";
  const stepOfB = (b) => (c.steps ? since((s) => s.B > b) : 1);
  // Leaves go straight from the drying racks to the cauldrons. Busy racks pick first, then the quietest cauldron close by.
  const dryAll = (c.B || []).flatMap(([n, d], b) => Array.from({ length: d }, (_, i) => ({ step: stepOfB(b), pots: Array.from({ length: n }, (_, j) => Math.floor((j * d) / n)).filter((j) => j === i).length })));
  const leafTo = steps.map((q, x) => {
    const now = dryAll.map((d, i) => ({ ...d, i })).filter((d) => d.step <= x + 1), busy = Array(q.pairs || 1).fill(0), out = {};
    for (const d of [...now].sort((a, b) => b.pots - a.pots || a.i - b.i)) {
      const near = (k) => Math.abs((now.indexOf(d) + 0.5) / now.length - (k + 0.5) / busy.length);
      const k = busy.map((_, j) => j).reduce((a, b) => (busy[b] < busy[a] || (busy[b] === busy[a] && near(b) < near(a)) ? b : a)); busy[k] += d.pots; out[d.i] = "k" + L[k];
    }
    return out;
  });
  const supOf = (b) => "sup" + (c.share?.[b] || b + 1), racks = new Set((c.B || []).map((_, b) => supOf(b)));
  for (const k of racks) { const users = c.B.map((_, b) => b).filter((b) => supOf(b) === k), no = racks.size > 1 ? " " + k.slice(3) : ""; add(k, c.share ? "closet" : c.hand ? "srack" : c.supRack || "mrack", "Supplies rack" + no, no ? "Sup" + no : "Supplies", { step: Math.min(...users.map(stepOfB)), holds: "supplies" }); }
  (c.B || []).forEach(([plants, dryers], b) => {
    const step = stepOfB(b), no = (i) => c.B.slice(0, b).reduce((a, x) => a + x[i], 0), sup = supOf(b);
    const w = c.hand ? null : { id: "b" + (b + 1), role: "botanist", step, stations: [], supplies: sup };
    const mod = { type: "bay", id: b + 1, plants: [], dryers: [], air: [], sup };
    for (let i = 0; i < dryers; i++) {
      const j = no(1) + i, k = "d" + (j + 1); mod.dryers.push(k);
      add(k, "dry", `Drying Rack ${j + 1}`, `D${j + 1}`, { step: product === "weed" && S > 1 ? Math.max(2, step) : step, to: product !== "coke" ? toMix : c.leaf ? steps.map(() => "leaf") : leafTo.map((m) => m[j] || "kA") });
    }
    for (let i = 0; i < plants; i++) {
      const k = "p" + (no(0) + i + 1), to = dryers ? steps.map((_, x) => (product === "weed" && S > 1 && !x ? toMix[0] : mod.dryers[Math.min(dryers - 1, Math.floor((i * dryers) / plants))])) : product === "coke" ? steps.map(() => "kA") : toMix;
      mod.plants.push(k); add(k, grow, `${plantName} ${no(0) + i + 1}`, `${grow === "bed" ? "B" : "P"}${no(0) + i + 1}`, { step, to });
    }
    const kindAir = { coke: ["heat", "Heater", "Heat"], shroom: ["cool", "Cooler", "Cool"] }[product];
    if (kindAir) for (let i = 0; i < (c.ac?.[b] ?? 1); i++) { const j = items.filter((x) => x.t === kindAir[0]).length + 1; mod.air.push(add("ac" + j, kindAir[0], `${kindAir[1]} ${j}`, kindAir[2], { step })); }
    if (product === "weed" && c.cans > b) add("t" + (b + 1), "trash", `Trash Can ${b + 1}`, "Can", { step: S });
    modules.push(mod);
    if (w) { w.stations.push(...(product === "shroom" && (!c.spawn || c.spawn[b]) ? ["sp" + (b + 1)] : []), ...mod.plants, ...mod.dryers); workers.push(w); }
  });
  if (product === "shroom") {
    // A spawn station fills the supplies rack that its own botanist and the neighbours plant from.
    const who = c.B.map((_, b) => b).filter((b) => !c.spawn || c.spawn[b]);
    add("spsup", "srack", "Spawn supplies rack", "Grain", { holds: "spawn" });
    who.forEach((b, i) => add("sp" + (b + 1), "spawn", "Mushroom Spawn Station" + (who.length > 1 ? ` ${i + 1}` : ""), "Spawn" + (who.length > 1 ? ` ${i + 1}` : ""), { step: stepOfB(b), to: steps.map(() => supOf(b)) }));
  }
  if (c.leaf) add("leaf", "rack", "Leaf and gasoline rack", "Leaf + gas", { holds: "leaf" });
  if (c.raw) add("raw", "rack", `Plain ${PRODUCTS[product].name.toLowerCase()} rack`, "Plain", { holds: "raw" });
  // Each chemical rack feeds the cook pairs beside it.
  const csOf = product === "meth" ? (c.cs || []).flatMap((count, r) => Array(count).fill(r + 1)) : [], csFor = (i) => "cs" + (csOf[i] || Math.floor(i / 4) + 1);
  const chemRacks = product === "meth" ? c.cs?.length || Math.ceil((c.pairs || 0) / 4) : 0;
  for (let i = 0; i < chemRacks; i++) { add("cs" + (i + 1), c.hand ? "srack" : "rack", chemRacks > 1 ? `Chemical rack ${i + 1}` : "Chemical rack", chemRacks > 1 ? `Sup ${i + 1}` : "Chemicals", { holds: "chem", step: i ? since((s) => s.pairs > (c.cs ? c.cs.slice(0, i).reduce((a, b) => a + b, 0) : i * 4)) : 1 }); }
  for (let i = 0; i < (c.pairs || 0); i++) {
    const step = c.steps ? since((s) => s.pairs > i) : 1, a = cook + L[i], o = "o" + L[i], many = c.pairs > 1, ovens = c.ovens || c.pairs;
    add(a, product === "coke" ? "cauldron" : "chem", (product === "coke" ? "Cauldron" : "Chemistry Station") + (many ? " " + L[i] : ""), (product === "coke" ? "Cauldron" : "Chem") + (many ? " " + L[i] : ""), { step, to: steps.map((q) => "o" + L[Math.max(0, i - Math.max(0, (q.pairs || c.pairs) - ovens))]) });
    if (i < ovens) add(o, "oven", "Lab Oven" + (many ? " " + L[i] : ""), "Oven" + (many ? " " + L[i] : ""), { step, to: toMix });
  }
  for (let i = 1; i <= n; i++) {
    const step = since((s) => s.mix >= n - i + 1), at = (s) => recipes[s][i - 1 - (n - steps[s].mix)];
    add("m" + i, "mixer", "Mixing Station " + i, "Mixer " + i, { step, to: steps.map((_, s) => (i < n ? "m" + (i + 1) : last[s])), ing: steps.map((_, s) => at(s) || null) });
    add("i" + i, n >= 4 ? "closet" : c.small ? "srack" : "rack", "Ingredient storage " + i, "", { step, holds: "ing", ing: steps.map((_, s) => at(s) || null) });
  }
  add("pack", "pack", "Packaging Station", "Packaging", { to: steps.map(() => "fin") });
  if (c.press) add("press", "press", "Brick Press", "Press", { step: S, to: steps.map(() => "fin") });
  add("jars", "srack", "Jar rack", "Jars", { holds: "jars" });
  add("fin", n === 8 ? "closet" : c.small ? "srack" : "rack", "Finished product", "Finished", { holds: "finished" });
  if (product !== "weed" && c.cans) for (let i = 1; i <= c.cans; i++) { add("t" + i, "trash", "Trash Can " + i, "Can", { step: S }); }

  // Crew
  const nC = Math.max(c.cookC?.length || 0, c.mixC?.length || 0); let pi = 0, mi = 1;
  for (let i = 0; i < nC; i++) {
    const st = []; for (let j = 0; j < (c.cookC?.[i] || 0); j++, pi++) st.push(cook + L[pi], "o" + L[pi]);
    for (let j = 0; j < (c.mixC?.[i] || 0); j++) st.push("m" + mi++);
    workers.push({ id: "c" + (i + 1), role: "chemist", step: Math.min(...st.map((k) => items.find((x) => x.k === k).step)), stations: st });
  }
  if (c.H) {
    // Handler 1 packs and runs the first step alone. After that the routes are split evenly, neighbours together.
    const stepOf = (k) => items.find((x) => x.k === k).step, spawns = items.filter((i) => i.t === "spawn").map((i) => i.k);
    const cooks = product === "meth" || c.leaf ? Array.from({ length: c.pairs }, (_, i) => [c.leaf ? "leaf" : csFor(i), cook + L[i]]) : [];
    const rest = [], alone = c.H > 1 && S > 1, early = [];
    for (let i = n; i >= 1; i--) rest.push([{ from: "i" + i, to: "m" + i, step: stepOf("m" + i) }]);
    if (n && c.raw) { const legs = []; steps.forEach((q, x) => { if (q.mix && rawTo[x] !== rawTo[x - 1]) legs.push({ from: "raw", to: rawTo[x], step: x + 1 }); }); legs.forEach((q, i) => { if (legs[i + 1]) q.until = legs[i + 1].step - 1; }); rest.push(legs); }
    for (const k of spawns) rest.push([{ from: "spsup", to: k, step: stepOf(k) > 1 ? stepOf(k) : alone ? 2 : 1 }]);
    for (const [from, to] of cooks) rest.push([{ from, to, step: stepOf(to) > 1 ? stepOf(to) : alone ? 2 : 1 }]);
    // Jar runs stop once bricks take over, unless a handler has a route to spare.
    const spare = c.H * 5 - rest.length; if (spare < 0) throw Error(`${id}: ${rest.length} routes for ${c.H} handlers`);
    const jars = spare ? [{ from: "jars", to: "pack", step: 1 }] : S > 1 ? [{ from: "jars", to: "pack", step: 1, until: S - 1 }] : [];
    if (c.raw && !steps[0].mix) early.push({ from: "raw", to: "pack", step: 1, until: since((q) => q.mix) - 1 });
    if (alone) for (const [from, to] of [...spawns.map((k) => ["spsup", k]), ...cooks]) if (stepOf(to) === 1) early.push({ from, to, step: 1, until: 1 });
    const hs = Array.from({ length: c.H }, (_, i) => ({ role: "handler", stations: i ? [] : c.press ? ["pack", "press"] : ["pack"], routes: i ? [] : [...jars, ...early] }));
    // The packer gets a route less than the others when there is room for it.
    const total = rest.length + (spare ? 1 : 0), share = hs.map((_, h) => Math.floor(total / c.H) + (h >= c.H - (total % c.H) ? 1 : 0)); if (spare) share[0]--;
    let at = 0; const mine = split || share.map((n) => Array.from({ length: n }, () => at++));
    hs.forEach((w, h) => { for (const i of mine[h]) w.routes.push(...rest[i]); w.mine = mine[h]; });
    for (const h of hs) h.step = h === hs[0] ? 1 : Math.min(...h.routes.map((q) => q.step), S);
    hs.sort((x, y) => x.step - y.step).forEach((h, i) => { h.id = "h" + (i + 1); workers.push(h); });
  }
  if (c.cans) workers.push({ id: "x1", role: "cleaner", step: S, stations: Array.from({ length: c.cans }, (_, i) => "t" + (i + 1)) });
  for (const w of workers) add("lk_" + w.id, "locker", "Locker", w.id.toUpperCase(), { step: w.step, owner: w.id });

  const steppedRank = steps.map((_, s) => {
    const here = items.filter((i) => i.step <= s + 1 && !["closet", "press"].includes(i.t)).map((i) => ITEMS[i.t].rank).concat(PRODUCTS[product].rank, recipes[s].map((g) => INGREDIENTS[g].rank));
    if (property === "motel-room" && workers.length === 0) here.push("Hoodlum I");
    return here.reduce((a, r) => (rankValue(r) > rankValue(a) ? r : a));
  });
  return { id, property, product, kind, steps, recipes, ranks: steppedRank, items, modules, workers, config: c, limit: PROPERTIES[property].workers };
}

// No production: a room you can't hire anyone in, kept for storage and for packing by hand.
const PACK = [
  { k: "pack", t: "pack", name: "Packaging Station", short: "Packaging", note: "Fill jars by hand here. It also splits bricks back into loose product." },
  { k: "press", t: "press", name: "Brick Press", short: "Press", note: "Turns 20 loose units into one brick, with no jars to buy. Dealers take bricks as they are." },
];
const sells = (k, name, n) => ({ k, t: "closet", name, short: name, note: `Finished ${n} for your dealers and your own customers.`, keep: { Bricks: 12, "Filled jars": 8 } });
const STASH = {
  "motel-room": { note: "This split covers weed, shrooms and cocaine. If you run meth, keep acid, phosphorus and pseudo in place of what you don't use. If you fill jars here, use two of the jar slots for empty ones.", items: [
    { k: "bed", t: "sleep", name: "Bed", short: "Bed", own: true, note: "The room comes with this one, so just move it here. Sleep in it to end the day and save." },
    { k: "s1", t: "closet", name: "Finished product", short: "Finished", note: "Bricks for your dealers and jars for your own customers.", keep: { Bricks: 12, "Filled jars": 8 } },
    { k: "s2", t: "closet", name: "Mixing ingredients", short: "Ingredients", note: "Bulk ingredients for the mix lines in your other properties.", keep: { Cuke: 4, Banana: 3, Paracetamol: 2, Gasoline: 2, "Mega Bean": 2, Battery: 2, "Horse Semen": 2, "Motor Oil": 2, Viagor: 1 } },
    { k: "s3", t: "closet", name: "Growing supplies", short: "Growing", note: "Seeds, soil, fertilizer and mushroom supplies.", keep: { "Coca Seed": 4, "Granddaddy Purple Seed": 3, "Extra Long-Life Soil": 3, Fertilizer: 4, "Mushroom Substrate": 2, "Spore Syringe": 2, "Grain Bag": 2 } },
    ...PACK,
  ] },
  "sewer-office": { note: "The back wall is what you sell, the middle is what you mix with, and the front is what you grow and cook with. Skip the closets for products you don't make.", items: [
    { k: "bed", t: "sleep", name: "Bed", short: "Bed", own: true, note: "The room comes with this one, so just move it here. Sleep in it to end the day and save." },
    sells("s1", "Weed", "weed"), sells("s2", "Shrooms", "shrooms"), sells("s3", "Meth", "meth"), sells("s4", "Cocaine", "cocaine"),
    { k: "s5", t: "closet", name: "Most used ingredients", short: "Mix 1", note: "Three ingredients that almost every eight-step mix needs.", keep: { Cuke: 8, Banana: 6, Paracetamol: 6 } },
    { k: "s6", t: "closet", name: "More ingredients", short: "Mix 2", note: "The other half of the eight-step mixes.", keep: { "Mega Bean": 5, "Horse Semen": 5, Battery: 5, Gasoline: 5 } },
    { k: "s7", t: "closet", name: "Extra ingredients and jars", short: "Mix 3", note: "For the shorter mixes and the packaging station.", keep: { Viagor: 5, "Motor Oil": 5, Addy: 5, Jar: 5 } },
    { k: "s8", t: "closet", name: "Seeds and soil", short: "Seeds", note: "For the pots in any room, both weed and coca.", keep: { "Granddaddy Purple Seed": 4, "Coca Seed": 4, "Extra Long-Life Soil": 4, Fertilizer: 8 } },
    { k: "s9", t: "closet", name: "Mushroom supplies", short: "Spores", note: "For the mushroom beds in any room.", keep: { "Spore Syringe": 5, "Grain Bag": 5, "Mushroom Substrate": 5, Fertilizer: 5 } },
    { k: "s10", t: "closet", name: "Meth supplies", short: "Chems", note: "One of each makes a batch of 10.", keep: { Acid: 6, Phosphorus: 6, Pseudo: 6 } },
    ...PACK,
  ] },
};
function stash(id, property, config) {
  const { items, note } = STASH[property];
  return { id, property, product: "weed", kind: "stash", note, steps: [{ mix: 0 }], recipes: [[]], ranks: ["Bagman I"], items: items.map((i) => ({ step: 1, ...i })), modules: [], workers: [], config, limit: 0 };
}
export const IDS = Object.keys(CONFIG);
