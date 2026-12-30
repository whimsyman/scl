import { PROPERTIES } from "./lib/properties.js";
import { ITEMS, ROLES, PRODUCTS, rankValue } from "./lib/game.js";
import { mix, INGREDIENTS } from "./lib/mix.js";
import { floorplan, thumb } from "./lib/floorplan.js";
import { SETUPS, SUPPLIES, JAR, BEST } from "./data/setups.js";

export const $ = (s, el = document) => el.querySelector(s);
const main = $("#main");
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const usd = (n) => (n < 0 ? "−$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US");
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
let extra = {}; // the admin page adds a tab and a page here
const byId = Object.fromEntries(SETUPS.map((s) => [s.id, s]));
const ORDER = ["weed", "meth", "shroom", "coke", "line", "stash"];
const KIND = { ...Object.fromEntries(Object.entries(PRODUCTS).map(([k, p]) => [k, p.name])), line: "Mix line", stash: "Stash" };
const FACE = ["down", "up", "right", "left"];

export const store = {
  get(k, or) { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch { return or; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: progress just isn't kept */ } },
};
export const st = { page: "setup", id: "barn-coke", step: 3, tab: "workers", worker: null, piece: null, flow: false, zoom: 0, sort: "net", desc: true, base: "coke", recipe: [...BEST.coke[8]] };
let placed = store.get("scl-placed-2", {});

/* ---------- facts about one setup ---------- */
export const setup = () => byId[st.id];
export const stepOf = (s = setup()) => s.steps[Math.min(st.step, s.steps.length) - 1];
export const stepName = (s, i) => (s.steps.length === 3 ? ["Start", "Grow", "Full"] : ["Start", "Full"])[i];
const pick = (v, step = st.step) => (Array.isArray(v) ? v[step - 1] : v);
export const here = (s = setup()) => s.items.filter((i) => i.step <= st.step);
export const crew = (s = setup()) => s.workers.filter((w) => w.step <= st.step);
const item = (k, s = setup()) => s.items.find((i) => i.k === k);
const routes = (w) => (w.routes || []).filter((r) => r.step <= st.step && !(r.until < st.step));
export const net = (q) => q.sales - q.supplies - q.wages;
const kindOf = (s) => s.kind || s.product;
const title = (s) => `${PROPERTIES[s.property].name} ${KIND[kindOf(s)].toLowerCase()}`;
const nameOf = (i, s = setup()) => (i.ing ? (i.t === "mixer" ? i.name : `${pick(i.ing) || "Ingredient"} storage`) : i.t === "locker" ? `${workerName(s.workers.find((w) => w.id === i.owner), s)}'s locker` : i.name);
const workerName = (w, s = setup()) => { const same = s.workers.filter((x) => x.role === w.role); return ROLES[w.role].name + (same.length > 1 ? " " + (same.indexOf(w) + 1) : ""); };
const span = (a, n) => (n > 1 ? `${a}–${a + n - 1}` : a);
const where = (i) => `${i.w > 1 ? "Columns" : "Column"} ${span(i.x, i.w)}, ${i.h > 1 ? "rows" : "row"} ${span(i.y, i.h)}${i.floor ? ", upstairs" : ""}`;
const faces = (i) => (["heat", "cool", "trash", "sleep"].includes(i.t) ? "" : ` · faces ${FACE[i.side]}`);
const codeOf = (w) => (w.role === "cleaner" ? "CL" : ROLES[w.role].name[0]) + (workerName(w).match(/\d+/)?.[0] || ""); // B1, C2, H1
const shortOf = (i) => { if (i.ing && i.t !== "mixer") return pick(i.ing) || pick(i.ing, setup().steps.length) || ""; return i.t === "locker" ? codeOf(setup().workers.find((w) => w.id === i.owner)) : i.short; };

export function supplyNeeds(s, q) {
  const sup = SUPPLIES[s.product], rows = [];
  if (!q.units) return rows;
  if (s.kind === "line") rows.push(["Plain weed from your other rooms", q.units, mix(s.product, []).price]);
  else for (const [name, [n, cost]] of Object.entries(sup.use)) rows.push([name, (q.units / sup.per) * n, cost]);
  const count = {}; for (const g of q.recipe) count[g] = (count[g] || 0) + 1;
  for (const g in count) rows.push([g, q.units * count[g], INGREDIENTS[g].price]);
  if (!q.brick) rows.push(["Jar", q.units / JAR.size, JAR.price]);
  return rows.map(([n, a, c]) => [n, Math.ceil(a), c]);
}

function tip(i, s = setup()) {
  const q = stepOf(s), sup = SUPPLIES[s.product], runs = q.units / sup.per, plain = PRODUCTS[s.product].name.toLowerCase();
  const day = (n) => (n < 1 ? "under 1" : Math.ceil(n));
  switch (i.t) {
    case "air":
    case "pot": return `Put a suspension rack and a full spectrum light on it. ${i.t === "air" ? "Air pots grow 15% faster and need water about twice as often, which the botanist keeps up with. " : ""}${s.hand ? "Use extra long-life soil, one seed and one fertilizer per plant." : "In its clipboard settings, pick the seed and add fertilizer, or the botanist will skip the fertilizer."}${s.product === "coke" && q.temps?.[i.k] ? ` The heater keeps it near ${q.temps[i.k]}°C, so it grows about ${Math.round(Math.min((q.temps[i.k] - 20) / 20, 1) * 100)}% faster.` : ""}`;
    case "bed": return `It needs mushroom substrate and spawn.${s.hand ? "" : " Add fertilizer in its clipboard settings."} Mushrooms only grow at 15°C or colder${q.temps?.[i.k] !== undefined ? ` and the cooler keeps this one near ${q.temps[i.k]}°C` : ""}.`;
    case "dry": return "Fertilized plants come out Premium. One cycle here, 12 hours, makes them Heavenly. Set the target quality to Heavenly.";
    case "spawn": return "One spore syringe and one grain bag make one spawn. It goes into " + (pick(i.to) ? nameOf(item(pick(i.to), s)).toLowerCase() : "the supplies rack") + (s.workers.filter((w) => w.supplies && w.supplies === pick(i.to)).length > 1 ? ", which the botanists share." : ".");
    case "heat": return "Set it to heat. Leave it running all day.";
    case "cool": return "Set it to cool. Leave it running all day.";
    case "chem": return "Set the recipe to Liquid Meth. One cook takes 8 hours and gives 10 meth after the oven.";
    case "oven": return `One batch takes 6 hours and gives 10 ${plain}.`;
    case "cauldron": return "20 coca leaves and 1 gasoline per batch. A batch takes 6 hours." + (s.hand ? "" : s.items.some((x) => x.holds === "leaf") ? " A handler brings both from the leaf rack." : " Drying racks send leaves straight here, so you only add gasoline. A stack of 20 lasts about five days.");
    case "mixer": return pick(i.ing) ? `Adds ${pick(i.ing)}. Set its Start Threshold to 20 so it only runs full batches.${pick(i.to) === "press" ? " No brick press yet? Send this one to the packaging station." : ""}` : "Not used yet at this step.";
    case "pack": return `Fills jars, ${JAR.size} ${plain} each.${q.brick ? " The line ends in the brick press, so this one is for jars. To switch over, send the last mixer here instead." : ""}${s.kind === "stash" ? " It also splits bricks back into loose product." : ""}`;
    case "press": return `Turns 20 loose ${plain} into one brick, about ${Math.max(1, Math.round(q.units / 20))} a day. Bricks need no jars and dealers take them as they are. It unlocks at Bagman V.`;
    case "locker": { const w = s.workers.find((x) => x.id === i.owner); return w ? `${workerName(w)} takes ${usd(ROLES[w.role].pay)} from here every day. ${usd(ROLES[w.role].pay * 7)} covers a week.` : ""; }
    case "trash": return "Place it anywhere in this spot. The cleaner empties it.";
    case "sleep": return "Sleep here to end the day and save.";
  }
  const slots = ITEMS[i.t].slots;
  if (i.holds === "ing") { const g = pick(i.ing); const days = (slots * 20) / Math.max(1, q.units); return g ? `Keep it full of ${g}. It uses ${q.units} a day and holds ${slots * 20}, so ${days >= 2 ? `refill it every ${Math.floor(days)} days` : days >= 1 ? "refill it every day" : "fill it up twice a day"}.` : "Not used yet at this step."; }
  if (i.holds === "supplies") return s.product === "shroom" ? "Mushroom substrate and fertilizer. The spawn station adds the spawn." : `${s.product === "coke" ? "Coca seeds" : "Granddaddy purple seeds"}, extra long-life soil and fertilizer.`;
  if (i.holds === "spawn") return `Spore syringes and grain bags, about ${day(runs)} of each a day.`;
  if (i.holds === "chem") return `Acid, phosphorus and pseudo, about ${day(runs)} of each a day across the building.`;
  if (i.holds === "leaf") return "Dried coca leaves arrive here. You add gasoline, 1 per cauldron batch.";
  if (i.holds === "raw" && s.kind === "line") return `Bring plain weed here from the sweatshop, the motel or anywhere without mixers. The line can take ${q.units} a day.`;
  if (i.holds === "raw") return `Unmixed ${plain} ${plain.endsWith("s") ? "wait" : "waits"} here${q.recipe.length ? " for the first mixer" : " for the packaging station"}.`;
  if (i.holds === "jars") return q.brick ? "Empty jars for the packaging station. Bricks don't need any." : `Empty jars, about ${day(q.units / JAR.size)} a day.`;
  if (i.holds === "finished") return `Finished ${q.brick ? "bricks, about " + Math.max(1, Math.round(q.units / 20)) + " a day" : "jars"}. Collect them here for your dealers.`;
  return i.note || "";
}

/* ---------- setup page ---------- */
function arrowsFor(s) {
  const out = [], add = (from, to, o = {}) => { if (to && item(from)?.step <= st.step && item(to)?.step <= st.step) out.push({ from, to, ...o }); };
  if (st.piece) {
    add(st.piece, pick(item(st.piece).to));
    for (const i of here(s)) if (pick(i.to) === st.piece) add(i.k, st.piece);
    for (const w of crew(s)) for (const r of routes(w)) if (r.from === st.piece || r.to === st.piece) add(r.from, r.to, { route: true });
  } else if (st.worker) {
    const w = s.workers.find((x) => x.id === st.worker);
    for (const k of w.stations) add(k, pick(item(k).to));
    routes(w).forEach((r, n) => add(r.from, r.to, { route: true, n: n + 1 }));
  } else if (st.flow) {
    for (const i of here(s)) add(i.k, pick(i.to), { thin: ["pot", "air", "bed", "dry", "spawn"].includes(i.t) });
    for (const w of crew(s)) for (const r of routes(w)) if (["raw", "leaf"].includes(r.from)) add(r.from, r.to);
  }
  return out;
}
function focusSet(s, arrows) {
  const on = new Set();
  if (st.piece) on.add(st.piece);
  if (st.worker && !st.piece) { const w = s.workers.find((x) => x.id === st.worker); w.stations.forEach((k) => on.add(k)); if (w.supplies) on.add(w.supplies); on.add("lk_" + w.id); }
  if (st.piece || st.worker) for (const a of arrows) { on.add(a.from); on.add(a.to); }
  return on;
}

function fitZoom(all) {
  const rows = PROPERTIES[setup().property].floors[0], W = Math.max(...rows.map((r) => r.length)) + 1.7, H = rows.length + 1.5, box = $(".sheet");
  if (!box) return 20;
  const wide = innerWidth > 1080, w = (box.clientWidth - 16) / W, h = wide ? (innerHeight - 226) / H : Infinity;
  return Math.max(all ? 4 : wide ? 9 : 11, Math.min(w, h, 34));
}
function drawPlan() {
  const s = setup(), arrows = arrowsFor(s), box = $(".sheet"); if (!box) return;
  const on = focusSet(s, arrows), zoom = st.zoom || fitZoom();
  const view = { step: st.step, zoom, on, selected: st.piece, arrows, done: new Set(placed[s.id] || []), label: shortOf, title: (i) => `${nameOf(i)}. ${where(i)}${faces(i)}` }, floors = PROPERTIES[s.property].floors.map((_, f) => f).filter((f) => !f || s.items.some((i) => i.floor === f));
  box.innerHTML = floors.map((f) => (f ? "<h3>Upstairs</h3>" : "") + floorplan(s, { ...view, floor: f, alt: `${f ? "Upstairs" : "Floor plan"} of the ${title(s)} setup. The Build tab lists every piece with its position.` })).join("");
}

function propertyPicker(s) {
  return `<nav class="props" aria-label="Property">${Object.entries(PROPERTIES).map(([k, p]) => {
    const target = byId[`${k}-${kindOf(s)}`] || SETUPS.find((x) => x.property === k); if (!target) return "";
    return `<a class="prop" href="#${target.id}"${k === s.property ? ' aria-current="true"' : ""}>${thumb(k)}<div><b>${esc(p.name)}</b><span>${usd(p.price)} · ${p.workers ? plural(p.workers, "worker") : "no workers"}</span></div></a>`;
  }).join("")}</nav>`;
}

function intro(s) {
  const p = PROPERTIES[s.property], q = stepOf(s), n = {};
  for (const w of crew(s)) n[w.role] = (n[w.role] || 0) + 1;
  const list = Object.entries(n).map(([r, c]) => plural(c, ROLES[r].name.toLowerCase())), team = list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list.at(-1) : list[0];
  if (kindOf(s) === "stash") return `No production, just storage and a bed. ${p.where}`;
  if (s.kind === "line") return `A mixing line for product you grow somewhere else. Run by ${team}. ${p.where}`;
  const what = !list.length ? "You can't hire anyone here, so you run every station by hand." : `Run by ${team}${s.handPack ? `. You ${s.handCook ? "cook and pack" : "pack"} by hand` : ""}.`;
  return `${what.replace(/\.\.$/, ".")} ${p.where}`;
}

function facts(s) {
  const q = stepOf(s); if (kindOf(s) === "stash") return "";
  const cost = q.gear + q.hire, profit = net(q), f = [
    ["Makes", `${q.units}`, "a day"],
    ["Sells for", usd(q.price), q.recipe.length ? `each, ${q.recipe.length === 1 ? "1 ingredient" : q.recipe.length + " ingredients"}` : "each, unmixed"],
    [s.kind === "line" ? "Added profit" : "Daily profit", usd(profit), `after ${usd(q.supplies)} supplies${q.wages ? ` and ${usd(q.wages)} wages` : ""}`],
    ["Cost to set up", usd(cost), q.hire ? `${usd(q.gear)} gear, ${usd(q.hire)} hiring` : "all gear"],
    ["Pays back in", profit > 0 ? plural(Math.max(1, Math.ceil(cost / profit)), "day") : "—", "not counting the property"],
    ["Slowest part", esc(q.limit), "add here to make more"],
  ];
  return `<dl class="facts">${f.map(([a, b, c]) => `<div><dt>${a}</dt><dd${/^[A-Z]/.test(b) ? ' class="words"' : ""}>${b}<small>${c}</small></dd></div>`).join("")}</dl>`;
}

function link(k, text) { const i = item(k); return i ? `<button type="button" class="link" data-piece="${k}">${esc(text || nameOf(i))}</button>` : esc(k); }

// The letter or number that tells one station from the next: P4, D2, or the A in Lab Oven A.
const mark = (i) => (/^[A-Z]\d+$/.test(i.short) ? i.short : i.short.split(" ")[1] || "");
function workerCard(w, s) {
  const role = ROLES[w.role], open = st.worker === w.id, q = stepOf(s), busy = q.busy[w.id] ?? 0, stations = w.stations.filter((k) => item(k).step <= st.step), rs = routes(w);
  const kinds = {}; for (const k of stations) { const n = ITEMS[item(k).t].name; kinds[n] = (kinds[n] || 0) + 1; }
  const brief = Object.entries(kinds).map(([n, c]) => plural(c, n, n.replace(/y$/, "ie") + "s")).concat(rs.length ? plural(rs.length, "route") : []).join(", ");
  const later = w.step > st.step;
  let body = "";
  if (open) {
    const done = (placed[s.id] || []).includes("w_" + w.id), lk = item("lk_" + w.id);
    body = `<div class="clip"><div><h4>1. Hire and pay</h4><p>${usd(role.fee)} hiring fee plus $100 for each worker you already have here. Put ${usd(role.pay)} a day in ${link(lk.k, "their locker")} <span class="soft">(${where(lk).toLowerCase()})</span>.</p></div>`;
    let n = 2;
    if (w.supplies) body += `<div><h4>${n++}. Set the supplies</h4><p>${link(w.supplies)} <span class="soft">${esc(tip(item(w.supplies)))}</span></p></div>`;
    if (stations.length) body += `<div><h4>${n++}. Assign ${plural(stations.length, "station")} <span class="soft">of ${role.stations}</span></h4><ul class="set${stations.some((k) => mark(item(k))) ? "" : " bare"}">${stations.map((k) => { const i = item(k), to = pick(i.to), extra = i.t === "chem" ? "Recipe: Liquid Meth. " : i.t === "mixer" ? `${pick(i.ing)}. ` : ""; return `<li><span class="n">${esc(mark(i))}</span><div>${link(k)}<div class="to">${extra}${to ? `Destination: ${esc(nameOf(item(to)))}` : ""}</div></div></li>`; }).join("")}</ul></div>`;
    if (rs.length) body += `<div><h4>${n++}. Add ${plural(rs.length, "route")}, in this order <span class="soft">of ${role.routes}</span></h4><ul class="set">${rs.map((r, x) => `<li><span class="n">${x + 1}</span><div>${link(r.from)} <span class="soft">to</span> ${link(r.to)}</div></li>`).join("")}</ul><p class="small soft">Handlers try the top route first. The numbers on the plan match this list.</p></div>`;
    body += `<label class="check"><input type="checkbox" data-done="w_${w.id}"${done ? " checked" : ""}> ${esc(workerName(w))} is set up</label><button type="button" class="quiet show" data-act="show">Show on plan</button></div>`;
  }
  const ok = (placed[s.id] || []).includes("w_" + w.id);
  return `<li class="${open ? "open" : ""}"><button type="button" class="who" data-worker="${w.id}" aria-expanded="${open}"${later ? " disabled" : ""}><span class="tag ${w.role}">${ok ? "✓" : esc(shortOf(item("lk_" + w.id)))}</span><span><b>${esc(workerName(w))}</b><span class="d">${esc(brief)}</span></span><span class="busy">${busy}% busy<span class="meter"><i style="width:${Math.min(100, busy)}%"></i></span></span></button>${body}</li>`;
}

function workersTab(s) {
  if (kindOf(s) === "stash") return `<div class="card stack"><h2>What goes where</h2><ul class="list">${here(s).filter((i) => i.note).map((i) => `<li>${link(i.k)}: ${esc(i.note)}</li>`).join("")}</ul></div>`;
  const team = crew(s), later = s.workers.length - team.length;
  let html = "";
  if (team.length) html += `<ul class="crew">${team.map((w) => workerCard(w, s)).join("")}</ul>`;
  if (later) html += `<p class="small soft">${plural(later, "more worker")} at the next step.</p>`;
  if (s.hand || s.handPack) html += `<div class="card stack"><h2>${s.hand ? "Your round" : "Your part"}</h2><ol class="list">${handRound(s).map((t) => `<li>${t}</li>`).join("")}</ol></div>`;
  if (team.length) html += `<div class="card stack"><h3>Before you leave them to it</h3><ul class="list small"><li>Hire workers from Manny at the Warehouse once you reach Hoodlum V.</li><li>Use the management clipboard twice: once on the worker to assign stations, then on each station to set its destination.</li><li>Put pay in the locker before 4 AM. A worker with no pay won't work that day.</li><li>A pot or drying rack with no destination won't be emptied.</li><li>If you move a piece, set its destination and routes again.</li></ul></div>`;
  return html;
}
function handRound(s) {
  const has = (t) => s.items.some((i) => i.t === t), r = [];
  if (s.hand && (has("pot") || has("air") || has("bed"))) r.push(`Harvest, replant and water. ${has("bed") ? "Make spawn first." : ""}`.trim());
  if (s.hand && has("dry")) r.push("Move the harvest to the drying racks and collect the last batch.");
  if (s.handPack && has("spawn")) r.push(`Load ${link("sp1", "the spawn station")} with syringes and grain bags. Only handlers do that, and there's no room for one here.`);
  if ((s.hand || s.handCook) && has("cauldron")) r.push("Load each cauldron with 20 leaves and 1 gasoline, then move the paste to the oven.");
  if (s.hand && has("chem")) r.push("Start a cook at each chemistry station, then move the liquid to its oven.");
  if (s.hand || s.handPack) r.push(`Fill jars at the ${link("pack", "packaging station")} and put them in ${link("fin", "the finished rack")}.`);
  r.push("Want a better price? Carry it unmixed to a property with a mix line before you pack it.");
  return r;
}

const ZONES = [["Heating and cooling", ["heat", "cool"]], ["Growing", ["pot", "air", "bed", "spawn"]], ["Drying", ["dry"]], ["Cooking", ["chem", "cauldron", "oven"]], ["Mixing", ["mixer"]], ["Packaging", ["pack", "press"]], ["Storage", ["rack", "mrack", "srack", "closet"]], ["Workers", ["locker", "trash", "sleep"]]];
function buildTab(s) {
  const all = here(s), done = placed[s.id] || [], n = all.filter((i) => done.includes(i.k)).length;
  let html = `<div class="card stack"><div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline"><h2>${n} of ${all.length} placed</h2><button type="button" class="link" data-act="reset"${n ? "" : " hidden"}>Clear ticks</button></div><div class="prog"><i style="width:${(n / all.length) * 100}%"></i></div><p class="small soft">Tick pieces as you place them. Ticks are saved in this browser. The dark edge on each piece is its front.${s.steps.length > 1 ? " Nothing moves between steps, you only add." : ""}</p></div>`;
  for (let step = 1; step <= st.step; step++) for (const [zone, types] of ZONES) {
    const list = all.filter((i) => i.step === step && types.includes(i.t)); if (!list.length) continue;
    html += `<div class="card"><h3>${zone}${s.steps.length > 1 ? ` <span class="soft" style="font-weight:500">· ${stepName(s, step - 1)} step</span>` : ""}</h3><ul class="build" style="margin-top:10px">${list.map((i) => `<li class="${done.includes(i.k) ? "ok" : ""}"><label><input type="checkbox" data-done="${i.k}" aria-label="${esc(nameOf(i))} placed"${done.includes(i.k) ? " checked" : ""}></label><button type="button" data-piece="${i.k}">${esc(nameOf(i))}<span>${where(i)}${faces(i)}</span></button></li>`).join("")}</ul></div>`;
  }
  return html;
}

export function gearList(s, items = here(s)) {
  const rows = {}, add = (n, c, k = 1) => ((rows[n] ||= { n, c, q: 0 }).q += k);
  for (const i of items) { const t = ITEMS[i.t]; add(i.t === "heat" || i.t === "cool" ? "AC Unit" : t.name, t.price); if (["pot", "air"].includes(i.t)) { add("Suspension Rack", 40); add("Full Spectrum Grow Light", 200); } }
  return Object.values(rows).sort((a, b) => b.q * b.c - a.q * a.c);
}
function shopTab(s) {
  const q = stepOf(s), list = gearList(s), needs = supplyNeeds(s, q);
  const day = needs.reduce((a, r) => a + r[1] * r[2], 0);
  return `<div class="card"><h2>Gear</h2><table><thead><tr><th>Item</th><th class="r">Count</th><th class="r">Each</th><th class="r">Total</th></tr></thead><tbody>${list.map((r) => `<tr><td>${esc(r.n)}</td><td class="r num">${r.q}</td><td class="r num">${usd(r.c)}</td><td class="r num">${usd(r.q * r.c)}</td></tr>`).join("")}</tbody><tfoot><tr><td colspan="3">All gear</td><td class="r num">${usd(q.gear)}</td></tr></tfoot></table></div>
${needs.length ? `<div class="card"><h2>Supplies for one day</h2><table><thead><tr><th>Item</th><th class="r">Count</th><th class="r">Each</th><th class="r">Total</th></tr></thead><tbody>${needs.map(([n, a, c]) => `<tr><td>${esc(n)}</td><td class="r num">${a}</td><td class="r num">${usd(c)}</td><td class="r num">${usd(a * c)}</td></tr>`).join("")}</tbody><tfoot><tr><td colspan="3">A day</td><td class="r num">${usd(day)}</td></tr></tfoot></table></div>` : ""}`;
}

function chainHtml(m, extra) {
  return `<ol class="chain">${m.steps.map((x, i) => `<li><span class="n">${i + 1}</span><b>${esc(x.ingredient)}</b><span class="num">${usd(x.price)}</span><span class="fx">${esc(x.effects.join(", "))}</span>${extra ? extra(i) : ""}</li>`).join("")}</ol>`;
}
function mixTab(s) {
  const q = stepOf(s); if (kindOf(s) === "stash") return `<div class="card"><p>Nothing is mixed here.</p></div>`;
  if (!q.recipe.length) { const n = Math.max(...Object.keys(BEST[s.product])); return `<div class="card stack"><h2>Sold unmixed</h2><p>This ${s.steps.length > 1 ? "step" : "setup"} has no mixing stations, so it sells for ${usd(q.price)} each.${s.steps.length > 1 ? " The next step adds them." : ` Mixed with the best ${n} ingredients it would sell for ${usd(mix(s.product, BEST[s.product][n]).price)}.`}</p><p><a href="#mixes">Open the mix calculator</a></p></div>`; }
  const m = mix(s.product, q.recipe), first = here(s).filter((i) => i.t === "mixer").sort((a, b) => a.k.localeCompare(b.k));
  return `<div class="card stack"><div><h2>${usd(m.price)} each</h2><p class="soft">Starts at ${usd(m.plain)} plain, ${usd(m.cost)} of ingredients in each one.</p></div>${chainHtml(m, (i) => `<span class="fx">${link(first[i].k)}</span>`)}<p class="small soft">Most profit for ${plural(q.recipe.length, "ingredient")}, found by checking every combination. Order matters. Saves with randomized mixing give different effects.</p></div>`;
}

function pieceCard(s) {
  const i = item(st.piece); if (!i) return "";
  const w = s.workers.find((x) => x.stations.includes(i.k)), to = i.step <= st.step && pick(i.to), fed = i.step <= st.step ? crew(s).flatMap((x) => routes(x).filter((r) => r.to === i.k).map((r) => [x, r])) : [];
  return `<div class="card piece"><header><div><h2>${esc(nameOf(i))}</h2>${nameOf(i) === ITEMS[i.t].name ? "" : `<p class="soft">${esc(ITEMS[i.t].name)}</p>`}</div><button type="button" class="x" data-act="close" aria-label="Close details">×</button></header><p><strong>${where(i)}</strong>${faces(i)}</p>${i.step > st.step ? `<p>Leave this spot empty for now. It comes at the ${stepName(s, i.step - 1)} step.</p>` : `<p>${esc(tip(i))}</p>`}${w && w.step <= st.step ? `<p>Run by <button type="button" class="link" data-worker="${w.id}">${esc(workerName(w))}</button></p>` : ""}${to ? `<p>Destination: ${link(to)}</p>` : ""}${fed.map(([x, r]) => `<p>Loaded from ${link(r.from)} by <button type="button" class="link" data-worker="${x.id}">${esc(workerName(x))}</button></p>`).join("")}<button type="button" class="quiet show" data-act="show">Show on plan</button></div>`;
}

const tabs = () => [...TABS, ...(extra.tabs || [])];
const TABS = [["workers", "Workers", workersTab], ["build", "Build", buildTab], ["shop", "Shopping", shopTab], ["mix", "Mix", mixTab]];
export function drawSide() {
  const s = setup(), side = $(".side"); if (!side) return;
  $("#detail").innerHTML = st.piece ? pieceCard(s) : "";
  $("#panel").innerHTML = tabs().find((t) => t[0] === st.tab)[2](s);
  $("#panel").setAttribute("aria-labelledby", "tab-" + st.tab);
  for (const b of side.querySelectorAll("[role=tab]")) { const on = b.dataset.tab === st.tab; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; }
}

function drawSetup() {
  const s = setup(), p = PROPERTIES[s.property], kinds = ORDER.map((k) => byId[`${s.property}-${k}`]).filter(Boolean);
  document.title = `${title(s)} layout, Schedule I`;
  const stepper = s.steps.length > 1 ? `<div class="seg" role="group" aria-label="Build step">${s.steps.map((q, i) => `<button type="button" data-step="${i + 1}" aria-pressed="${st.step === i + 1}">${stepName(s, i)}<small>${esc(q.rank)}</small></button>`).join("")}</div>` : `<p class="small soft" style="margin:0">Needs ${esc(s.steps[0].rank)}</p>`;
  const groups = [["grow", "Growing"], ["dry", "Drying"], ["cook", "Cooking"], ["mix", "Mixing"], ["pack", "Packaging"], ["store", "Storage"], ["heat", "Heater"], ["cool", "Cooler"], ["locker", "Lockers"]].filter(([g]) => s.items.some((i) => ITEMS[i.t].group === g));
  main.innerHTML = `<div class="page">${propertyPicker(s)}
<div class="head"><div><h1>${esc(title(s))}</h1><p>${esc(intro(s))}</p></div><div class="pick"><nav class="seg" aria-label="Product">${kinds.map((x) => `<a href="#${x.id}"${x.id === s.id ? ' aria-current="true"' : ""}>${KIND[kindOf(x)]}</a>`).join("")}</nav>${stepper}</div></div>
<div id="facts">${facts(s)}</div>
<div class="work"><section class="board" aria-label="Floor plan"><div class="bar"><h2>Floor plan</h2>${kindOf(s) === "stash" ? "" : `<button type="button" class="quiet" data-act="flow" aria-pressed="${st.flow}">Show product flow</button>`}<div class="end"><button type="button" class="quiet" data-act="out" aria-label="Zoom out">−</button><button type="button" class="quiet" data-act="in" aria-label="Zoom in">+</button><button type="button" class="quiet" data-act="fit">Fit</button></div></div><div class="sheet" tabindex="0" aria-label="Floor plan, scrollable"></div><div class="legend">${groups.map(([g, n]) => `<span><i style="background:var(--${g})"></i>${n}</span>`).join("")}<span><i style="background:var(--door)"></i>Door</span><span><i style="background:var(--grid5)"></i>Keep clear</span>${s.steps.length > 1 && st.step < s.steps.length ? '<span><i style="border-style:dashed"></i>Later step</span>' : ""}</div></section>
<section class="side" aria-label="Setup details"><div id="detail"></div><div class="tabs" role="tablist">${tabs().map(([k, n]) => `<button type="button" role="tab" id="tab-${k}" data-tab="${k}" aria-controls="panel">${k === "workers" && !s.workers.length ? "By hand" : n}</button>`).join("")}</div><div id="panel" class="stack" role="tabpanel"></div></section></div></div>`;
  drawPlan(); drawSide();
  const cur = $(".prop[aria-current]"), strip = $(".props"); if (cur && strip) strip.scrollLeft = cur.offsetLeft - strip.offsetLeft - 16;
}

/* ---------- compare page ---------- */
export const ROAD = [
  ["Your first hires", "Hoodlum V", "Weed needs the least gear, and two workers run the whole room.", [["storage-unit-weed", 1], ["bungalow-weed", 1], ["barn-weed", 1]]],
  ["First cooks", "Peddler III", "Meth needs no growing, so chemists do almost everything. Turn the storage unit into a mix line for the weed you grow in the other rooms.", [["bungalow-meth", 1], ["barn-meth", 1], ["storage-unit-line", 1]]],
  ["Eight mixers", "Hustler III", "The full mix chain is where the money is. Fill the barn first, then the bungalow, and send unpacked weed from the sweatshop to the mix line.", [["barn-shroom", 3], ["bungalow-meth", 3], ["sweatshop-weed", 1], ["storage-unit-line", 1]]],
  ["Everything unlocked", "Enforcer I", "Cocaine in the two rooms that make the most of it, then a different product in each of the others, since customers don't all like the same one.", [["docks-warehouse-coke", 3], ["barn-coke", 3], ["manor-shroom", 3], ["bungalow-meth", 3], ["sweatshop-weed", 1], ["storage-unit-line", 1]]],
];
function drawCompare() {
  document.title = "Compare Schedule I setups";
  const rows = SETUPS.filter((s) => !["stash"].includes(kindOf(s))).map((s) => { const q = s.steps.at(-1); return { s, q, name: title(s), workers: s.workers.length, units: q.units, price: q.price, net: net(q), cost: q.gear + q.hire, per: net(q) / Math.max(1, s.workers.length), rank: rankValue(q.rank) }; });
  const k = st.sort; rows.sort((a, b) => (k === "name" ? a.name.localeCompare(b.name) : a[k] - b[k]) * (st.desc ? -1 : 1));
  const cols = [["name", "Setup", ""], ["rank", "Needs", ""], ["workers", "Workers", "r"], ["units", "Units a day", "r"], ["price", "Sells for", "r"], ["net", "Daily profit", "r"], ["per", "Profit per worker", "r"], ["cost", "Cost to set up", "r"]];
  main.innerHTML = `<div class="page"><h1>Compare every setup</h1><p class="soft" style="max-width:70ch;margin:8px 0 20px">All at their full step. Profit assumes you can sell everything you make, and your dealers and customers usually run out first.</p>
<div class="wide"><table><thead><tr>${cols.map(([c, n, r]) => `<th class="${r}"${k === c ? ` aria-sort="${st.desc ? "descending" : "ascending"}"` : ""}><button type="button" data-sort="${c}">${n}</button></th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr><td><a href="#${r.s.id}">${esc(r.name)}</a></td><td>${esc(r.q.rank)}</td><td class="r num">${r.workers || "—"}</td><td class="r num">${r.units}</td><td class="r num">${usd(r.price)}</td><td class="r num">${usd(r.net)}</td><td class="r num">${r.workers ? usd(r.per) : "—"}</td><td class="r num">${usd(r.cost)}</td></tr>`).join("")}</tbody></table></div>
<section class="gap"><h2>What to run when</h2><ul class="road">${ROAD.map(([n, rank, why, list]) => `<li><h3>${n}</h3><p class="small soft">${rank}</p><p style="margin-top:8px">${why}</p><ul>${list.filter(([id]) => byId[id]).map(([id, x]) => { const s = byId[id], z = Math.min(x, s.steps.length); return `<li><a href="#${id}/${z}">${esc(title(s))}<span>${s.steps.length > 1 ? stepName(s, z - 1) : ""}</span></a></li>`; }).join("")}</ul></li>`).join("")}</ul></section></div>`;
}

/* ---------- mix page ---------- */
function drawMixes() {
  document.title = "Schedule I mix calculator";
  const m = mix(st.base, st.recipe), sizes = Object.keys(BEST[st.base]);
  main.innerHTML = `<div class="page"><h1>Mix calculator</h1><p class="soft" style="max-width:70ch;margin:8px 0 20px">Add ingredients in the order they go through your mixing stations. Saves with randomized mixing give different effects.</p>
<div class="pick"><div class="seg" role="group" aria-label="Product">${Object.keys(BEST).map((b) => `<button type="button" data-base="${b}" aria-pressed="${st.base === b}">${KIND[b]}</button>`).join("")}</div><div class="seg" role="group" aria-label="Load the most profitable mix">${sizes.map((n) => `<button type="button" data-best="${n}" aria-pressed="${st.recipe.join() === BEST[st.base][n].join()}">Best ${n}</button>`).join("")}</div></div>
<div class="mixer"><div class="ings">${Object.entries(INGREDIENTS).map(([n, g]) => `<button type="button" data-add="${esc(n)}"${st.recipe.length >= 12 ? " disabled" : ""}>${esc(n)}<span>${usd(g.price)}, ${esc(g.effect)}</span></button>`).join("")}</div>
<div class="card stack"><div><p class="big num">${usd(m.price)}</p><p class="soft">${usd(m.price - m.cost)} after ${usd(m.cost)} of ingredients. ${KIND[st.base]} is ${usd(m.plain)} plain.</p></div>${st.recipe.length ? chainHtml(m, (i) => `<span class="fx"><button type="button" class="link" data-drop="${i}">Remove</button></span>`) : `<p>Pick an ingredient to start.</p>`}${st.recipe.length ? '<button type="button" class="quiet" data-act="empty">Start over</button>' : ""}</div></div></div>`;
}

/* ---------- routing and events ---------- */
function read() {
  const h = decodeURIComponent(location.hash.slice(1)), before = st.page + st.id;
  st.piece = st.worker = null; st.zoom = 0;
  if (h === "compare" || h === "mixes" || extra.pages?.[h]) st.page = h;
  else {
    st.page = "setup";
    // Links from the old site look like barn-coke-3.
    const m = h.match(/^(.*?)(?:[-/](\d))?$/), id = m && byId[m[1]] ? m[1] : "barn-coke", same = id === st.id && before.startsWith("setup");
    st.id = id; const n = byId[id].steps.length; st.step = m?.[2] ? Math.min(n, Math.max(1, +m[2])) : same ? Math.min(st.step, n) : n;
  }
  draw();
}
function draw() {
  for (const a of document.querySelectorAll("[data-nav]")) a.toggleAttribute("aria-current", a.dataset.nav === st.page);
  ({ setup: drawSetup, compare: drawCompare, mixes: drawMixes, ...extra.pages })[st.page]();
}
function refresh() { drawPlan(); drawSide(); }
function redraw(keep) { draw(); const el = keep && $(keep); if (el) el.focus({ preventScroll: true }); }
function choosePiece(k) {
  st.piece = st.piece === k ? null : k;
  refresh(); if (st.piece && innerWidth > 1080) reveal();
  if (st.piece && innerWidth <= 1080) $("#detail").scrollIntoView({ block: "nearest" });
}
// Scrolls the plan, not the page, until the selected piece shows.
function reveal() {
  const on = $(".pc.sel") || $(".pc.on"), box = $(".sheet"); if (!on || !box) return;
  const a = on.getBoundingClientRect(), z = box.getBoundingClientRect();
  if (a.top < z.top || a.bottom > z.bottom || a.left < z.left || a.right > z.right) box.scrollBy({ left: a.left - z.left - z.width / 2 + a.width / 2, top: a.top - z.top - z.height / 2 + a.height / 2 });
}
export const say = (t) => { $("#say").textContent = t; };

function listen() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button, .pc, a"); if (!b) return;
    const d = b.dataset;
    if (d.piece) { const fromList = b.tagName === "BUTTON"; choosePiece(d.piece); if (fromList) $(`#panel [data-piece="${d.piece}"]`)?.focus({ preventScroll: true }); }
    else if (d.worker) { const inCard = b.closest("#detail"); st.piece = null; st.worker = st.worker === d.worker && !inCard ? null : d.worker; st.tab = "workers"; refresh(); $(`.who[data-worker="${d.worker}"]`)?.focus({ preventScroll: !inCard }); }
    else if (d.tab) { st.tab = d.tab; drawSide(); }
    else if (d.step) { const s = +d.step; history.replaceState(null, "", `#${st.id}${s === setup().steps.length ? "" : "/" + s}`); st.step = s; if (st.worker && !crew().some((w) => w.id === st.worker)) st.worker = null; redraw(`[data-step="${s}"]`); }
    else if (d.sort) { st.desc = st.sort === d.sort ? !st.desc : d.sort !== "name" && d.sort !== "rank" && d.sort !== "cost"; st.sort = d.sort; redraw(`[data-sort="${d.sort}"]`); }
    else if (d.base) { st.base = d.base; redraw(`[data-base="${d.base}"]`); }
    else if (d.best) { st.recipe = [...BEST[st.base][d.best]]; redraw(`[data-best="${d.best}"]`); }
    else if (d.add) { st.recipe.push(d.add); redraw(`[data-add="${d.add}"]`); say(`${d.add} added. ${usd(mix(st.base, st.recipe).price)} each.`); }
    else if (d.drop) { st.recipe.splice(+d.drop, 1); redraw(`[data-drop="${Math.min(+d.drop, st.recipe.length - 1)}"]`); }
    else if (d.act === "close") { st.piece = null; refresh(); }
    else if (d.act === "flow") { st.flow = !st.flow; st.piece = st.worker = null; b.setAttribute("aria-pressed", st.flow); refresh(); }
    else if (d.act === "in" || d.act === "out") { st.zoom = Math.max(6, Math.min(60, (st.zoom || fitZoom()) * (d.act === "in" ? 1.25 : 0.8))); drawPlan(); }
    else if (d.act === "fit") { st.zoom = fitZoom(true); drawPlan(); }
    else if (d.act === "show") { $(".board").scrollIntoView(); reveal(); }
    else if (d.act === "defaults") { look.save({ color: "red", mode: "auto" }); openSettings(); $("#dialog [data-act=defaults]").focus(); }
    else if (d.act === "wipe") { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Press again to clear every setup"; } else { placed = {}; store.set("scl-placed-2", placed); b.textContent = "Ticks cleared"; if (st.page === "setup") refresh(); } }
    else if (d.act === "empty") { st.recipe = []; redraw(); }
    else if (d.act === "reset") { delete placed[st.id]; store.set("scl-placed-2", placed); refresh(); }
  });
  document.addEventListener("change", (e) => {
    const k = e.target.dataset?.done; if (e.target.closest("#dialog")) return changeSetting(e.target); if (!k) return;
    placed = store.get("scl-placed-2", placed); // another tab may have changed it
    const set = new Set(placed[st.id] || []); e.target.checked ? set.add(k) : set.delete(k);
    placed[st.id] = [...set]; store.set("scl-placed-2", placed); refresh(); $(`[data-done="${k}"]`)?.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && st.page === "setup" && (st.piece || st.worker)) { if (st.piece) st.piece = null; else st.worker = null; refresh(); }
    if (e.target.role === "tab" && ["ArrowRight", "ArrowLeft"].includes(e.key)) { const all = tabs(), n = all.findIndex((t) => t[0] === st.tab), t = all[(n + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length][0]; st.tab = t; drawSide(); $("#tab-" + t).focus(); }
  });
  let wait;
  addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { if (st.page === "setup" && !st.zoom) drawPlan(); }, 120); });
  addEventListener("hashchange", () => { read(); scrollTo({ top: Math.min(scrollY, 0) }); });
}

