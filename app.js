import { PROPERTIES } from "./lib/properties.js";
import { ITEMS, ROLES, PRODUCTS, SUPPLIES, GOODS, SHOPS, JAR, LIGHT, HIRE_MORE, TOOLS, rankValue, stackOf, soldAt } from "./lib/game.js";
import { mix, INGREDIENTS, STRAINS, HOME_GROWN } from "./lib/mix.js";
import { floorplan, thumb } from "./lib/floorplan.js";
import { shelves, byHand, shopping, takers, bringers, bigger, fitted, goods } from "./lib/shelves.js";
import { SETUPS, BEST, SEEDS } from "./data/setups.js";

export const $ = (s, el = document) => el.querySelector(s);
const main = $("#main");
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const usd = (n) => (n < 0 ? "−$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US");
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0] || "");
let extra = {}; // the admin page adds a tab and a page here
const byId = Object.fromEntries(SETUPS.map((s) => [s.id, s]));
const ORDER = ["weed", "meth", "shroom", "coke", "line", "stash"];
const KIND = { ...Object.fromEntries(Object.entries(PRODUCTS).map(([k, p]) => [k, p.name])), line: "Mix line", stash: "Stash" };
const FACE = ["down", "up", "right", "left"];

export const store = {
  get(k, or) { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch { return or; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: progress just isn't kept */ } },
};
export const st = { page: "setup", id: "barn-coke", step: 3, tab: "workers", worker: null, piece: null, flow: false, zoom: 0, sort: "net", desc: true, base: "coke", seed: HOME_GROWN, recipe: [...BEST.coke[8]] };
let placed = store.get("scl-placed-2", {});

/* ---------- facts about one setup ---------- */
export const setup = () => byId[st.id];
export const stepOf = (s = setup()) => s.steps[Math.min(st.step, s.steps.length) - 1];
export const stepName = (s, i) => (s.steps.length === 3 ? ["Start", "Grow", "Full"] : ["Start", "Full"])[i];
const pick = (v, step = st.step) => (Array.isArray(v) ? v[step - 1] : v);
export const here = (s = setup()) => s.items.filter((i) => i.step <= st.step);
export const crew = (s = setup()) => s.workers.filter((w) => w.step <= st.step);
const item = (k, s = setup()) => s.items.find((i) => i.k === k);
const routes = (w, step = st.step) => (w.routes || []).filter((r) => r.step <= step && !(r.until < step));
// True while a rank still lies ahead of the one this step needs.
const ahead = (rank, s) => rankValue(stepOf(s).rank) < rankValue(rank);
export const net = (q) => q.sales - q.supplies - q.wages;
const kindOf = (s) => s.kind || s.product;
const title = (s) => `${PROPERTIES[s.property].name} ${KIND[kindOf(s)].toLowerCase()}`;
const nameOf = (i, s = setup()) => (i.ing ? (i.t === "mixer" ? i.name : `${pick(i.ing) || "Ingredient"} storage`) : i.t === "locker" ? `${workerName(s.workers.find((w) => w.id === i.owner), s)}'s locker` : i.name);
const workerName = (w, s = setup()) => { const same = s.workers.filter((x) => x.role === w.role); return ROLES[w.role].name + (same.length > 1 ? " " + (same.indexOf(w) + 1) : ""); };
const span = (a, n) => (n > 1 ? `${a}\u2060–\u2060${a + n - 1}` : a); // the joiners keep a range on one line
const where = (i) => `${i.w > 1 ? "Columns" : "Column"} ${span(i.x, i.w)}, ${i.h > 1 ? "rows" : "row"} ${span(i.y, i.h)}${i.floor ? ", upstairs" : ""}`;
const faces = (i) => (["heat", "cool", "trash", "sleep"].includes(i.t) ? "" : ` · faces ${FACE[i.side]}`);
const codeOf = (w) => (w.role === "cleaner" ? "CL" : ROLES[w.role].name[0]) + (workerName(w).match(/\d+/)?.[0] || ""); // B1, C2, H1
const shortOf = (i) => { if (i.ing && i.t !== "mixer") return pick(i.ing) || pick(i.ing, setup().steps.length) || ""; return i.t === "locker" ? codeOf(setup().workers.find((w) => w.id === i.owner)) : i.short; };

function tip(i, s = setup()) {
  const q = stepOf(s), plain = PRODUCTS[s.product].name.toLowerCase();
  if (s.kind === "stash") return (i.note || "") + (i.t === "press" ? ` It unlocks at ${ITEMS.press.rank}.` : "");
  switch (i.t) {
    case "air":
    case "pot": return `Put a suspension rack and ${ahead(LIGHT.rank, s) ? `an LED grow light on it. Swap the light for a full spectrum one at ${LIGHT.rank}.` : "a full spectrum light on it."} ${i.t === "air" ? `Air pots grow 15% faster and need water about twice as often${s.hand ? "" : ", which the botanist keeps up with"}. ` : ""}${s.hand ? "Use extra long-life soil, one seed and one fertilizer per plant." : "In its clipboard settings, pick the seed and add fertilizer, or the botanist will skip the fertilizer."}${s.items.some((x) => x.t === "heat") && q.temps?.[i.k] ? ` The heater keeps it near ${q.temps[i.k]}°C, so it grows about ${Math.round(Math.min((q.temps[i.k] - 20) / 20, 1) * 50)}% faster.` : ""}`;
    case "bed": return `${s.hand ? "Use one mushroom substrate, one spawn and one fertilizer." : "It needs mushroom substrate and spawn. Add fertilizer in its clipboard settings."} Mushrooms only grow at 15°C or colder${!s.items.some((x) => x.t === "cool") ? `. It's always about ${PROPERTIES[s.property].temp}°C in here, so you need no cooler` : q.temps?.[i.k] !== undefined ? ` and the cooler keeps this one near ${q.temps[i.k]}°C` : ""}.`;
    case "dry": return `Fertilized plants come out Premium. One cycle here, 12 hours, makes them Heavenly. ${s.hand ? "Take them out after that." : "Set the target quality to Heavenly."}`;
    case "spawn": { const rack = nameOf(item(pick(i.to), s)).toLowerCase(); return `One spore syringe and one grain bag make one spawn. It goes into ${/\d/.test(rack) ? "" : "the "}${rack}${crew(s).filter((w) => w.supplies === pick(i.to)).length > 1 ? ", which the botanists share" : ""}.`; }
    case "heat": return "Set it to heat. Leave it running all day.";
    case "cool": return "Set it to cool. Leave it running all day.";
    case "chem": return "Set the recipe to Liquid Meth. One cook takes 8 hours and gives 10 meth after the oven. The meth is as good as its pseudo: Poor from Low-Quality, Standard from the normal one, Premium from High-Quality.";
    case "oven": return `One batch takes 6 hours and gives 10 ${plain}.`;
    case "cauldron": return "20 coca leaves and 1 gasoline per batch. A batch takes 6 hours and is only as good as its worst leaf." + (s.hand ? "" : s.items.some((x) => x.holds === "leaf") ? " A handler brings both from the leaf rack." : ` Drying racks send leaves straight here, so you only add gasoline. A stack of 20 lasts ${lasting(byHand(s, st.step).find((x) => x.k === i.k)?.days || 1)}.`);
    case "mixer": return pick(i.ing) && s.hand ? `Adds ${pick(i.ing)}. Put in 20 ${plain} and 20 ${pick(i.ing)}, then start it. Take the last batch out first, or it won't start. The first time, you name the new mix.` : pick(i.ing) ? `Adds ${pick(i.ing)}. Set its Start Threshold to 20 so it only runs full batches. The first batch waits until you open the station and name the new mix.${pick(i.to) === "press" ? " No brick press yet? Send this one to the packaging station." : ""}` : "Not used yet at this step.";
    case "pack": return `Fills jars, ${JAR.size} ${plain} each.${!q.brick ? "" : s.hand ? " You finish with the brick press, so this one is for when you want jars." : " The line ends in the brick press, so this one is for jars. To switch over, send the last mixer here instead."}`;
    case "press": return `Turns 20 loose ${plain} into one brick, about ${Math.max(1, Math.round(q.units / 20))} a day. Bricks need no jars and dealers take them as they are. It unlocks at ${ITEMS.press.rank}.`;
    case "locker": { const w = s.workers.find((x) => x.id === i.owner); return w ? `${workerName(w)} takes ${usd(ROLES[w.role].pay)} from here every day. ${usd(ROLES[w.role].pay * 7)} covers a week.` : ""; }
    case "trash": return "Place it anywhere in this spot. The cleaner empties it.";
    case "sleep": return "Sleep here to end the day and save.";
  }
  return i.note || "";
}

/* ---------- shelves ---------- */
const NUMBERED = ["shelves", "shop", "cmds"]; // tabs that show the shelf numbers on the plan
const stock = (s = setup()) => shelves(s, st.step);
export const every = (days) => (days >= 2 ? `every ${Math.floor(days)} days` : days >= 1 ? "every day" : days >= 0.5 ? "twice a day" : `${Math.ceil(1 / days)} times a day`);
const lasting = (days) => (days < 1 ? `${Math.floor(days * 24)} hours` : plural(days < 10 ? +days.toFixed(1) : Math.floor(days), "day"));
// P1, P2, P3, P5 becomes "P1 to P3 and P5".
function ranges(marks) {
  const at = (m) => +(m.match(/\d+/)?.[0] ?? m.charCodeAt(0)), runs = [];
  for (const m of [...marks].map(String).sort((a, b) => at(a) - at(b))) { const last = runs.at(-1); last && at(m) === at(last.at(-1)) + 1 ? last.push(m) : runs.push([m]); }
  return join(runs.flatMap((r) => (r.length > 2 ? [`${r[0]} to ${r.at(-1)}`] : r)));
}
const CALL = { pot: "pot", air: "pot", bed: "bed", spawn: "spawn station", dry: "drying rack", chem: "chemistry station", oven: "lab oven", cauldron: "cauldron", mixer: "mixer", pack: "packaging station", press: "brick press" };
function stationText(keys) {
  const kinds = {}; for (const k of keys) { const i = item(k); (kinds[CALL[i.t]] ||= []).push(mark(i)); }
  return join(Object.entries(kinds).map(([name, marks]) => (marks[0] ? `${name}${marks.length > 1 ? "s" : ""} ${ranges(marks)}` : `the ${name}`)));
}
function crewText(ids, s) {
  const kinds = {}; for (const id of ids) { const w = s.workers.find((x) => x.id === id); (kinds[w.role] ||= []).push(workerName(w, s)); }
  return join(Object.entries(kinds).map(([role, names]) => (names.length > 1 ? `${ROLES[role].name}s ${ranges(names.map((n) => n.match(/\d+/)[0]))}` : /\d/.test(names[0]) ? names[0] : `the ${names[0].toLowerCase()}`)));
}
const capital = (text) => text.replace(/^./, (c) => c.toUpperCase());
// Who takes from a shelf and who fills it, in one or two sentences.
function uses(x, s) {
  const t = takers(s, st.step, x.k), b = bringers(s, st.step, x.k), out = [];
  const say = (list, verb, rest) => { const ids = [...new Set(list.map((y) => y.w))], you = ids[0] === null; out.push(`${you ? "You" : capital(crewText(ids, s))} ${you || ids.length > 1 ? verb : verb + "s"} ${rest}.`); };
  if (t.length) { const to = stationText(t.flatMap((y) => y.to)); x.holds === "supplies" ? say(t, "use", `it for ${to}`) : say(t, "load", `${to} from it`); }
  if (b.length) { const [verb, what] = { supplies: ["add", "spawn"], leaf: ["add", "leaves"], station: ["add", "leaves"] }[x.holds] || ["fill", "it"]; say(b, verb, `${what} from ${stationText(b.flatMap((y) => y.from))}`); }
  return out.join(" ");
}

const slotSpan = (r) => span(r.from, r.slots);
export const slotName = (r) => `${r.slots > 1 ? "slots" : "slot"} ${slotSpan(r)}`;
const contents = (x) => x.rows.map((r) => `${slotName(r)} ${r.name}`).join(", ");
const shelfNo = (x) => `<button type="button" class="no" data-piece="${x.k}" aria-label="Shelf ${x.n}, ${esc(nameOf(item(x.k)))}">${x.n}</button>`;
const PALETTE = ["grow", "dry", "cool", "pack", "cook", "mix", "locker", "heat", "store"], ALONE = { ing: "mix", raw: "store", station: "heat" };
const tint = (x, n) => `background-color:var(--${x.rows.length > 1 ? PALETTE[n] : ALONE[x.holds] || "pack"})`;
// What to use until a better version unlocks, and when to switch.
const upgrade = (name) => { const [better, g] = Object.entries(GOODS).find(([, g]) => g.before === name) || []; return better ? `. Switch to ${better} at ${g.rank}` : ""; };

// Shelves that a worker also fills. Your own slots need a filter there.
const shared = (x, s) => x.rows.some((r) => r.mine) && x.rows.some((r) => !r.mine) && bringers(s, st.step, x.k).some((b) => b.w);

// A room that ends in a brick press fills jars until you can buy one. How many a day, or 0 once you can.
const jarsNow = (s) => (stepOf(s).brick && ahead(ITEMS.press.rank, s) ? stepOf(s).units / JAR.size : 0);
// What to use until closets unlock. That's before the brick press does, so the finished shelf still fills with jars.
// Whatever pointed at the old piece has to be set again after a swap.
function standIn(x, list, s) {
  const on = fitted(x, "rack"), [r] = on.rows, one = list.length === 1, t = takers(s, st.step, x.k);
  const holds = x.holds === "finished" ? `holds ${r.full} jars, about ${lasting((r.full * JAR.size) / stepOf(s).units)} of work` : `lasts ${lasting(on.days)}${list.some((y) => every(fitted(y, "rack").days) !== every(on.days)) ? " in the busiest one" : ""}`;
  const split = on.rows.length > 1 ? ` Use ${join(on.rows.map((y) => `${slotName(y)} for ${y.name}`))}${s.hand ? "" : ", with filters to match"}.` : "";
  const swap = s.hand ? "" : x.holds === "finished" ? "set that as the packaging station's destination" : x.holds === "supplies" ? `set that as the supplies of ${one ? crewText(t.map((y) => y.w), s) : "its botanists"} and the destination of ${one ? stationText(bringers(s, st.step, x.k).flatMap((b) => b.from)) : "its spawn station"}, then set its filters` : "set its routes again";
  return `<p class="small soft">No closets yet? They unlock at ${ITEMS.closet.rank}. Until then a ${ITEMS.rack.name} (${usd(ITEMS.rack.price)}) fits the same spot and ${holds}.${split}${swap ? ` When you swap ${one ? "it" : "one"} for a closet, ${swap}.` : ""}</p>`;
}

// How to fill one or more shelves that hold the same things in the same slots.
function fillGuide(list, s) {
  const x = list[0], t = ITEMS[x.t], mine = x.rows.filter((r) => r.mine), low = list.reduce((a, b) => (b.days < a.days ? b : a)), stash = x.holds === "stash", jars = jarsNow(s);
  const wait = x.t === "closet" && ahead(t.rank, s) ? standIn(low, list, s) : "", daily = (y, n) => y.rows[n].day || (y.holds === "jars" ? jars : 0);
  if (!mine.length) { const [r] = x.rows, days = r.full / r.day; return `<p>Leave it empty. ${x.holds === "finished" ? `It holds ${r.full} ${r.name.toLowerCase()}, about ${lasting(days)} of work.${jars ? ` Until you have the brick press it's ${r.full} jars, about ${lasting(r.full / jars)}.` : ""} Empty it before it's full${s.hand || s.handPack ? "" : ", or the line stops"}.` : "A handler clears it all day."}</p>${wait}`; }
  const a = (f) => { const n = list.map((y) => Math.ceil(f(y) - 1e-9)), lo = Math.min(...n), hi = Math.max(...n); return lo === hi ? hi : `${lo}–${hi}`; };
  const noun = t.slots ? (t.name.includes("Closet") ? "closet" : "rack") : "stack", swap = low.days < 1.2 && bigger(low);
  let html = t.slots ? `<div class="slots" style="--cols:${t.cols}" aria-hidden="true">${x.rows.map((r, n) => `<i${r.mine ? "" : ' class="in"'} style="${tint(x, n)}">${r.mine ? r.stack : ""}</i>`.repeat(r.slots)).join("")}${'<i class="none"></i>'.repeat(x.spare)}</div>` : "";
  html += `<table class="fill"><thead><tr><th>Item</th><th class="r">Slots</th><th class="r">${stash ? "Holds" : "Put in"}</th>${stash ? "" : '<th class="r">A day</th>'}</tr></thead><tbody>${x.rows.map((r, n) => {
    const same = list.every((y) => y.rows[n].name === r.name), from = r.mine ? `${goods(r.name).shop}${upgrade(r.name)}` : `${s.hand ? "You bring it" : "Your workers bring it"} from the ${x.holds === "leaf" ? "drying racks" : "spawn station"}`;
    return `<tr><td><i class="dot" style="${tint(x, n)}"></i>${same ? esc(r.name) : "One ingredient"}<small>${esc(from)}</small></td><td class="r num">${t.slots ? slotSpan(r) : "Fuel"}</td><td class="r num">${r.mine ? r.full : "—"}</td>${stash ? "" : `<td class="r num">${daily(x, n) ? a((y) => daily(y, n)) : "—"}</td>`}</tr>`;
  }).join("")}</tbody></table>`;
  if (Number.isFinite(low.days)) html += `<p><strong>Refill ${every(low.days)}.</strong> ${list.some((y) => every(y.days) !== every(low.days)) ? "The busiest one" : `A full ${noun}`} lasts ${lasting(low.days)}.</p>`;
  else if (x.holds === "jars") html += jars ? `<p><strong>Skip this one once you have the brick press (${ITEMS.press.rank}).</strong> Until then, ${s.hand ? "fill jars at the packaging station. That takes" : "send the last mixer to the packaging station. It fills"} about ${Math.ceil(jars)} jars a day, so a full rack lasts ${lasting(x.rows[0].full / jars)}.${s.hand || takers(s, st.step, x.k).some((y) => y.w) ? "" : " No handler has a route left for them, so carry them over yourself."}</p>` : "<p><strong>You can skip this one.</strong> Bricks need no jars, so only stock it if you sell jars too.</p>";
  if (shared(x, s)) html += `<p class="small"><strong>Slot filter:</strong> whitelist ${join(mine.map((r) => `${slotName(r)} for ${r.name}`))}, so ${x.holds === "leaf" ? "leaves" : "spawn"} can't take ${mine.reduce((a, r) => a + r.slots, 0) > 1 ? "them" : "it"}.</p>`;
  if (swap && swap.days > low.days * 1.2) html += `<p class="small soft">Optional: a ${ITEMS[swap.t].name} (${usd(ITEMS[swap.t].price)}, ${ITEMS[swap.t].rank}) fits the same spot and lasts ${lasting(swap.days)}.${s.hand ? "" : ` Set ${x.holds === "supplies" ? "it as the botanist's supplies" : "its routes"} again when you swap it.`}</p>`;
  return html + wait;
}

const STOCK = { supplies: "Growing supplies", spawn: "Spawn supplies", chem: "Chemicals", leaf: "Gasoline and leaves", ing: "Mixing ingredients", jars: "Jars", raw: "Plain product", station: "Gasoline for the cauldron" };
function shelvesTab(s) {
  const all = [...stock(s), ...byHand(s, st.step)], stash = kindOf(s) === "stash", mine = all.filter((x) => x.rows.some((r) => r.mine)), theirs = all.filter((x) => !mine.includes(x)), groups = {}, rounds = {};
  for (const x of mine) (groups[stash ? x.k : [x.holds, x.t, ...(x.holds === "ing" ? [] : x.rows.map((r) => r.name + r.slots))]] ||= []).push(x);
  for (const x of mine) { const days = x.holds === "jars" && jarsNow(s) ? x.rows[0].full / jarsNow(s) : x.days; if (Number.isFinite(days)) (rounds[every(days)] ||= { days, list: [] }).list.push(x); }
  const racks = {}; // until closets unlock, racks stand in their place and run out sooner
  if (ahead(ITEMS.closet.rank, s)) for (const x of mine.filter((y) => y.t === "closet")) { const { days } = fitted(x, "rack"); (racks[every(days)] ||= { days, list: [] }).list.push(x.n); }
  const soonest = (o) => Object.entries(o).sort((a, b) => a[1].days - b[1].days), sooner = soonest(racks).map(([when, { list }]) => `${when} for ${list.length > 1 ? "shelves" : "shelf"} ${ranges(list)}`);
  const place = (x) => { const i = item(x.k), before = x.holds === "ing" && i.step < st.step && pick(i.ing, st.step - 1); return `<li>${x.n ? shelfNo(x) : `<span class="n">${esc(mark(i))}</span>`}<div>${link(x.k)}<div class="to">${where(i)}. ${uses(x, s)}${before && before !== pick(i.ing) ? ` <strong>It held ${before} at the ${stepName(s, st.step - 2)} step, so empty it first.</strong>` : ""}</div></div></li>`; };
  const head = (title, list) => { const n = list.map((x) => x.n).filter(Boolean), t = ITEMS[list[0].t]; return `<div class="cap"><h3>${title}</h3>${stash ? shelfNo(list[0]) : n.length ? `<span class="no">${n.length > 2 ? `${n[0]}–${n.at(-1)}` : n.join(", ")}</span>` : ""}${t.slots ? `<p class="small soft">${list.length > 1 ? `${list.length} × ` : ""}${t.name}, ${t.slots} slots${list.length > 1 ? " each" : stash ? `. ${where(item(list[0].k))}` : ""}</p>` : ""}</div>`; };
  const striped = all.some((x) => x.rows.some((r) => !r.mine) && x.rows.some((r) => r.mine)), spare = mine.some((x) => x.spare), picture = striped ? ` ${s.hand ? "Keep the striped slots for what you make here." : "Leave the striped slots empty, your workers fill them."}${spare ? " Dashed slots are spare." : ""}` : spare ? " Dashed slots are spare." : "";
  let html = `<div class="card stack"><h2>${stash ? "What to keep in each closet" : "What goes on every shelf"}</h2><p class="small soft">The yellow numbers match the plan. Count slots from left to right, top row first.${picture}${stash ? ` ${s.note}` : " Fill every shelf once before the first day, then follow the refill round."}</p>${stash ? "" : `<h3>Refill round</h3><dl class="round">${soonest(rounds).map(([when, { list }]) => `<div><dt>${capital(when)}</dt><dd>${list.filter((x) => x.n).map(shelfNo).join("")}${list.some((x) => !x.n) ? `<span>Gasoline in ${stationText(list.filter((x) => !x.n).map((x) => x.k))}</span>` : ""}${jarsNow(s) ? list.filter((x) => x.holds === "jars").map((x) => `<span class="small soft">${x.n} only until you have the brick press</span>`).join("") : ""}</dd></div>`).join("")}</dl>${sooner.length ? `<p class="small"><strong>No closets yet?</strong> With racks in their place it's ${join(sooner)}.</p>` : ""}`}</div>`;
  for (const list of Object.values(groups)) html += `<div class="card stack">${head(stash ? item(list[0].k).name : STOCK[list[0].holds] + (list[0].holds === "station" && list.length > 1 ? "s" : ""), list)}${stash ? `<p>${esc(item(list[0].k).note)}</p>` : ""}${fillGuide(list, s)}${stash ? "" : `<ul class="set">${list.map(place).join("")}</ul>`}</div>`;
  if (theirs.length) html += `<div class="card stack"><div><h3>${s.hand || s.handPack ? "Filled as you go" : "Filled by your workers"}</h3><p class="small soft">You don't stock these.</p></div>${theirs.map((x) => `<div class="cap"><h4>${shelfNo(x)} ${link(x.k)}</h4><p class="small soft">${where(item(x.k))}. ${uses(x, s)}</p>${fillGuide([x], s)}</div>`).join("")}</div>`;
  if (stash) return html + `<div class="card stack"><h3>Also in the room</h3><ul class="list">${here(s).filter((i) => i.note && !i.keep).map((i) => `<li>${link(i.k)}: ${esc(i.note)}</li>`).join("")}</ul></div>`;
  const cooks = s.items.some((i) => i.t === "chem") && !s.hand && !s.handPack, some = mine.some((x) => shared(x, s)), filters = cooks || some, cheap = mine.some((x) => x.rows.some((r) => upgrade(r.name)));
  return html + (filters ? `<div class="card stack"><h3>How to set a slot filter</h3><ol class="list small"><li>Open the shelf or station and click the small filter icon on a slot.</li><li>Pick Whitelist and choose the one item that belongs there. An empty whitelist blocks the slot.</li><li>Copy the filter and paste it on the other slots for the same item.</li></ol>${cooks ? "<p class=\"small\">Do this on each chemistry station" + (some ? " too" : "") + ", with one slot each for acid, phosphorus and pseudo. Otherwise a handler can fill all three slots with acid." + (cheap ? " When you switch to the better pseudo, change that filter as well." : "") + "</p>" : ""}<p class="small soft">Filters only stop workers. If you move a piece, check its filters again.</p></div>` : "");
}

/* ---------- setup page ---------- */
function arrowsFor(s) {
  const out = [], add = (from, to, o = {}) => { if (to && item(from)?.step <= st.step && item(to)?.step <= st.step) out.push({ from, to, ...o }); };
  if (st.piece) {
    add(st.piece, pick(item(st.piece).to));
    for (const i of here(s)) if (pick(i.to) === st.piece) add(i.k, st.piece);
    for (const w of crew(s)) for (const r of routes(w)) if (r.from === st.piece || r.to === st.piece) add(r.from, r.to, { route: true });
    if (ITEMS[item(st.piece).t].slots) for (const t of takers(s, st.step, st.piece)) for (const k of t.to) if (!out.some((a) => a.from === st.piece && a.to === k)) add(st.piece, k);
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
  else if (st.tab === "shelves" && !st.flow) for (const x of [...stock(s), ...byHand(s, st.step)]) on.add(x.k);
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
  const on = focusSet(s, arrows), zoom = st.zoom || fitZoom(), held = Object.fromEntries(stock(s).map((x) => [x.k, x]));
  const view = { step: st.step, zoom, on, selected: st.piece, arrows, tags: NUMBERED.includes(st.tab) ? Object.fromEntries(Object.values(held).map((x) => [x.k, x.n])) : {}, done: new Set(placed[s.id] || []), label: shortOf, title: (i) => `${nameOf(i)}. ${where(i)}${faces(i)}${held[i.k] ? `. ${capital(contents(held[i.k]))}` : ""}` }, floors = PROPERTIES[s.property].floors.map((_, f) => f).filter((f) => !f || s.items.some((i) => i.floor === f));
  box.innerHTML = floors.map((f) => (f ? "<h3>Upstairs</h3>" : "") + floorplan(s, { ...view, floor: f, alt: `${f ? "Upstairs" : "Floor plan"} of the ${title(s)} setup. The Build tab lists every piece with its position.` })).join("");
}

function propertyPicker(s) {
  return `<nav class="props" aria-label="Property">${Object.entries(PROPERTIES).map(([k, p]) => {
    const target = byId[`${k}-${kindOf(s)}`] || SETUPS.find((x) => x.property === k); if (!target) return "";
    return `<a class="prop" href="#${target.id}"${k === s.property ? ' aria-current="true"' : ""}>${thumb(k)}<div><b>${esc(p.name)}</b><span>${p.price ? usd(p.price) : "Free"} · ${p.workers ? plural(p.workers, "worker") : "no workers"}</span></div></a>`;
  }).join("")}</nav>`;
}

function intro(s) {
  const p = PROPERTIES[s.property], q = stepOf(s), n = {};
  for (const w of crew(s)) n[w.role] = (n[w.role] || 0) + 1;
  const list = Object.entries(n).map(([r, c]) => plural(c, ROLES[r].name.toLowerCase())), team = join(list);
  if (kindOf(s) === "stash") return `No production, just storage${s.items.some((i) => i.t === "sleep") ? " and a bed" : ""}. ${p.where}`;
  if (s.kind === "line") return `A mixing line for product you grow somewhere else. Run by ${team}. ${p.where}`;
  const what = !list.length ? "You can't hire anyone here, so you run every station by hand." : `Run by ${team}${s.handPack ? `. You ${s.handCook ? "cook and pack" : "pack"} by hand` : ""}.`;
  return `${what.replace(/\.\.$/, ".")} ${p.where}`;
}

function facts(s) {
  const q = stepOf(s); if (kindOf(s) === "stash") return "";
  const cost = q.gear + q.hire, profit = net(q), f = [
    ["Makes", `${q.units}`, s.hand ? "a day if you keep up" : "a day"],
    ["Sells for", usd(q.price), q.recipe.length ? `each, ${q.recipe.length === 1 ? "1 ingredient" : q.recipe.length + " ingredients"}` : "each, unmixed"],
    [s.kind === "line" ? "Added profit" : "Daily profit", usd(profit), `after ${usd(q.supplies)} ${s.kind === "line" ? "weed and supplies" : "supplies"}${q.wages ? ` and ${usd(q.wages)} wages` : ""}`],
    ["Cost to set up", usd(cost), q.hire ? `${usd(q.gear)} gear, ${usd(q.hire)} hiring` : "all gear"],
    ["Pays back in", profit > 0 ? plural(Math.max(1, Math.ceil(cost / profit)), "day") : "—", "not counting the property"],
    ["Slowest part", esc(q.limit), "holds back the rest"],
  ];
  return `<dl class="facts">${f.map(([a, b, c]) => `<div><dt>${a}</dt><dd${/^[A-Z]/.test(b) ? ' class="words"' : ""}>${b}<small>${c}</small></dd></div>`).join("")}</dl>`;
}

function link(k, text) { const i = item(k); return i ? `<button type="button" class="link" data-piece="${k}">${esc(text || nameOf(i))}</button>` : esc(k); }

// The letter or number that tells one station from the next: P4, D2, or the A in Lab Oven A.
const mark = (i) => (/^[A-Z]\d+$/.test(i.short) ? i.short : i.short.split(" ")[1] || "");
// What to set on a station besides its destination.
const KNOBS = { pot: "On each pot, pick the seed and add fertilizer.", bed: "On each bed, add fertilizer.", dry: "On each drying rack, set the target quality to Heavenly.", mixer: "On each mixer, set the Start Threshold to 20." };
const knobs = (keys) => [...new Set(keys.map((k) => item(k).t).map((t) => KNOBS[t === "air" ? "pot" : t]).filter(Boolean))].join(" ");
function workerCard(w, s) {
  const role = ROLES[w.role], open = st.worker === w.id, q = stepOf(s), busy = q.busy[w.id] ?? 0, stations = w.stations.filter((k) => item(k).step <= st.step), rs = routes(w);
  const kinds = {}; for (const k of stations) { const n = ITEMS[item(k).t].name.replace(" Mk2", ""); kinds[n] = (kinds[n] || 0) + 1; }
  const brief = Object.entries(kinds).map(([n, c]) => plural(c, n, n.replace(/y$/, "ie") + "s")).concat(rs.length ? plural(rs.length, "route") : []).join(", ");
  const later = w.step > st.step, noPress = ahead(ITEMS.press.rank, s);
  let body = "";
  if (open) {
    const done = (placed[s.id] || []).includes("w_" + w.id), lk = item("lk_" + w.id);
    body = `<div class="clip"><div><h4>1. Hire and pay</h4><p>${usd(role.fee)} hiring fee, plus ${usd(HIRE_MORE.each)} for each worker you've hired before in any room, up to ${usd(HIRE_MORE.most)} extra. Put ${usd(role.pay)} a day in ${link(lk.k, "their locker")} <span class="soft">(${where(lk).toLowerCase()})</span>.</p></div>`;
    let n = 2;
    if (w.supplies) { const x = stock(s).find((y) => y.k === w.supplies); body += `<div><h4>${n++}. Set the supplies</h4><p>${link(w.supplies)}<br><span class="soft">${esc(capital(contents(x)))}.${x.t === "closet" && ahead(ITEMS.closet.rank, s) ? ` No closets yet? In a rack it's ${esc(contents(fitted(x, "rack")))}.` : ""}</span></p></div>`; }
    if (stations.length) body += `<div><h4>${n++}. Assign ${plural(stations.length, "station")} <span class="soft">· limit ${role.stations}</span></h4><ul class="set${stations.some((k) => mark(item(k))) ? "" : " bare"}">${stations.map((k) => { const i = item(k), to = pick(i.to), extra = i.t === "chem" ? "Recipe: Liquid Meth. " : i.t === "mixer" ? `${pick(i.ing)}. ` : ""; return `<li><span class="n">${esc(mark(i))}</span><div>${link(k)}<div class="to">${extra}${to ? `Destination: ${esc(nameOf(item(to)))}${to === "press" && noPress ? ` (the packaging station until ${ITEMS.press.rank})` : ""}` : ""}${i.t === "press" && noPress ? `. Assign it once you can buy it at ${ITEMS.press.rank}` : ""}</div></div></li>`; }).join("")}</ul>${knobs(stations) ? `<p class="small" style="margin-top:8px">${knobs(stations)}</p>` : ""}</div>`;
    if (rs.length) body += `<div><h4>${n++}. Add ${plural(rs.length, "route")}${rs.length > 1 ? " in this order" : ""} <span class="soft">· limit ${role.routes}</span></h4><ul class="set">${rs.map((r, x) => `<li><span class="n">${x + 1}</span><div>${link(r.from)} <span class="soft">to</span> ${link(r.to)}</div></li>`).join("")}</ul>${rs.length > 1 ? `<p class="small soft">${stations.length ? "They work their stations first, then try the routes from the top." : "Handlers try the top route first."} The numbers on the plan match this list.</p>` : ""}</div>`;
    body += `<label class="check"><input type="checkbox" data-done="w_${w.id}"${done ? " checked" : ""}> ${esc(workerName(w))} is set up</label><button type="button" class="quiet show" data-act="show">Show on plan</button></div>`;
  }
  const ok = (placed[s.id] || []).includes("w_" + w.id);
  return `<li class="${open ? "open" : ""}"><button type="button" class="who" data-worker="${w.id}" aria-expanded="${open}"${later ? " disabled" : ""}><span class="tag ${w.role}">${ok ? "✓" : esc(shortOf(item("lk_" + w.id)))}</span><span><b>${esc(workerName(w))}</b><span class="d">${esc(brief)}</span></span>${w.role === "cleaner" ? "" : `<span class="busy">${busy}% busy<span class="meter"><i style="width:${Math.min(100, busy)}%"></i></span></span>`}</button>${body}</li>`;
}

function workersTab(s) {
  const team = crew(s), later = s.workers.filter((w) => w.step === st.step + 1).length, runs = (...t) => team.some((w) => w.stations.some((k) => item(k).step <= st.step && t.includes(item(k).t)));
  const plant = runs("pot", "air") ? "pot" : runs("bed") ? "bed" : "", grows = [plant, runs("dry") && "drying rack"].filter(Boolean).join(" or "), set = knobs(team.flatMap((w) => w.stations.filter((k) => item(k).step <= st.step)));
  const li = (list) => list.filter(Boolean).map((t) => `<li>${t}</li>`).join("");
  let html = "";
  if (team.length) html += `<ul class="crew">${team.map((w) => workerCard(w, s)).join("")}</ul>`;
  if (later) html += `<p class="small soft">${plural(later, "more worker")} at the next step.</p>`;
  html += spareCard(s);
  if (s.hand || s.handPack) html += `<div class="card stack"><h2>${s.hand ? "Your round" : "Your part"}</h2><ol class="list">${handRound(s).map((t) => `<li>${t}</li>`).join("")}</ol></div>${s.hand ? paceCard(s) : ""}`;
  if (team.length) html += `<div class="card stack"><h3>Before you leave them to it</h3><ul class="list small">${li([
    "Hire workers from Manny at the Warehouse once you reach Hoodlum V. The hiring cost at the top counts this as your first crew.",
    "Use the management clipboard twice: once on the worker to assign stations, then on each station to set its destination.",
    set && `Stations have more settings on the same clipboard. ${set}`,
    "Keep pay in every locker. Workers take it each morning, and one who finds none waits outside until you add it.",
    grows && `A ${grows} with no destination won't be emptied.`,
    "Fill every shelf once. The Shelves tab shows what goes in each slot.",
    runs("mixer") && "Stay for the first batch. Each mixer stops once until you open it and name the new mix.",
  ])}</ul></div>
<div class="card"><details><summary>If something stops</summary><ul class="list small">${li([
    "<strong>One worker stands still:</strong> check the pay in their locker, then the stations on their clipboard.",
    "<strong>A station is full:</strong> the shelf it sends to has no room, or a slot filter blocks it. An empty whitelist blocks everything.",
    runs("mixer") && "<strong>A mixer shows a question mark:</strong> it made a new mix. Open it and name it.",
    team.some((w) => w.role === "handler") && "<strong>A handler skips a route:</strong> handlers work their stations first, then take the top route that has something to carry. One that never runs dry can hold up the rest.",
    "<strong>A station won't take a stack:</strong> two qualities never share a slot. Take out what's in it first.",
    plant && "<strong>A botanist won't plant:</strong> the supplies shelf is out of one item, or it isn't set as their supplies.",
    "<strong>You moved a piece:</strong> set its destination and routes again, and check its filters.",
  ])}</ul></details></div>`;
  return html;
}
// Plants that make more than the mixers can take, and what to do with the rest.
function spareCard(s) {
  const q = stepOf(s), raw = here(s).find((i) => i.holds === "raw"); if (!q.spare || !raw) return "";
  const what = PRODUCTS[s.product].name.toLowerCase(), free = crew(s).filter((w) => w.role === "handler" && routes(w).length < ROLES.handler.routes).at(-1), line = s.product === "weed" && byId["storage-unit-line"], rest = q.spare.could - q.units, growers = crew(s).filter((w) => w.role === "botanist");
  return `<div class="card stack"><h3>Spare ${what}</h3><p>The botanists could make about ${q.spare.could} ${what} a day, and the mixers take ${q.units}. Nothing breaks. The ${link(raw.k, nameOf(raw).toLowerCase())} fills up and the plants wait.</p><ul class="list small">${[
    `Take the rest from that rack and sell it plain for ${usd(mix(s.product, []).price)} each.${free ? ` Once the brick press runs, ${esc(workerName(free))} can do that for you. Add one last route from there to the ${link("pack", "packaging station")} and stock about ${Math.ceil(rest / JAR.size)} more jars a day.` : ""}`,
    line && `Or carry it to the <a href="#${line.id}">storage unit mix line</a>, which takes ${line.steps[0].units} a day.`,
    q.spare.crew && `Building this step now? Botanist${q.spare.crew > 1 ? "s" : ""} ${ranges(growers.slice(0, q.spare.crew).map((w) => workerName(w).match(/\d+/)[0]))} and their stations already keep the mixers busy, so the other${growers.length - q.spare.crew > 1 ? "s" : ""} can wait.`,
    "The Shopping tab only counts supplies for what the mixers take.",
  ].filter(Boolean).map((t) => `<li>${t}</li>`).join("")}</ul></div>`;
}
// Rooms without workers: how long everything takes and how often you come by.
const RUN = { pot: "Pot", air: "Air pot", bed: "Mushroom bed", dry: "Drying rack", chem: "Chemistry station", cauldron: "Cauldron", oven: "Lab oven", mixer: "Mixer" };
const WET = { pot: 11.3, air: 5.7, bed: 10 }; // hours until a full one is dry
const sink = (s) => PROPERTIES[s.property].floors.flat().some((r) => r.includes("W"));
const times = (n) => (n < 1.3 ? "once a day" : n < 2.5 ? "twice a day" : `${Math.round(n)} times a day`);
function paceCard(s) {
  const runs = Object.entries(stepOf(s).runs || {}), nights = runs.filter(([t]) => !WET[t]).map(([t]) => RUN[t].toLowerCase() + (here(s).filter((i) => i.t === t).length > 1 ? "s" : "")), [plant, [grows] = []] = runs.find(([t]) => WET[t]) || [], bed = s.items.some((i) => i.t === "sleep");
  return `<div class="card stack"><h3>How often</h3><table class="fill"><thead><tr><th>Station</th><th class="r">One run</th><th class="r">Start each one</th></tr></thead><tbody>${runs.map(([t, [hours, n]]) => `<tr><td>${RUN[t]}</td><td class="r num">${plural(hours, "hour")}</td><td class="r">${times(n)}</td></tr>`).join("")}</tbody></table><ul class="list small">${[
    "One hour in the game is about one minute of real time.",
    plant && `A full ${RUN[plant].toLowerCase()} stays wet for about ${plural(Math.round(WET[plant]), "hour")}, so ${plant === "bed" ? "spray" : "water"} each one ${["", "once", "twice", "three times", "four times", "five times"][Math.ceil(grows / WET[plant])]} per crop. A full ${plant === "bed" ? "spray bottle is enough for one bed" : "watering can is enough for three pots"}.${sink(s) ? " Refill it at the sink or tap, which is blue on the plan." : ""}`,
    `The clock stops at 4 AM until you go to bed. ${!nights.length ? "Plants stop with it, but you can still harvest, replant and pack." : `${plant ? "Plants stop with it, but the" : "The"} ${join(nights)} keep${nights.length > 1 || nights[0].endsWith("s") ? "" : "s"} going, so use that time to catch up.`}`,
    `Going to bed skips to 7 AM, and everything that's running gets those hours too.${bed ? "" : " There's no bed in this setup, so sleep in another room."}`,
  ].filter(Boolean).map((t) => `<li>${t}</li>`).join("")}</ul></div>`;
}
function handRound(s) {
  const has = (t) => here(s).some((i) => i.t === t), one = (t) => here(s).filter((i) => i.t === t).length === 1, r = [], mixers = s.hand ? here(s).filter((i) => i.t === "mixer").map((i) => i.k) : [];
  if (s.hand && (has("pot") || has("air") || has("bed"))) r.push(`Harvest, replant and water. ${has("bed") ? "Make spawn first." : ""}`.trim());
  if (s.hand && has("dry")) r.push(`Move the harvest to the drying rack${one("dry") ? "" : "s"} and collect the last batch.`);
  if (s.handPack && has("spawn")) r.push(`Load ${link("sp1", "the spawn station")} with syringes and grain bags. Only handlers do that, and there's no room for one here.`);
  if (s.handPack && has("chem")) r.push(`Load ${stationText(s.items.filter((i) => i.t === "chem").map((i) => i.k))} with acid, phosphorus and pseudo from ${link("cs1", "the chemical rack")}. Only handlers do that, and there's no room for one here.`);
  if (s.hand && has("cauldron")) r.push("Load the cauldron with 20 leaves and 1 gasoline, then move the paste to the oven.");
  if (s.handCook) r.push("Keep gasoline in the cauldron. The botanist brings the leaves. Start a batch once there are 20, then move the paste to the oven.");
  if (s.hand && has("chem")) r.push("Start a cook at each chemistry station, then move the liquid to a free oven.");
  if (mixers.length) r.push(`Mix it 20 at a time in ${stationText(mixers)}${mixers.length > 1 ? ", one after the other" : ""}. The ingredient for each mixer is right across the aisle.`);
  const jars = `Fill jars at the ${link("pack", "packaging station")}`, done = `in ${link("fin", "the finished rack")}`;
  if (s.hand && stepOf(s).brick) r.push(`Press it into bricks of 20 at the ${link("press", "brick press")} and put them ${done}.${ahead(ITEMS.press.rank, s) ? ` ${jars} instead until you can buy it at ${ITEMS.press.rank}.` : ""}`);
  else r.push(`${jars} and put them ${done}.`);
  if (!mixers.length) r.push(`Want a better price? ${s.steps.length > st.step ? "The next step adds mixers. Until then, carry" : "Carry"} it unmixed to a property with a mix line before you pack it.`);
  return r;
}

const ZONES = [["Heating and cooling", ["heat", "cool"]], ["Growing", ["pot", "air", "bed", "spawn"]], ["Drying", ["dry"]], ["Cooking", ["chem", "cauldron", "oven"]], ["Mixing", ["mixer"]], ["Packaging", ["pack", "press"]], ["Storage", Object.keys(ITEMS).filter((t) => ITEMS[t].slots)], ["Workers", ["locker", "trash", "sleep"]]];
// Settings that change on pieces and workers you already have when you move up to this step.
function changes(s) {
  const step = st.step, rows = [], to = {}, old = s.items.filter((i) => i.step < step), had = Object.fromEntries(shelves(s, step - 1).map((x) => [x.k, x])), shelf = stock(s).filter((x) => had[x.k]);
  const soon = ahead(ITEMS.press.rank, s) ? `, once you can buy it at ${ITEMS.press.rank}` : "";
  for (const i of old) { const now = pick(i.to), was = pick(i.to, step - 1); if (now && now !== was && !(s.hand && i.t === "chem")) (to[now] ||= []).push(i.k); } // by hand, any free oven will do
  for (const k in to) rows.push(s.hand ? `Take what ${stationText(to[k])} make${to[k].length > 1 ? "" : "s"} to ${link(k)} from now on${k === "press" ? soon : ""}.` : `Set the destination of ${stationText(to[k])} to ${link(k)}${k === "press" ? soon : ""}.`);
  for (const x of shelf) if (x.holds !== "ing") x.rows.forEach((r, n) => {
    const was = had[x.k].rows[n], more = r.to - was?.to; if (!r.mine || !was) return;
    if (r.name !== was.name) rows.push(`${link(x.k)}: take the ${was.name} out of ${slotName(r)} and put ${r.name} in.${s.hand ? "" : ` Change that filter on ${stationText(takers(s, step - 1, x.k).flatMap((t) => t.to))} to ${r.name} too, or they run dry.`}`);
    else if (more > 0 && shared(x, s)) rows.push(`${link(x.k)}: ${r.name} now takes ${slotName(r)}. Take the ${x.holds === "leaf" ? "leaves" : "spawn"} out of ${slotName({ from: was.to + 1, slots: more })}, whitelist ${more > 1 ? "them" : "it"} for ${r.name} and fill ${more > 1 ? "them" : "it"}.`);
  });
  for (const i of old) if (i.holds === "ing") { const now = pick(i.ing), was = pick(i.ing, step - 1); if (now && was && now !== was) rows.push(`${link(i.k)} (${where(i).toLowerCase()}): take the ${was} out and fill it with ${now}. Take the ${was} out of ${stationText(takers(s, step - 1, i.k).flatMap((t) => t.to))} too.`); }
  // A slot only takes more of what's already in it, so product made with the old recipe would block the new mix.
  const line = (n) => s.items.filter((i) => i.t === "mixer" && i.step <= n).sort((a, b) => a.k.localeCompare(b.k)), arrives = (i, n) => (i.t === "mixer" ? line(n).slice(0, line(n).indexOf(i)) : line(n)).map((m) => pick(m.ing, n)).join();
  const stale = old.filter((i) => ["mixer", "pack", "press"].includes(i.t) && arrives(i, step - 1) !== arrives(i, step)).map((i) => i.k);
  if (stale.length) rows.push(`Take leftover product out of ${stationText(stale)}, or the new mix can't go in.`);
  for (const w of s.workers.filter((x) => x.step < step)) {
    const more = w.stations.filter((k) => item(k).step === step), was = routes(w, step - 1), now = routes(w), gone = was.filter((r) => r.until < step), fresh = now.filter((r) => r.step === step), name = crewText([w.id], s);
    if (more.length) rows.push(`Assign ${stationText(more)} to ${name}${more.includes("press") ? soon : ""}.`);
    // New routes go to the end of the list. When that isn't the right order, it's easier to set the whole list again.
    if ([...was.filter((r) => !gone.includes(r)), ...fresh].some((r, n) => r !== now[n])) rows.push(`Clear ${name}'s routes and add all ${now.length} again, in the order the Workers tab shows.`);
    else {
      for (const r of gone) rows.push(`Remove ${name}'s route from ${link(r.from)} to ${link(r.to)}.`);
      if (fresh.length) rows.push(`Add ${plural(fresh.length, "route")} to ${name}. The Workers tab ${fresh.length > 1 ? "has them in order" : "shows which"}.`);
    }
    if (soon && gone.some((r) => r.from === "jars")) rows.push(`Carry jars to ${link("pack")} yourself until you have the brick press. ${capital(name)} has no route left for them.`);
  }
  const lit = old.filter((i) => ["pot", "air"].includes(i.t)).map((i) => i.k), before = rankValue(s.steps[step - 2].rank) < rankValue(LIGHT.rank) && !ahead(LIGHT.rank, s);
  if (lit.length && before) rows.push(`Swap the ${LIGHT.before}s over ${stationText(lit)} for full spectrum ones (${usd(LIGHT.price)} each) if you haven't yet.`);
  const moved = shelf.some((x) => x.n !== had[x.k].n);
  return rows.length ? `<div class="card stack"><div><h3>Change these settings</h3><p class="small soft">Only if you already run the ${stepName(s, step - 2)} step. No piece moves${moved ? ", but some shelves get a new number on the plan" : ""}.</p></div><ul class="list">${rows.map((r) => `<li>${r}</li>`).join("")}</ul></div>` : "";
}
function buildTab(s) {
  const all = here(s), done = placed[s.id] || [], n = all.filter((i) => done.includes(i.k)).length;
  let html = `<div class="card stack"><div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline"><h2>${n} of ${all.length} placed</h2><button type="button" class="link" data-act="reset"${n ? "" : " hidden"}>Clear ticks</button></div><div class="prog"><i style="width:${(n / all.length) * 100}%"></i></div><p class="small soft">Tick pieces as you place them. Ticks are saved in this browser. The dark edge on each piece is its front.${s.steps.length > 1 ? " Nothing moves between steps, you only add." : ""}</p></div>${st.step > 1 ? changes(s) : ""}`;
  for (let step = 1; step <= st.step; step++) for (const [zone, types] of ZONES) {
    const list = all.filter((i) => i.step === step && types.includes(i.t)); if (!list.length) continue;
    html += `<div class="card"><h3>${zone === "Workers" && !s.workers.length ? "Sleeping" : zone}${s.steps.length > 1 ? ` <span class="soft" style="font-weight:500">· ${stepName(s, step - 1)} step</span>` : ""}</h3><ul class="build" style="margin-top:10px">${list.map((i) => `<li class="${done.includes(i.k) ? "ok" : ""}"><label><input type="checkbox" data-done="${i.k}" aria-label="${esc(nameOf(i))} placed"${done.includes(i.k) ? " checked" : ""}></label><button type="button" data-piece="${i.k}">${esc(nameOf(i))}<span>${where(i)}${faces(i)}</span></button></li>`).join("")}</ul></div>`;
  }
  return html;
}

export function gearList(s, items = here(s)) {
  const rows = {}, add = (n, c, shop) => (rows[n] ||= { n, c, shop, q: 0 }).q++;
  for (const i of items.filter((x) => !x.own)) { const t = ITEMS[i.t], shop = soldAt(t); add(i.t === "heat" || i.t === "cool" ? "AC Unit" : t.name, t.price, shop); if (["pot", "air"].includes(i.t)) { add("Suspension Rack", 40, shop); add(LIGHT.name, LIGHT.price, shop); } }
  return Object.values(rows).sort((a, b) => b.q * b.c - a.q * a.c);
}
// Every piece by shop. No shop delivers gear, so it also says how many slots it fills on the way in.
function gearCard(s) {
  const list = gearList(s), shops = Object.keys(SHOPS).filter((shop) => list.some((r) => r.shop === shop)), slots = list.reduce((a, r) => a + Math.ceil(r.q / 10), 0), has = (...t) => here(s).some((i) => t.includes(i.t));
  const phil = [...new Set(here(s).filter((i) => ITEMS[i.t].needs).map((i) => (i.t === "bed" ? "mushroom beds" : i.t === "spawn" ? "spawn stations" : "AC units")))], own = here(s).filter((i) => i.own).map((i) => ITEMS[i.t].name.toLowerCase());
  const tools = s.hand ? [has("pot", "air") && TOOLS.can, has("bed") && TOOLS.spray, has("pot", "air", "bed") && TOOLS.trim].filter(Boolean) : [];
  return `<div class="card stack"><h2>Gear</h2><table class="fill"><thead><tr><th>Item</th><th class="r">Count</th><th class="r">Each</th><th class="r">Total</th></tr></thead>${shops.map((shop) => `<tbody><tr class="shop"><th colspan="4" scope="rowgroup">${shop} <span>${SHOPS[shop].when}</span></th></tr>${list.filter((r) => r.shop === shop).map((r) => `<tr><td>${esc(r.n)}</td><td class="r num">${r.q}</td><td class="r num">${usd(r.c)}</td><td class="r num">${usd(r.q * r.c)}</td></tr>`).join("")}</tbody>`).join("")}<tfoot><tr><td colspan="3">All gear</td><td class="r num">${usd(stepOf(s).gear)}</td></tr></tfoot></table>
<p class="small">No shop delivers gear, so you carry it in. Ten of the same piece fit in one slot, which makes this ${plural(slots, "slot")}.${own.length ? ` The ${join(own)} comes with the room.` : ""}${tools.length ? ` You also need ${join(tools.map((t) => `${t.name.endsWith("s") ? "" : "a "}${t.name} (${usd(t.price)})`))} from a hardware store.${tools.includes(TOOLS.trim) ? ` ${TOOLS.trim.better} (${usd(TOOLS.trim.cost)}, ${TOOLS.trim.rank}) cut faster.` : ""}` : ""}</p>${phil.length ? `<p class="small">The shops only sell ${join(phil)} once <a href="#supplies">Fungal Phil</a> is your supplier.</p>` : ""}${early(s)}</div>`;
}
// Gear that unlocks after the rank of this step, and what to use until then.
function early(s) {
  const has = (...t) => here(s).some((i) => t.includes(i.t)), jars = Math.ceil(stepOf(s).units / JAR.size), out = [], less = {}; // less: how much less a rack takes than the closet
  for (const x of stock(s).filter((y) => y.t === "closet")) fitted(x, "rack").rows.forEach((r, n) => { if (r.mine) less[r.name] = (less[r.name] || 0) + x.rows[n].full - r.full; });
  const forRacks = shopping(s, st.step).filter((o) => less[o.name]).map((o) => `${o.fill - less[o.name]} ${o.name}`);
  if (has("pot", "air") && ahead(LIGHT.rank, s)) out.push([LIGHT, `hang an ${LIGHT.before} (${usd(LIGHT.cheap)}) on the same rack. Plants grow about 10% slower.`]);
  if (has("closet") && ahead(ITEMS.closet.rank, s)) out.push([ITEMS.closet, `put a ${ITEMS.rack.name} (${usd(ITEMS.rack.price)}) in the same spot. It has ${ITEMS.rack.slots} slots instead of ${ITEMS.closet.slots}, so you visit it more often. The Shelves tab says how to fill it${s.hand ? "" : " and what to set again when you swap it"}.${forRacks.length ? ` The Fill all column is for closets. For racks, buy ${join(forRacks)} instead.` : ""}`]);
  if (has("press") && ahead(ITEMS.press.rank, s)) out.push([ITEMS.press, jars ? `${s.hand ? "fill jars at" : "send the last mixer to"} the packaging station. That takes about ${jars} jars a day (${usd(jars * GOODS.Jar.price)}) on top of the supplies above, and ${stock(s).find((x) => x.holds === "jars").rows[0].full} to fill the rack.` : "fill jars."]);
  return out.length ? `<div><h3>Not unlocked yet?</h3><ul class="list small" style="margin-top:6px">${out.map(([t, text]) => `<li><strong>${t.name}</strong> unlocks at ${t.rank}. Until then, ${text}</li>`).join("")}</ul></div>` : "";
}
function suppliesCard(s) {
  const list = shopping(s, st.step), stash = kindOf(s) === "stash", bays = PROPERTIES[s.property].bays, order = Object.keys(SHOPS).filter((shop) => list.some((o) => o.shop === shop)); if (!list.length) return "";
  const from = (shop) => list.filter((o) => o.shop === shop), home = "Your other rooms", grown = from(home), bought = list.filter((o) => o.shop !== home);
  const day = (o) => o.use, fill = (o) => o.fill, cost = (f, items = bought) => items.reduce((a, o) => a + f(o) * o.price, 0), stacks = (f, items = list) => items.reduce((a, o) => a + Math.ceil(f(o) / stackOf(o.name) - 1e-9), 0);
  const at = (o) => { const n = o.where.map((x) => x.n).filter(Boolean), pots = o.where.length - n.length, each = pots > 1 ? "each cauldron" : "the cauldron"; return [n.length && `${n.length > 1 ? "Shelves" : "Shelf"} ${ranges(n)}`, pots && (n.length ? each : capital(each))].filter(Boolean).join(", "); };
  // Every shop sends its own van, so each one rounds up by itself.
  const trips = (n) => plural(Math.ceil(n / 8), "trip"), load = (f) => (bays ? plural(order.filter((x) => x !== home).reduce((a, shop) => a + Math.ceil(stacks(f, from(shop)) / 16), 0), "van") : trips(stacks(f, bought)));
  const col = stash ? "" : 1, loads = stash ? `Filling every closet is ${load(fill)}.` : `A day of supplies is ${load(day)} and filling every shelf is ${load(fill)}.`;
  return `<div class="card stack"><div><h2>Supplies</h2><p class="small soft">${stash ? "What it takes to fill the closets once." : "What the room uses in a day, and what it takes to fill every shelf once. Daily amounts are rounded up, the cost isn't."}</p></div>
<table class="fill"><thead><tr><th>Item</th><th class="r">Each</th>${col && '<th class="r">A day</th>'}<th class="r">Fill all</th></tr></thead>${order.map((shop) => `<tbody><tr class="shop"><th colspan="${stash ? 3 : 4}" scope="rowgroup">${shop} <span>${SHOPS[shop].when}</span></th></tr>${list.filter((o) => o.shop === shop).map((o) => `<tr><td>${esc(o.name)}<small>${at(o)}</small></td><td class="r num">${usd(o.price)}</td>${col && `<td class="r num">${o.day.toLocaleString("en-US")}</td>`}<td class="r num">${o.fill.toLocaleString("en-US")}</td></tr>`).join("")}</tbody>`).join("")}<tfoot><tr><td colspan="2">${grown.length ? "Cost without the weed" : "Cost"}</td>${col && `<td class="r num">${usd(cost(day))}</td>`}<td class="r num">${usd(cost(fill))}</td></tr><tr><td colspan="2">Stacks to carry</td>${col && `<td class="r num">${stacks(day)}</td>`}<td class="r num">${stacks(fill)}</td></tr></tfoot></table>
<p class="small">${bays ? `Each shop sends its own van with up to 16 stacks, one at a time. ${loads} A van costs about $200, which the daily profit leaves out. This place has ${plural(bays, "loading bay")}.` : `There's no loading bay here, so you carry everything in, 8 stacks at a time. ${loads}`}${grown.length ? ` The plain weed comes from your other rooms and is ${trips(stacks(day, grown))} of 8 stacks a day. It's worth ${usd(cost(day, grown))}, and the added profit already takes that off.` : ""} <a href="#supplies">Where to buy and how delivery works</a></p></div>`;
}
const shopTab = (s) => suppliesCard(s) + gearCard(s);

function chainHtml(m, extra) {
  return `<ol class="chain">${m.steps.map((x, i) => `<li><span class="n">${i + 1}</span><b>${esc(x.ingredient)}</b><span class="num">${usd(x.price)}</span><span class="fx">${esc(x.effects.join(", "))}</span>${extra ? extra(i) : ""}</li>`).join("")}</ol>`;
}
// What the same weed mix sells for with each seed. A plant gives 12, so a cheap seed helps a little too.
function seedCard(s) {
  if (s.product !== "weed") return "";
  const { recipe } = stepOf(s), rows = Object.entries(STRAINS).map(([name, x]) => ({ name, ...x, sells: mix("weed", recipe, name).price })).sort((a, b) => b.sells - b.price / 12 - (a.sells - a.price / 12)), mine = rows.find((r) => r.name === HOME_GROWN), top = rows[0];
  return `<div class="card stack"><div><h3>With another seed</h3><p class="small soft">${recipe.length ? "The same ingredients in the same closets. Only the seed changes." : "What each strain sells for unmixed."}${s.kind === "line" ? " You'd grow it in the rooms that bring the weed." : ""}</p></div><table class="fill"><thead><tr><th>Seed</th><th class="r">Seed price</th><th class="r">Sells for</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.name}<small>${r.rank}${r === mine ? ", used in this guide" : ""}</small></td><td class="r num">${usd(r.price)}</td><td class="r num">${usd(r.sells)}</td></tr>`).join("")}</tbody></table>${top.sells > mine.sells ? `<p class="small">${top.name} makes ${usd(top.sells - mine.sells)} more on each one here.${s.kind === "line" ? "" : ` To switch, put that seed on the shelf${s.hand ? "" : " and pick it on every pot"}.`}</p>` : ""}</div>`;
}
function mixTab(s) {
  const q = stepOf(s);
  if (!q.recipe.length) { const n = Math.max(...Object.keys(BEST[s.product])); return `<div class="card stack"><h2>Sold unmixed</h2><p>This ${s.steps.length > 1 ? "step" : "setup"} has no mixing stations, so it sells for ${usd(q.price)} each.${s.steps.length > 1 ? " The next step adds them." : ` Mixed with the best ${n} ingredients it would sell for ${usd(mix(s.product, BEST[s.product][n]).price)}.`}</p><p><a href="#mixes">Open the mix calculator</a></p></div>${seedCard(s)}`; }
  const m = mix(s.product, q.recipe), first = here(s).filter((i) => i.t === "mixer").sort((a, b) => a.k.localeCompare(b.k));
  return `<div class="card stack"><div><h2>${usd(m.price)} each</h2><p class="soft">Starts at ${usd(m.plain)} plain, ${usd(m.cost)} of ingredients in each one.</p></div>${chainHtml(m, (i) => `<span class="fx">${link(first[i].k)}</span>`)}<p class="small soft">Most profit for ${plural(q.recipe.length, "ingredient")}, found by checking every combination. Order matters. Saves with randomized mixing give different effects.</p></div>${seedCard(s)}`;
}

export function pieceCard(s) {
  const i = item(st.piece); if (!i) return "";
  const x = i.step <= st.step && stock(s).find((y) => y.k === i.k), about = x ? `<p>${uses(x, s)}</p>${fillGuide([x], s)}` : `<p>${esc(tip(i) || (ITEMS[i.t].slots ? "Not used yet at this step." : ""))}</p>`;
  const w = s.workers.find((x) => x.stations.includes(i.k)), to = i.step <= st.step && pick(i.to), fed = i.step <= st.step ? crew(s).flatMap((x) => routes(x).filter((r) => r.to === i.k).map((r) => [x, r])) : [];
  return `<div class="card piece"><header><div><h2>${x && NUMBERED.includes(st.tab) ? `<span class="no">${x.n}</span> ` : ""}${esc(nameOf(i))}</h2>${nameOf(i) === ITEMS[i.t].name ? "" : `<p class="soft">${esc(ITEMS[i.t].name)}</p>`}</div><button type="button" class="x" data-act="close" aria-label="Close details">×</button></header><p><strong>${where(i)}</strong>${faces(i)}</p>${i.step > st.step ? `<p>Leave this spot empty for now. It comes at the ${stepName(s, i.step - 1)} step.</p>` : about}${w && w.step <= st.step ? `<p>Run by <button type="button" class="link" data-worker="${w.id}">${esc(workerName(w))}</button></p>` : ""}${to ? `<p>${w ? "Destination:" : "Move what it makes to"} ${s.hand && i.t === "chem" ? "any free lab oven" : link(to)}</p>` : ""}${fed.map(([x, r]) => `<p>Loaded from ${link(r.from)} by <button type="button" class="link" data-worker="${x.id}">${esc(workerName(x))}</button></p>`).join("")}<button type="button" class="quiet show" data-act="show">Show on plan</button></div>`;
}

export const tabs = (s = setup()) => [...TABS, ...(extra.tabs || [])].filter(([k]) => kindOf(s) !== "stash" || !["workers", "mix"].includes(k));
const TABS = [["workers", "Workers", workersTab], ["shelves", "Shelves", shelvesTab], ["build", "Build", buildTab], ["shop", "Shopping", shopTab], ["mix", "Mix", mixTab]];
export function drawSide() {
  const s = setup(), side = $(".side"); if (!side) return;
  $("#detail").innerHTML = st.piece ? pieceCard(s) : "";
  $("#panel").innerHTML = tabs().find((t) => t[0] === st.tab)[2](s);
  $("#panel").setAttribute("aria-labelledby", "tab-" + st.tab);
  for (const b of side.querySelectorAll("[role=tab]")) { const on = b.dataset.tab === st.tab; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; }
  $("[data-act=shelves]").setAttribute("aria-pressed", st.tab === "shelves"); $("[data-act=flow]")?.setAttribute("aria-pressed", st.flow);
}
function openTab(t) { st.tab = t; if (t !== "workers") st.worker = null; if (t === "shelves") st.flow = false; refresh(); }

// The place itself: where it is, what it costs and what's in it when you get it.
function placeCards(p) {
  const rows = [["Where", p.area], ["Price", p.price ? `${usd(p.price)} ${p.pay === "cash" ? "in cash, from" : "from your bank, at"} ${p.from}` : "Free"], ["Workers", p.workers ? `Up to ${p.workers}` : "None, so you do everything yourself"], ["Loading bays", p.bays ? `${p.bays}, so vans can bring supplies` : "None, so you carry everything in"], p.temp && ["Temperature", `Always about ${p.temp}°C, cold enough for mushrooms`], ["Comes with", p.comes ? `${p.comes}. Pick up what's in the way before you build.` : "Nothing, it's empty"]].filter(Boolean);
  return `<div class="places">${p.entry ? `<details class="card"><summary>${p.entry.title}</summary><ol class="list small">${p.entry.list.map((t) => `<li>${t}</li>`).join("")}</ol></details>` : ""}<details class="card"><summary>About this place</summary><dl class="round small">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl></details></div>`;
}

