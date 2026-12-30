// Draws every view of the site without a browser and reads what it says.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { SETUPS, SEEDS } from "../data/setups.js";
import { PROPERTIES } from "../lib/properties.js";
import { ITEMS, LIGHT, SHOPS, rankValue, stackOf } from "../lib/game.js";
import { mix, STRAINS } from "../lib/mix.js";
import { shelves, shopping } from "../lib/shelves.js";

const els = {}, on = {}, kept = {}, el = () => ({ innerHTML: "", textContent: "", style: {}, dataset: {}, clientWidth: 800, setAttribute() {}, addEventListener() {}, focus() {}, insertAdjacentHTML() {}, scrollIntoView() {}, querySelectorAll: () => [] });
globalThis.document = { title: "", body: el(), activeElement: { isConnected: true }, addEventListener: (name, f) => { on[name] = f; }, querySelectorAll: () => [], querySelector: (s) => (s.startsWith(".p") ? null : (els[s] ||= el())) };
Object.assign(globalThis, { localStorage: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, location: { hash: "" }, innerWidth: 1440, innerHeight: 950, scrollTo() {}, scrollY: 0, addEventListener: (name, f) => { on[name] = f; } });
const app = await import("../app.js"); app.start();

const TAGS = ["a", "b", "button", "code", "dd", "div", "dl", "dt", "h1", "h2", "h3", "h4", "i", "label", "li", "nav", "ol", "p", "section", "small", "span", "strong", "summary", "svg", "table", "tbody", "td", "th", "thead", "tr", "ul"];
function fine(html, what) {
  assert.ok(html, `${what} is empty`); const bad = html.match(/undefined|NaN|Infinity|null|\[object/); assert.ok(!bad, `${what} shows ${bad?.[0]}: ${html.slice(Math.max(0, bad?.index - 80), bad?.index + 40)}`);
  for (const t of TAGS) assert.equal(html.match(RegExp(`<${t}[ >]`, "g"))?.length, html.match(RegExp(`</${t}>`, "g"))?.length, `${what} closes every ${t}`);
}
const words = (html) => html.replace(/<[^>]+>/g, "").replace(/\u2060/g, "");
const open = (hash) => { location.hash = hash; on.hashchange(); return els["#main"].innerHTML; };
const panel = (more = {}) => { Object.assign(app.st, { piece: null, worker: null }, more); app.drawSide(); return els["#panel"].innerHTML; };
const press = (dataset) => on.click({ target: { closest: () => ({ className: "", tagName: "BUTTON", dataset, closest: () => null }) } });
const each = (run) => { for (const s of SETUPS) for (let step = 1; step <= s.steps.length; step++) { const name = `${s.id} step ${step}`; fine(open(`#${s.id}/${step}`), name); run(s, step, name, s.steps[step - 1], s.items.filter((i) => i.step <= step)); } };

test("every setup, tab, worker and piece draws", () => each((s, step, name) => {
  fine(els[".sheet"].innerHTML, `${name} plan`);
  for (const [tab] of app.tabs(s)) fine(panel({ tab }), `${name} ${tab}`);
  for (const w of s.workers.filter((w) => w.step <= step)) fine(panel({ tab: "workers", worker: w.id }), `${name} ${w.id}`);
  for (const i of s.items) { panel({ tab: "shelves", piece: i.k }); fine(els["#detail"].innerHTML, `${name} ${i.k}`); }
}));

test("the other pages draw", () => { for (const page in app.PAGES) fine(open("#" + page), page); });

test("an address that names nothing opens a setup", () => {
  for (const hash of ["", "#%", "#barn-coke%", "#constructor", "#__proto__", "#toString-1", "#old-page"]) { open("#mixes"); fine(open(hash), hash); assert.deepEqual([app.st.page, app.st.id], ["setup", "barn-coke"], hash); }
  open("#manor-weed-2"); assert.deepEqual([app.st.id, app.st.step], ["manor-weed", 2], "links from the old site still work");
});

test("a worker's routes only show on the Workers tab", () => {
  open("#barn-coke/3");
  for (const [tab] of app.tabs()) { press({ tab: "workers" }); if (!app.st.worker) press({ worker: "h2" }); assert.equal(app.st.worker, "h2"); press({ tab }); assert.equal(app.st.worker, tab === "workers" ? "h2" : null, tab); }
});

test("clearing one setup keeps the ticks made in another tab", () => {
  open("#barn-coke/1"); kept["scl-placed-2"] = JSON.stringify({ "barn-coke": ["p1"], "manor-weed": ["p1", "p2"] }); press({ act: "reset" });
  assert.deepEqual(JSON.parse(kept["scl-placed-2"]), { "manor-weed": ["p1", "p2"] }); delete kept["scl-placed-2"];
});

test("adding the last ingredient doesn't put you on Start over", () => {
  open("#mixes"); press({ act: "empty" }); let there = 0; els["[data-act=empty]"] = { ...el(), focus() { there++; } };
  for (let n = 0; n < 12; n++) press({ add: "Banana" });
  assert.equal(app.st.recipe.length, 12); assert.equal(there, 0);
});

test("Escape closes Settings or the open card, not both", () => {
  open("#barn-coke/1"); press({ piece: "p1" }); els["#dialog"].open = true; on.keydown({ key: "Escape", target: {} }); assert.equal(app.st.piece, "p1");
  els["#dialog"].open = false; on.keydown({ key: "Escape", target: {} }); assert.equal(app.st.piece, null);
});

test("settings last for the visit when the browser can't store them", () => {
  const look = fs.readFileSync(new URL("../look.js", import.meta.url), "utf8"), fail = () => { throw Error("blocked"); };
  for (const [what, get] of [["reading and writing", fail], ["writing", () => ({ getItem: () => null, setItem: fail })]]) {
    const page = { document: { documentElement: { dataset: {} } } }; Object.defineProperty(page, "localStorage", { get }); vm.runInContext(look, vm.createContext(page));
    for (const change of [{ color: "blue" }, { mode: "dark" }, { grid: false }]) page.look.save({ ...page.look.read(), ...change });
    const { theme, mode, grid, axes } = page.document.documentElement.dataset; assert.deepEqual([theme, mode, grid, axes], ["blue", "dark", "off", "on"], what);
  }
});

test("Shopping counts a van for every shop", () => each((s, step, name) => {
  const text = words(panel({ tab: "shop" })), vans = (amount) => Object.keys(SHOPS).filter((shop) => shop !== "Your other rooms").reduce((a, shop) => a + Math.ceil(shopping(s, step).filter((o) => o.shop === shop).reduce((b, o) => b + Math.ceil(o[amount] / stackOf(o.name)), 0) / 16), 0);
  if (PROPERTIES[s.property].bays) assert.ok(text.includes(`A day of supplies is ${vans("day")} van${vans("day") > 1 ? "s" : ""} and filling every shelf is ${vans("fill")} van`), name);
  else assert.ok(!/\bvan/.test(text), `${name} has no loading bay`);
}));

test("gear that isn't unlocked at a step comes with something to use until then", () => each((s, step, name, q, here) => {
  const text = words(panel({ tab: "shop" })), need = [...here.map((i) => ITEMS[i.t]), ...(here.some((i) => ["pot", "air"].includes(i.t)) ? [LIGHT] : [])];
  for (const t of [...Object.values(ITEMS), LIGHT]) assert.equal(text.includes(`${t.name} unlocks at ${t.rank}. Until then`), need.includes(t) && rankValue(t.rank) > rankValue(q.rank), `${name} ${t.name}`);
}));

// Closets and the brick press unlock after most rooms are built, so the numbers for the time before that matter most.
test("the stand-in rack holds and lasts what the site says", () => each((s, step, name, q) => {
  if (s.kind === "stash") return;
  const soon = (t) => rankValue(t.rank) > rankValue(q.rank), days = (text) => { const m = text?.match(/([\d.]+) (hour|day)/); return m && (m[2] === "hour" ? +m[1] / 24 : +m[1]); };
  for (const x of shelves(s, step)) {
    panel({ tab: "shelves", piece: x.k }); const card = words(els["#detail"].innerHTML), stand = card.match(/No closets yet\?.*?fits the same spot and (?:lasts|holds 160 jars, about) ([\d.]+ \w+)/), what = `${name} ${x.k}`;
    assert.equal(!!stand, x.t === "closet" && soon(ITEMS.closet), what);
    const jars = q.units / 5, near = (a, b, why) => assert.ok(Math.abs(a - b) <= Math.max(0.051, b >= 10 ? 1 : 0), `${what}: ${why} says ${a} days, not ${b}`);
    // 8 slots. Three things that go equally fast get 2 slots of 10 each.
    if (stand && x.holds === "finished") near(days(stand[1]), 160 / jars, "finished");
    else if (stand && x.rows.length === 1) near(days(stand[1]), 160 / x.rows[0].day, "one item");
    else if (stand) { assert.equal(x.rows.length, 3, what); near(days(stand[1]), 20 / Math.max(...x.rows.map((r) => r.day)), "supplies"); assert.match(card, /slots 1–2 for Mushroom Substrate, slots 3–4 for Fertilizer and slots 5–6 for Shroom Spawn/); }
    if (stand && Number.isFinite(x.days)) assert.ok(days(stand[1]) < x.days, `${what}: 8 slots can't outlast 20`);
    if (x.holds === "finished") { const m = card.match(/Until you have the brick press it's (\d+) jars, about ([\d.]+ \w+)/); assert.equal(!!m, !!q.brick && soon(ITEMS.press), what); if (m) near(days(m[2]), +m[1] / jars, "jars"); }
  }
  const round = panel({ tab: "shelves" }).match(/<dl class="round">.*?<\/dl>/s)[0], listed = [...round.matchAll(/data-piece="(\w+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(listed, shelves(s, step).filter((x) => x.rows.some((r) => r.mine) && (Number.isFinite(x.days) || (x.holds === "jars" && soon(ITEMS.press)))).map((x) => x.k).sort(), `${name} refill round`);
  // The same round with racks where the closets go, and what fills them.
  const shut = shelves(s, step).filter((x) => x.t === "closet" && soon(ITEMS.closet) && x.rows.some((r) => r.mine)), said = words(panel({ tab: "shelves" })).match(/With racks in their place it's (.*?)\./)?.[1] || "", buy = words(panel({ tab: "shop" })).match(/For racks, buy (.*?) instead\./)?.[1] || "";
  const often = (d) => (d >= 2 ? `every ${Math.floor(d)} days` : d >= 1 ? "every day" : d >= 0.5 ? "twice a day" : `${Math.ceil(1 / d)} times a day`), most = {}, whole = {};
  for (const x of shut) {
    const three = x.rows.length === 3, d = (three ? 20 : 160) / Math.max(...x.rows.map((r) => r.day)), part = said.split(/, (?=every|twice|\d+ times)| and (?=every|twice|\d+ times)/).find((p) => p.startsWith(often(d) + " for")) || "", nums = [...part.replace(/^.* for /, "").matchAll(/(\d+)(?: to (\d+))?/g)];
    assert.ok(nums.some(([, a, b]) => x.n >= +a && x.n <= +(b || a)), `${name}: shelf ${x.n} ${often(d)} with racks, not "${said}"`);
    for (const r of x.rows.filter((r) => r.mine)) { most[r.name] = (most[r.name] || 0) + (three ? 20 : 160); whole[r.name] = (whole[r.name] || 0) + r.full; }
  }
  assert.equal(buy, shopping(s, step).filter((o) => most[o.name]).map((o) => `${o.fill - whole[o.name] + most[o.name]} ${o.name}`).join(", ").replace(/, ([^,]*)$/, " and $1"), `${name} amounts for racks`);
}));

test("worker cards don't ask for anything you can't buy yet", () => each((s, step, name, q) => {
  const soon = (t) => rankValue(t.rank) > rankValue(q.rank);
  for (const w of s.workers.filter((w) => w.step <= step)) {
    const text = words(panel({ tab: "workers", worker: w.id })), has = (f) => w.stations.map((k) => s.items.find((i) => i.k === k)).some((i) => i.step <= step && f(i)), to = (i) => (Array.isArray(i.to) ? i.to[step - 1] : i.to);
    assert.equal(text.includes("Brick Press (the packaging station until Bagman V)"), has((i) => to(i) === "press") && soon(ITEMS.press), `${name} ${w.id} destination`);
    assert.equal(text.includes("Assign it once you can buy it at Bagman V"), has((i) => i.t === "press") && soon(ITEMS.press), `${name} ${w.id} press`);
    assert.equal(text.includes("In a rack it's slots 1–2 Mushroom Substrate, slots 3–4 Fertilizer, slots 5–6 Shroom Spawn."), s.items.find((i) => i.k === w.supplies)?.t === "closet" && soon(ITEMS.closet), `${name} ${w.id} supplies`);
  }
}));

test("a stage with a mix line also grows the weed for it", () => {
  for (const [stage, , why, list] of app.ROAD) if (list.some(([id]) => id === "storage-unit-line")) {
    const weed = list.filter(([id]) => id.endsWith("-weed")); assert.ok(weed.length, stage);
    // A handler there would pack all of it, so the text has to say which route to take off.
    for (const [id, step] of weed) { const s = SETUPS.find((x) => x.id === id), packed = s.workers.some((w) => (w.routes || []).some((r) => r.from === "raw" && r.to === "pack" && r.step <= step && !(r.until < step))); assert.equal(why.includes("Remove the barn handler's route from the plain weed rack to the packaging station"), packed, `${stage} ${id}`); }
  }
  for (const [stage, rank, , list] of app.ROAD) for (const [id, step] of list) assert.ok(rankValue(SETUPS.find((s) => s.id === id).steps[step - 1].rank) <= rankValue(rank), `${id} at ${stage}`);
});

test("moving up a step names every filter and item that changes", () => each((s, step, name) => {
  if (step === 1) return;
  const text = words(panel({ tab: "build" })), old = Object.fromEntries(shelves(s, step - 1).map((x) => [x.k, x]));
  for (const x of shelves(s, step).filter((x) => old[x.k])) x.rows.forEach((r, n) => {
    const was = old[x.k].rows[n]; if (!r.mine || !was) return;
    if (was.name !== r.name) assert.ok(text.includes(x.holds === "ing" ? `take the ${was.name} out and fill it with ${r.name}` : `take the ${was.name} out of slots ${r.from}–${r.to} and put ${r.name} in`), `${name} ${x.k}`);
    else if (x.holds === "leaf" && was.to !== r.to) assert.ok(text.includes(`${r.name} now takes slots ${r.from}–${r.to}`), `${name} ${x.k}`);
    // The mixer still holds the old ingredient.
    if (x.holds === "ing" && was.name !== r.name) for (const to of s.workers.flatMap((w) => w.routes || []).filter((o) => o.from === x.k && o.step < step).map((o) => o.to)) assert.ok(text.includes(`Take the ${was.name} out of mixer ${s.items.find((i) => i.k === to).short.match(/\d+/)[0]} too.`), `${name} ${to}`);
  });
  // Whatever the old recipe left in a mixer or the packaging station blocks the new mix.
  const n = s.steps[step - 2].recipe.length, m = s.steps[step - 1].recipe.length, last = s.items.filter((i) => i.t === "mixer").length;
  assert.equal(text.match(/Take leftover product out of (.*?), or the new mix/)?.[1], m === n ? undefined : `${n ? `mixers ${last - n + 1} to ${last} and ` : ""}the packaging station`, `${name} leftovers`);
  const lights = s.items.some((i) => ["pot", "air"].includes(i.t) && i.step < step) && rankValue(s.steps[step - 2].rank) < rankValue(LIGHT.rank) && rankValue(LIGHT.rank) <= rankValue(s.steps[step - 1].rank);
  assert.equal(text.includes("for full spectrum ones"), lights, `${name} lights`);
}));

test("the color key explains the blue tiles where there are any", () => {
  for (const s of SETUPS) assert.equal(words(open("#" + s.id)).includes("Sink or tap"), PROPERTIES[s.property].floors.flat().join("").includes("W"), s.id);
});

test("rooms without workers never mention any", () => each((s, step, name) => {
  if (!s.hand) return; const staff = /worker|botanist|chemist\b|handler|cleaner|locker|clipboard|route|whitelist|filter|destination|threshold/i;
  for (const [tab] of app.tabs(s)) assert.equal(words(panel({ tab })).match(staff)?.[0], undefined, `${name} ${tab}`);
  for (const i of s.items) { panel({ tab: "shelves", piece: i.k }); assert.equal(words(els["#detail"].innerHTML).match(staff)?.[0], undefined, `${name} ${i.k}`); }
}));

test("rooms you run by hand say how often to come by", () => each((s, step, name, q, here) => {
  if (s.kind === "stash") return; const text = words(panel({ tab: "workers" })); assert.equal(text.includes("How often"), s.hand, name); if (!s.hand) return;
  const timed = ["pot", "air", "bed", "dry", "chem", "oven", "cauldron", "mixer"].filter((t) => here.some((i) => i.t === t)), per = { pot: 12, air: 12, bed: 16, dry: 20, chem: 10, oven: 10, cauldron: 10, mixer: 20 };
  assert.deepEqual(Object.keys(q.runs).sort(), timed.sort(), name);
  for (const t of timed) { const n = here.filter((i) => i.t === t).length, need = q.units * (s.product === "coke" && ["pot", "air", "dry"].includes(t) ? 2 : 1), [hours, runs] = q.runs[t]; assert.ok(Math.abs(runs * per[t] * (t === "mixer" ? 1 : n) - need) <= 0.06 * per[t] * n, `${name} ${t}`); assert.ok(hours * runs <= 24.5, `${name} ${t} fits in a day`); }
}));

test("every place says where it is, what it costs and what's in it", () => {
  for (const s of SETUPS) {
    const p = PROPERTIES[s.property], text = words(open("#" + s.id)).replace(/&amp;/g, "&"); assert.ok(text.includes(`About this place`) && text.includes(p.area), s.id);
    assert.ok(p.price ? text.includes(`$${p.price.toLocaleString("en-US")} ${p.pay === "cash" ? "in cash, from" : "from your bank, at"} ${p.from}`) : text.includes("PriceFree"), s.id);
    assert.equal(text.includes("How to get into the Sewer Office"), s.property === "sewer-office", s.id); assert.equal(text.includes("Nothing, it's empty"), !p.comes, s.id);
  }
});

test("the gear list adds up and only names Phil where you need him", () => each((s, step, name, q, here) => {
  assert.equal(app.gearList(s).reduce((a, r) => a + r.q * r.c, 0), q.gear, name); const text = words(panel({ tab: "shop" })), phil = text.match(/The shops only sell (.*?) once Fungal Phil/)?.[1] || "";
  for (const [t, n] of [["bed", "mushroom beds"], ["spawn", "spawn stations"], ["heat", "AC units"], ["cool", "AC units"]]) if (here.some((i) => i.t === t)) assert.ok(phil.includes(n), `${name} ${n}`);
  assert.equal(!!phil, here.some((i) => ["bed", "spawn", "heat", "cool"].includes(i.t)), name);
}));

test("weed rooms show what the other seeds sell for", () => each((s, step, name, q) => {
  if (s.kind === "stash") return; const text = words(panel({ tab: "mix" })); assert.equal(text.includes("With another seed"), s.product === "weed", name);
  if (s.product === "weed") for (const [seed, x] of Object.entries(STRAINS)) assert.ok(text.includes(`${seed}${x.rank}${seed === "Granddaddy Purple" ? ", used in this guide" : ""}$${x.price}$${mix("weed", q.recipe, seed).price}`), `${name} ${seed}`);
}));

test("the calculator knows every seed's best mix", () => {
  open("#mixes"); press({ base: "weed" });
  for (const seed in SEEDS) for (const n in SEEDS[seed]) { press({ seed }); press({ best: n }); assert.deepEqual(app.st.recipe, SEEDS[seed][n]); assert.ok(words(els["#main"].innerHTML).includes(`$${mix("weed", SEEDS[seed][n], seed).price}`), `${seed} ${n}`); }
  press({ seed: "Granddaddy Purple" }); press({ base: "coke" }); assert.ok(!words(els["#main"].innerHTML).includes("OG Kush"), "only weed has seeds to pick");
});

test("spare product shows up where the plants outrun the mixers", () => each((s, step, name, q) => {
  if (s.kind === "stash") return; const text = words(panel({ tab: "workers" })); assert.equal(/Spare (weed|shrooms)/.test(text), !!q.spare, name); if (!q.spare) return;
  // Only a handler with room for one more route can take the rest away.
  const who = text.match(/runs, (Handler \d|the handler) can do that/)?.[1]; if (who) { const h = s.workers.filter((w) => w.role === "handler")[+who.match(/\d/)[0] - 1]; assert.ok(h.routes.filter((r) => r.step <= step && !(r.until < step)).length < 5, name); }
}));

test("only rooms with the right pieces get advice about them", () => each((s, step, name, q, here) => {
  if (s.kind === "stash") return; const has = (...t) => here.some((i) => t.includes(i.t)), text = words(panel({ tab: "workers" })), crew = s.workers.filter((w) => w.step <= step);
  assert.equal(text.includes("name the new mix"), has("mixer") && crew.length > 0, name); assert.equal(text.includes("A handler skips a route"), crew.some((w) => w.role === "handler"), name);
  assert.equal(text.includes("A botanist won't plant"), crew.some((w) => w.role === "botanist"), name); assert.equal(/pot|bed/.test(text.match(/A [a-z ]+ with no destination/)?.[0] || ""), has("pot", "air", "bed") && crew.length > 0, name);
}));