/* ---------- settings ---------- */
const COLORS = { red: "Red", green: "Green", blue: "Blue", purple: "Purple", gray: "Gray" };
const MODES = { auto: "Match device", light: "Light", dark: "Dark" };
const PARTS = { grid: "Grid lines", axes: "Tile numbers", fronts: "Front marks", legend: "Color key" };
function openSettings() {
  const s = look.read(), d = $("#dialog");
  d.innerHTML = `<form method="dialog"><header><h2 id="dialog-title">Settings</h2><button class="x" aria-label="Close settings">×</button></header>
<fieldset><legend>Theme</legend><div class="swatches">${Object.entries(COLORS).map(([k, n]) => `<label><input class="sr" type="radio" name="color" value="${k}"${s.color === k ? " checked" : ""}><i data-theme="${k}"></i>${n}</label>`).join("")}</div></fieldset>
<fieldset><legend>Light or dark</legend><div class="choice">${Object.entries(MODES).map(([k, n]) => `<label><input class="sr" type="radio" name="mode" value="${k}"${s.mode === k ? " checked" : ""}>${n}</label>`).join("")}</div></fieldset>
<fieldset><legend>Show on floor plans</legend><div class="two">${Object.entries(PARTS).map(([k, n]) => `<label class="check"><input type="checkbox" name="${k}"${s[k] === false ? "" : " checked"}>${n}</label>`).join("")}</div></fieldset>
<div class="row"><button class="solid">Done</button><button type="button" class="quiet" data-act="defaults">Reset settings</button><button type="button" class="quiet" data-act="wipe">Clear all build ticks</button></div></form>`;
  if (!d.open) d.showModal();
}
function changeSetting(el) { look.save({ ...look.read(), [el.name]: el.type === "checkbox" ? el.checked : el.value }); }

export function start(more = {}) {
  extra = more;
  document.body.insertAdjacentHTML("beforeend", '<dialog id="dialog" aria-labelledby="dialog-title"></dialog>');
  $("#settings").addEventListener("click", openSettings);
  $("#dialog").addEventListener("click", (e) => { if (e.target.id === "dialog") e.target.close(); });
  listen(); read();
}