function drawSetup() {
  const s = setup(), p = PROPERTIES[s.property], kinds = ORDER.map((k) => byId[`${s.property}-${k}`]).filter(Boolean);
  document.title = `${title(s)} layout, Schedule I`;
  if (!tabs().some(([k]) => k === st.tab)) st.tab = tabs()[0][0];
  if (kindOf(s) === "stash") st.flow = false; // nothing flows here, and it has no button to turn that off
  const stepper = s.steps.length > 1 ? `<div class="seg" role="group" aria-label="Build step">${s.steps.map((q, i) => `<button type="button" data-step="${i + 1}" aria-pressed="${st.step === i + 1}">${stepName(s, i)}<small>${esc(q.rank)}</small></button>`).join("")}</div>` : `<p class="small soft" style="margin:0;align-self:center">Needs ${esc(s.steps[0].rank)}</p>`;
  const groups = [["grow", "Growing"], ["dry", "Drying"], ["cook", "Cooking"], ["mix", "Mixing"], ["pack", "Packaging"], ["store", "Storage"], ["heat", "Heater"], ["cool", "Cooler"], ["locker", s.workers.length ? "Lockers" : "Bed"]].filter(([g]) => s.items.some((i) => ITEMS[i.t].group === g));
  main.innerHTML = `<div class="page">${propertyPicker(s)}
<div class="head"><div><h1>${esc(title(s))}</h1><p>${esc(intro(s))}</p></div><div class="pick"><nav class="seg" aria-label="Product">${kinds.map((x) => `<a href="#${x.id}"${x.id === s.id ? ' aria-current="true"' : ""}>${KIND[kindOf(x)]}</a>`).join("")}</nav>${stepper}</div></div>
${placeCards(p)}<div id="facts">${facts(s)}</div>
<div class="work"><section class="board" aria-label="Floor plan"><div class="bar"><h2>Floor plan</h2><button type="button" class="quiet" data-act="shelves">Shelves</button>${kindOf(s) === "stash" ? "" : '<button type="button" class="quiet" data-act="flow">Product flow</button>'}<div class="end"><button type="button" class="quiet" data-act="out" aria-label="Zoom out">−</button><button type="button" class="quiet" data-act="in" aria-label="Zoom in">+</button><button type="button" class="quiet" data-act="fit">Fit</button></div></div><div class="sheet" tabindex="0" aria-label="Floor plan, scrollable"></div><div class="legend">${groups.map(([g, n]) => `<span><i style="background:var(--${g})"></i>${n}</span>`).join("")}<span><i style="background:var(--door)"></i>Door</span><span><i style="background:var(--grid5)"></i>Keep clear</span>${sink(s) ? '<span><i style="background:var(--cool)"></i>Sink or tap</span>' : ""}${s.steps.length > 1 && st.step < s.steps.length ? '<span><i style="border-style:dashed"></i>Later step</span>' : ""}</div></section>
<section class="side" aria-label="Setup details"><div id="detail"></div><div class="tabs" role="tablist">${tabs().map(([k, n]) => `<button type="button" role="tab" id="tab-${k}" data-tab="${k}" aria-controls="panel">${k === "workers" && s.hand ? "By hand" : n}</button>`).join("")}</div><div id="panel" class="stack" role="tabpanel"></div></section></div></div>`;
  drawPlan(); drawSide();
  const cur = $(".prop[aria-current]"), strip = $(".props"); if (cur && strip) strip.scrollLeft = cur.offsetLeft - strip.offsetLeft - 16;
}

