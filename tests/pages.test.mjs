// Draws every view of the site without a browser and reads what it says.
import test from "node:test";
import assert from "node:assert/strict";
import { SETUPS } from "../data/setups.js";
import { PROPERTIES } from "../lib/properties.js";
import { ITEMS, LIGHT, SHOPS, rankValue, stackOf } from "../lib/game.js";
import { shelves, shopping } from "../lib/shelves.js";

const els = {}, on = {}, el = () => ({ innerHTML: "", textContent: "", style: {}, dataset: {}, clientWidth: 800, setAttribute() {}, addEventListener() {}, focus() {}, insertAdjacentHTML() {}, scrollIntoView() {}, querySelectorAll: () => [] });
globalThis.document = { title: "", body: el(), addEventListener() {}, querySelectorAll: () => [], querySelector: (s) => (s.startsWith(".p") ? null : (els[s] ||= el())) };
Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {} }, location: { hash: "" }, innerWidth: 1440, innerHeight: 950, scrollTo() {}, scrollY: 0, addEventListener: (name, f) => { on[name] = f; } });
const app = await import("../app.js"); app.start();

const TAGS = ["a", "b", "button", "code", "dd", "div", "dl", "dt", "h1", "h2", "h3", "h4", "i", "label", "li", "nav", "ol", "p", "section", "small", "span", "strong", "summary", "svg", "table", "tbody", "td", "th", "thead", "tr", "ul"];
function fine(html, what) {
  assert.ok(html, `${what} is empty`); const bad = html.match(/undefined|NaN|Infinity|null|\[object/); assert.ok(!bad, `${what} shows ${bad?.[0]}: ${html.slice(Math.max(0, bad?.index - 80), bad?.index + 40)}`);
  for (const t of TAGS) assert.equal(html.match(RegExp(`<${t}[ >]`, "g"))?.length, html.match(RegExp(`</${t}>`, "g"))?.length, `${what} closes every ${t}`);
}
const words = (html) => html.replace(/<[^>]+>/g, "").replace(/\u2060/g, "");
const open = (hash) => { location.hash = hash; on.hashchange(); return els["#main"].innerHTML; };
const panel = (more = {}) => { Object.assign(app.st, { piece: null, worker: null }, more); app.drawSide(); return els["#panel"].innerHTML; };
const each = (run) => { for (const s of SETUPS) for (let step = 1; step <= s.steps.length; step++) { const name = `${s.id} step ${step}`; fine(open(`#${s.id}/${step}`), name); run(s, step, name, s.steps[step - 1], s.items.filter((i) => i.step <= step)); } };

test("every setup, tab, worker and piece draws", () => each((s, step, name) => {
  fine(els[".sheet"].innerHTML, `${name} plan`);
  for (const [tab] of app.tabs(s)) fine(panel({ tab }), `${name} ${tab}`);
  for (const w of s.workers.filter((w) => w.step <= step)) fine(panel({ tab: "workers", worker: w.id }), `${name} ${w.id}`);
  for (const i of s.items) { panel({ tab: "shelves", piece: i.k }); fine(els["#detail"].innerHTML, `${name} ${i.k}`); }
}));

test("the other pages draw", () => { for (const page in app.PAGES) fine(open("#" + page), page); });

test("Shopping counts a van for every shop", () => each((s, step, name) => {
  const text = words(panel({ tab: "shop" })), vans = (amount) => Object.keys(SHOPS).filter((shop) => shop !== "Your other rooms").reduce((a, shop) => a + Math.ceil(shopping(s, step).filter((o) => o.shop === shop).reduce((b, o) => b + Math.ceil(o[amount] / stackOf(o.name)), 0) / 16), 0);
  if (PROPERTIES[s.property].bays) assert.ok(text.includes(`A day of supplies is ${vans("day")} van${vans("day") > 1 ? "s" : ""} and filling every shelf is ${vans("fill")} van`), name);
  else assert.ok(!/\bvan/.test(text), `${name} has no loading bay`);
}));

test("gear that isn't unlocked at a step comes with something to use until then", () => each((s, step, name, q, here) => {
  const text = words(panel({ tab: "shop" })), need = [...here.map((i) => ITEMS[i.t]), ...(here.some((i) => ["pot", "air"].includes(i.t)) ? [LIGHT] : [])];
  for (const t of [...Object.values(ITEMS), LIGHT]) assert.equal(text.includes(`${t.name} unlocks at ${t.rank}. Until then`), need.includes(t) && rankValue(t.rank) > rankValue(q.rank), `${name} ${t.name}`);
}));

test("moving up a step names every filter and item that changes", () => each((s, step, name) => {
  if (step === 1) return;
  const text = words(panel({ tab: "build" })), old = Object.fromEntries(shelves(s, step - 1).map((x) => [x.k, x]));
  for (const x of shelves(s, step).filter((x) => old[x.k])) x.rows.forEach((r, n) => {
    const was = old[x.k].rows[n]; if (!r.mine || !was) return;
    if (was.name !== r.name) assert.ok(text.includes(x.holds === "ing" ? `take the ${was.name} out and fill it with ${r.name}` : `take the ${was.name} out of slots ${r.from}–${r.to} and put ${r.name} in`), `${name} ${x.k}`);
    else if (x.holds === "leaf" && was.to !== r.to) assert.ok(text.includes(`${r.name} now takes slots ${r.from}–${r.to}`), `${name} ${x.k}`);
  });
}));

test("only rooms with the right pieces get advice about them", () => each((s, step, name, q, here) => {
  if (s.kind === "stash") return; const has = (...t) => here.some((i) => t.includes(i.t)), text = words(panel({ tab: "workers" })), crew = s.workers.filter((w) => w.step <= step);
  assert.equal(text.includes("name the new mix"), has("mixer") && crew.length > 0, name); assert.equal(text.includes("A handler skips a route"), crew.some((w) => w.role === "handler"), name);
  assert.equal(text.includes("A botanist won't plant"), crew.some((w) => w.role === "botanist"), name); assert.equal(/pot|bed/.test(text.match(/A [a-z ]+ with no destination/)?.[0] || ""), has("pot", "air", "bed") && crew.length > 0, name);
}));