/* ---------- compare page ---------- */
export const ROAD = [
  ["Your first hires", "Hoodlum V", "Weed needs the least gear, and two workers run the whole room.", [["storage-unit-weed", 1], ["bungalow-weed", 1], ["barn-weed", 1]]],
  ["First cooks", "Peddler III", "Meth needs no growing, so chemists do almost everything. Turn the storage unit into a mix line and keep the barn on weed for it. Remove the barn handler's route from the plain weed rack to the packaging station, then carry that weed over every day.", [["bungalow-meth", 1], ["barn-weed", 1], ["storage-unit-line", 1]]],
  ["Eight mixers", "Hustler III", "The full mix chain is where the money is. Fill the barn first, then the bungalow, and send unpacked weed from the sweatshop to the mix line. Got into the sewers? Grow shrooms in the office there too. It needs no cooler, but you run it by hand.", [["barn-shroom", 3], ["bungalow-meth", 3], ["sweatshop-weed", 1], ["storage-unit-line", 1], ["sewer-office-shroom", 2]]],
  ["Everything unlocked", "Enforcer I", "Cocaine in the two rooms that make the most of it, then a different product in each of the others, since customers don't all like the same one. The sewer office becomes a stash, so you have nothing left to run by hand there.", [["docks-warehouse-coke", 3], ["barn-coke", 3], ["manor-shroom", 3], ["bungalow-meth", 3], ["sweatshop-weed", 1], ["storage-unit-line", 1], ["sewer-office-stash", 1]]],
];
function drawCompare() {
  document.title = "Compare Schedule I setups";
  const rows = SETUPS.filter((s) => !["stash"].includes(kindOf(s))).map((s) => { const q = s.steps.at(-1); return { s, q, name: title(s), workers: s.workers.length, units: q.units, price: q.price, net: net(q), cost: q.gear + q.hire, per: net(q) / Math.max(1, s.workers.length), rank: rankValue(q.rank) }; });
  const k = st.sort; rows.sort((a, b) => (k === "name" ? a.name.localeCompare(b.name) : a[k] - b[k]) * (st.desc ? -1 : 1));
  const cols = [["name", "Setup", ""], ["rank", "Needs", ""], ["workers", "Workers", "r"], ["units", "Units a day", "r"], ["price", "Sells for", "r"], ["net", "Daily profit", "r"], ["per", "Profit per worker", "r"], ["cost", "Cost to set up", "r"]];
  main.innerHTML = `<div class="page"><h1>Compare every setup</h1><p class="soft" style="max-width:70ch;margin:8px 0 20px">All at their full step. Profit assumes you can sell everything you make, and your dealers and customers usually run out first. The rank leaves out the ${ITEMS.closet.name} (${ITEMS.closet.rank}) and the ${ITEMS.press.name} (${ITEMS.press.rank}). Each setup's Shopping tab says what to use until then. The motel room and the sewer office have no workers, so those numbers are what you can make by hand.</p>
<div class="wide"><table><thead><tr>${cols.map(([c, n, r]) => `<th class="${r}"${k === c ? ` aria-sort="${st.desc ? "descending" : "ascending"}"` : ""}><button type="button" data-sort="${c}">${n}</button></th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr><td><a href="#${r.s.id}">${esc(r.name)}</a></td><td>${esc(r.q.rank)}</td><td class="r num">${r.workers || "—"}</td><td class="r num">${r.units}</td><td class="r num">${usd(r.price)}</td><td class="r num">${usd(r.net)}</td><td class="r num">${r.workers ? usd(r.per) : "—"}</td><td class="r num">${usd(r.cost)}</td></tr>`).join("")}</tbody></table></div>
<section class="gap"><h2>What to run when</h2><ul class="road">${ROAD.map(([n, rank, why, list]) => `<li><h3>${n}</h3><p class="small soft">${rank}</p><p style="margin-top:8px">${why}</p><ul>${list.filter(([id]) => byId[id]).map(([id, x]) => { const s = byId[id], z = Math.min(x, s.steps.length); return `<li><a href="#${id}/${z}">${esc(title(s))}<span>${s.steps.length > 1 ? stepName(s, z - 1) : ""}</span></a></li>`; }).join("")}</ul></li>`).join("")}</ul></section></div>`;
}

/* ---------- supplies page ---------- */
function drawSupplies() {
  document.title = "Schedule I supplies and where to buy them";
  const for_ = (name) => join(Object.entries(SUPPLIES).filter(([, x]) => name === "Jar" || x.use[name] || x.use[Object.keys(GOODS).find((n) => GOODS[n].before === name)]).map(([k]) => KIND[k].toLowerCase()));
  const rooms = (name) => SETUPS.filter((s) => kindOf(s) !== "stash" && s.steps.at(-1).recipe.includes(name)).length, first = (a, b) => rankValue(a[1].rank) - rankValue(b[1].rank);
  const grow = [...Object.entries(GOODS), ["Gasoline", { ...INGREDIENTS.Gasoline, shop: "Gas-Mart" }]].sort(first), store = Object.values(ITEMS).filter((t) => t.slots).sort((a, b) => a.slots - b.slots || a.price - b.price);
  const table = (cols, rows) => `<div class="wide"><table><thead><tr>${cols.map((c) => `<th${c.startsWith("#") ? ' class="r"' : ""}>${c.replace("#", "")}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v, n) => `<td${cols[n].startsWith("#") ? ' class="r num"' : ""}>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  main.innerHTML = `<div class="page"><h1>Supplies and where to buy them</h1><p class="soft" style="max-width:70ch;margin:8px 0 20px">Every setup has a Shelves tab that shows which of these goes in which slot. This page covers prices, shops and delivery.</p>
<section class="gap" style="margin-top:0"><h2>Growing, cooking and packing</h2>${table(["Item", "Used for", "#Price", "#Fit in one slot", "Where", "Unlocks at"], grow.map(([n, g]) => [`<strong>${n}</strong>`, capital(for_(n)), usd(g.price), stackOf(n), g.shop, g.unlock || g.rank]))}</section>
<section class="gap"><div><h2>Mixing ingredients</h2><p class="soft">Both Gas-Marts sell all 16, and 20 fit in one slot.</p></div>${table(["Item", "Adds", "#Price", "Unlocks at", "#Full setups that use it"], Object.entries(INGREDIENTS).sort(first).map(([n, g]) => [`<strong>${n}</strong>`, g.effect, usd(g.price), g.rank, rooms(n) || "—"]))}</section>
<section class="gap"><div><h2>Shops and suppliers</h2><p class="soft">Suppliers sell seeds, mushroom supplies and pseudo. You order from them by phone.</p></div><ul class="shops">${Object.entries(SHOPS).filter(([, x]) => x.about).map(([n, x]) => `<li class="card"><h3>${n}</h3><p class="small soft">${x.when}</p><p>${x.about}</p></li>`).join("")}</ul></section>
<section class="gap"><h2>Getting it to your rooms</h2><div class="card"><ul class="list"><li><strong>Paying:</strong> Gas-Mart, the hardware stores and every van take money from your bank. Oscar's Store, meetups, Manny and wages take cash. ATMs take $10,000 a week. For more, launder it through a business from Ray's Realty.</li><li><strong>Dead drop:</strong> order from a supplier by phone at the normal price and pick it up in town. It goes on a tab that you pay in cash at the supplier's stash. What you owe is limited: Albert trusts you with about $230 at first and $500 once your relationship is full, Shirley with $520 and $1,000, Phil and Salvador with $1,040 and $2,000. It takes 30 minutes of game time for each item, 6 hours at most. A drop has room for 5 stacks of 10. Anything above that is lost, and you still pay for it.</li><li><strong>Meetup:</strong> at 4 of 5 relationship points a supplier will meet you in person, and you pay in cash.</li><li><strong>Delivery van:</strong> order in the Deliveries app. Every shop sends its own van, one at a time. Both Gas-Marts and both hardware stores count as their own shop, so two vans of ingredients can be on the way at once. A van holds 16 stacks, costs $200 and takes 30 minutes to 6 hours, depending on how much you order. Suppliers join the app once your relationship with them is full.</li><li><strong>Gear:</strong> no shop delivers pots, lights, stations, racks, closets or lockers. Carry them in yourself. Ten of the same piece fit in one slot.</li><li><strong>Loading bays:</strong> each one takes one van at a time, and the van stays until it's empty. Take the goods out yourself, or give a handler with a free route one from the bay to a shelf. Put that route last and set slot filters on the shelf first.</li><li><strong>No bay:</strong> the motel room, the sweatshop and the sewer office don't have one, so carry supplies there yourself.</li></ul></div></section>
<section class="gap"><div><h2>Shelves and closets</h2><p class="soft">Tiles are the front edge by the depth. A small, medium or large closet fits the same spot as the rack of that size.</p></div>${table(["Piece", "#Slots", "Tiles", "#Price", "#Price per slot", "Unlocks at"], store.map((t) => [`<strong>${t.name}</strong>`, t.slots, `${t.w} × ${t.d}`, usd(t.price), `$${(t.price / t.slots).toFixed(2)}`, t.rank]))}</section></div>`;
}

/* ---------- mix page ---------- */
const bestOf = () => (st.base === "weed" && SEEDS[st.seed]) || BEST[st.base];
function drawMixes() {
  document.title = "Schedule I mix calculator";
  const weed = st.base === "weed", best = bestOf(), m = mix(st.base, st.recipe, weed ? st.seed : undefined), sizes = Object.keys(best);
  main.innerHTML = `<div class="page"><h1>Mix calculator</h1><p class="soft" style="max-width:70ch;margin:8px 0 20px">Add ingredients in the order they go through your mixing stations. Saves with randomized mixing give different effects.</p>
<div class="pick"><div class="seg" role="group" aria-label="Product">${Object.keys(BEST).map((b) => `<button type="button" data-base="${b}" aria-pressed="${st.base === b}">${KIND[b]}</button>`).join("")}</div><div class="seg sizes" role="group" aria-label="Load the most profitable mix with this many ingredients">${sizes.map((n) => `<button type="button" data-best="${n}" aria-pressed="${st.recipe.join() === best[n].join()}">Best ${n}<small>${usd(mix(st.base, best[n], weed ? st.seed : undefined).price)}</small></button>`).join("")}</div>${weed ? `<div class="seg seeds" role="group" aria-label="Seed">${Object.entries(STRAINS).sort((a, b) => a[1].price - b[1].price).map(([n, x]) => `<button type="button" data-seed="${n}" aria-pressed="${st.seed === n}">${n}<small>${usd(x.price)}, ${x.effect}</small></button>`).join("")}</div>` : ""}</div>
<div class="mixer"><div class="ings">${Object.entries(INGREDIENTS).map(([n, g]) => `<button type="button" data-add="${esc(n)}"${st.recipe.length >= 12 ? " disabled" : ""}>${esc(n)}<span>${usd(g.price)}, ${esc(g.effect)}</span></button>`).join("")}</div>
<div class="card stack"><div><p class="big num">${usd(m.price)}</p><p class="soft">${usd(m.price - m.cost)} after ${usd(m.cost)} of ingredients. ${KIND[st.base]} is ${usd(m.plain)} plain.</p></div>${st.recipe.length ? chainHtml(m, (i) => `<span class="fx"><button type="button" class="link" data-drop="${i}">Remove</button></span>`) : `<p>Pick an ingredient to start.</p>`}${st.recipe.length ? '<button type="button" class="quiet" data-act="empty">Start over</button>' : ""}</div></div></div>`;
}

/* ---------- routing and events ---------- */
export const PAGES = { compare: drawCompare, supplies: drawSupplies, mixes: drawMixes };
function read() {
  let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch { /* a stray % in the address */ }
  const before = st.page + st.id, has = (list, k) => !!list && Object.hasOwn(list, k);
  st.piece = st.worker = null; st.zoom = 0;
  if (has(PAGES, h) || has(extra.pages, h)) st.page = h;
  else {
    st.page = "setup";
    // Links from the old site look like barn-coke-3.
    const m = h.match(/^(.*?)(?:[-/](\d))?$/), id = m && has(byId, m[1]) ? m[1] : "barn-coke", same = id === st.id && before.startsWith("setup");
    st.id = id; const n = byId[id].steps.length; st.step = m?.[2] ? Math.min(n, Math.max(1, +m[2])) : same ? Math.min(st.step, n) : n;
  }
  draw();
}
function draw() {
  for (const a of document.querySelectorAll("[data-nav]")) a.dataset.nav === st.page ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  ({ setup: drawSetup, ...PAGES, ...extra.pages })[st.page]();
}
function refresh() { drawPlan(); drawSide(); }
function redraw(keep) { draw(); ($(keep) || main).focus({ preventScroll: true }); }
function choosePiece(k) {
  st.piece = st.piece === k ? null : k;
  refresh(); if (st.piece && innerWidth > 1080) reveal();
  if (st.piece && innerWidth <= 1080) $("#detail").scrollIntoView({ block: "nearest" });
}
// Closes the open piece or worker. If that removes the button you were on, focus goes back to where you opened it from.
let opener = 0; // which of the piece's buttons that was
function closeCard() {
  const had = document.activeElement, back = st.piece ? `#panel [data-piece="${st.piece}"]` : `.who[data-worker="${st.worker}"]`, n = st.piece ? opener : 0;
  if (st.piece) st.piece = null; else st.worker = null;
  refresh(); if (!had.isConnected) (document.querySelectorAll(back)[n] || $(back) || $("#tab-" + st.tab))?.focus({ preventScroll: true });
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
    if (b.className === "skip") { e.preventDefault(); return main.focus(); } // the address already names the open setup
    const d = b.dataset;
    if (d.piece) { // a shelf can have several buttons, so keep the focus on the one that was pressed
      const same = () => [...document.querySelectorAll(`#panel [data-piece="${d.piece}"]`)], n = same().indexOf(b), fromList = b.tagName === "BUTTON";
      opener = Math.max(0, n); choosePiece(d.piece); if (fromList) (same()[n] || same()[0] || $("#detail .x"))?.focus({ preventScroll: true });
    }
    else if (d.worker) { const inCard = b.closest("#detail"); st.piece = null; st.worker = st.worker === d.worker && !inCard ? null : d.worker; st.tab = "workers"; refresh(); $(`.who[data-worker="${d.worker}"]`)?.focus({ preventScroll: !inCard }); }
    else if (d.tab) openTab(d.tab);
    else if (d.step) { const s = +d.step; history.replaceState(null, "", `#${st.id}${s === setup().steps.length ? "" : "/" + s}`); st.step = s; if (st.worker && !crew().some((w) => w.id === st.worker)) st.worker = null; redraw(`[data-step="${s}"]`); }
    else if (d.sort) { st.desc = st.sort === d.sort ? !st.desc : d.sort !== "name" && d.sort !== "rank" && d.sort !== "cost"; st.sort = d.sort; redraw(`[data-sort="${d.sort}"]`); }
    else if (d.base) { st.base = d.base; redraw(`[data-base="${d.base}"]`); }
    else if (d.seed) { st.seed = d.seed; redraw(`[data-seed="${d.seed}"]`); }
    else if (d.best) { st.recipe = [...bestOf()[d.best]]; redraw(`[data-best="${d.best}"]`); }
    else if (d.add) { st.recipe.push(d.add); redraw(st.recipe.length < 12 ? `[data-add="${d.add}"]` : "#main"); say(`${d.add} added. ${usd(mix(st.base, st.recipe, st.base === "weed" ? st.seed : undefined).price)} each.`); }
    else if (d.drop) { st.recipe.splice(+d.drop, 1); redraw(st.recipe.length ? `[data-drop="${Math.min(+d.drop, st.recipe.length - 1)}"]` : "[data-add]"); }
    else if (d.act === "close") closeCard();
    else if (d.act === "flow") { st.flow = !st.flow; st.piece = st.worker = null; refresh(); }
    else if (d.act === "shelves") { st.piece = null; openTab(st.tab === "shelves" && tabs()[0][0] !== "shelves" ? tabs()[0][0] : "shelves"); }
    else if (d.act === "in" || d.act === "out") { st.zoom = Math.max(6, Math.min(60, (st.zoom || fitZoom()) * (d.act === "in" ? 1.25 : 0.8))); drawPlan(); }
    else if (d.act === "fit") { st.zoom = fitZoom(true); drawPlan(); }
    else if (d.act === "show") { $(".board").scrollIntoView(); reveal(); }
    else if (d.act === "defaults") { look.save({ color: "red", mode: "auto" }); openSettings(); $("#dialog [data-act=defaults]").focus(); }
    else if (d.act === "wipe") { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Press again to clear every setup"; } else { placed = {}; store.set("scl-placed-2", placed); b.textContent = "Ticks cleared"; if (st.page === "setup") refresh(); } }
    else if (d.act === "empty") { st.recipe = []; redraw("[data-add]"); }
    else if (d.act === "reset") { placed = store.get("scl-placed-2", placed); delete placed[st.id]; store.set("scl-placed-2", placed); refresh(); $("#tab-build").focus({ preventScroll: true }); }
  });
  document.addEventListener("change", (e) => {
    const k = e.target.dataset?.done; if (e.target.closest("#dialog")) return changeSetting(e.target); if (!k) return;
    placed = store.get("scl-placed-2", placed); // another tab may have changed it
    const set = new Set(placed[st.id] || []); e.target.checked ? set.add(k) : set.delete(k);
    placed[st.id] = [...set]; store.set("scl-placed-2", placed); refresh(); $(`[data-done="${k}"]`)?.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#dialog").open && st.page === "setup" && (st.piece || st.worker)) closeCard();
    if (e.target.role === "tab" && ["ArrowRight", "ArrowLeft"].includes(e.key)) { const all = tabs(), n = all.findIndex((t) => t[0] === st.tab), t = all[(n + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length][0]; openTab(t); $("#tab-" + t).focus(); }
  });
  let wait;
  addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { if (st.page === "setup" && !st.zoom) drawPlan(); }, 120); });
  addEventListener("hashchange", () => {
    const links = () => [...document.querySelectorAll("#main a")], from = document.activeElement, n = links().indexOf(from), was = st.page;
    read(); scrollTo({ top: Math.min(scrollY, 0) });
    if (from && !from.isConnected) { const again = st.page === was && links()[n]; (again && again.getAttribute("href") === from.getAttribute("href") ? again : main).focus({ preventScroll: true }); } // the link you followed was redrawn
  });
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
