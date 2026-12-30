// The signed-in version of the site: every setup plus its console commands.
// vault.json is encrypted. Without the password there is nothing here to read.
import { start, $, esc, st, say, setup, crew, stepName, gearList, slotName, drawSide } from "../app.js";
import { shelves, byHand, sold } from "../lib/shelves.js";
import { ROLES } from "../lib/game.js";

const main = $("#main"), KEY = "scl-admin-key";
const from64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), to64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
let box, D, ids, stacks;

/* ---------- sign in ---------- */
async function derive(password) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: from64(box.salt), iterations: box.rounds }, base, 256);
}
async function open(bits) {
  const key = await crypto.subtle.importKey("raw", bits, "AES-GCM", false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: from64(box.iv) }, key, from64(box.data))));
}
const saved = () => { try { return sessionStorage.getItem(KEY) || localStorage.getItem(KEY); } catch { return null; } };
const forget = () => { try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch { /* nothing was kept */ } };

function form(problem = "") {
  document.title = "Admin sign-in";
  main.innerHTML = `<div class="page"><form class="card login"><div><h1>Admin sign-in</h1><p class="soft">This version has the console commands for every setup.</p></div>
<input class="sr" type="text" name="username" autocomplete="username" value="admin" tabindex="-1" aria-hidden="true" readonly>
<label class="field">Password<input type="password" name="password" autocomplete="current-password" required autofocus></label>
<label class="check"><input type="checkbox" name="stay"> Stay signed in on this device</label>
<p class="bad" role="alert">${esc(problem)}</p><button class="solid">Sign in</button><p class="small"><a href="../">Go to the public site</a></p></form></div>`;
  const f = $("form", main), warn = $(".bad", f), button = $(".solid", f);
  f.password.focus();
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); warn.textContent = ""; button.disabled = true; button.textContent = "Signing in…";
    let bits; try { bits = await derive(f.password.value); D = await open(bits); }
    catch { warn.textContent = "That password is wrong. Try again."; button.disabled = false; button.textContent = "Sign in"; return f.password.select(); }
    try { (f.stay.checked ? localStorage : sessionStorage).setItem(KEY, to64(bits)); } catch { /* private window: signed in until the page closes */ }
    enter();
  });
}
function enter() {
  ids = Object.fromEntries(D.lists.items.map(([id, name]) => [name, id])); stacks = Object.fromEntries(D.lists.items.map(([id, , n]) => [id, n]));
  for (const s of ["nav", "#settings", "#out"]) $(s).hidden = false;
  $("#out").addEventListener("click", () => { forget(); location.reload(); });
  st.tab = "cmds"; document.addEventListener("click", clicks); document.addEventListener("input", typed); document.addEventListener("change", typed);
  start({ tabs: [["cmds", "Commands", commandsTab]], pages: { console: drawConsole } });
}

/* ---------- commands for one setup ---------- */
const run = { at: 0, days: 0, only: false, key: "" }; // 0 days means full shelves
const line = (kind, values) => D.lines[kind].replace(/\{(\w+)\}/g, (_, k) => values[k]);
const lots = (name, n, what = name) => { // one line never holds more than 8 full stacks, which is all your inventory fits
  const item = ids[name === "Plain weed" ? "OG Kush" : name], most = (stacks[item] || 10) * 8, full = Math.floor(n / most), rest = n % most;
  return item ? [full && [line("item", { item, n: most }), full > 1 ? `${what}, run it ${full} times` : what], rest && [line("item", { item, n: rest }), what]].filter(Boolean) : [];
};
// What to put on each shelf, one line per item. With only set, what the step before already put there is left out.
function supplyLines(s, only) {
  const rows = (step) => [...shelves(s, step), ...byHand(s, step)].flatMap((x) => x.rows.filter((r) => r.mine && (x.holds === "stash" ? sold(r.name) : r.day)).map((r) => ({ x, r, key: `${x.k} ${r.name}`, n: x.holds === "stash" || !run.days ? r.full : Math.min(r.full, Math.ceil(r.day * run.days)) })));
  const had = only ? Object.fromEntries(rows(st.step - 1).map((y) => [y.key, y.n])) : {}, list = rows(st.step).map((y) => ({ ...y, n: y.n - (had[y.key] || 0) })).filter((y) => y.n > 0), fuel = list.filter((y) => !y.x.n);
  const out = list.filter((y) => y.x.n).flatMap(({ x, r, n }) => lots(r.name, n, `Shelf ${x.n}, ${slotName(r)}: ${r.name}`));
  return fuel.length ? [...out, ...lots("Gasoline", fuel.reduce((a, y) => a + y.n, 0), `${fuel.length > 1 ? `Split between ${fuel.length} cauldrons` : "In the cauldron"}: Gasoline`)] : out;
}
export function sections(s) {
  const only = run.only && st.step > 1, items = s.items.filter((i) => (only ? i.step === st.step : i.step <= st.step)), team = crew(s).filter((w) => !only || w.step === st.step), site = D.sites[s.property], wages = team.reduce((a, w) => a + ROLES[w.role].pay, 0), out = [];
  if (!only) out.push(["Property", "", [[line("own", { site }), "Yours for free"]]]);
  if (team.length) out.push(["Workers", "Run each line once. There's no hiring fee.", team.map((w) => { const same = team.filter((x) => x.role === w.role); return [line("hire", { role: w.role, site }), `${w.role[0].toUpperCase() + w.role.slice(1)}${same.length > 1 ? ` ${same.indexOf(w) + 1} of ${same.length}` : ""}`]; })]);
  const gear = gearList(s, items).flatMap((r) => lots(r.n, r.q)); if (gear.length) out.push(["Gear", "Place each lot before you copy the next, so your inventory doesn't fill up.", gear]);
  const needs = supplyLines(s, only); if (needs.length || only) out.push(["Supplies", needs.length ? "Shelf numbers match the plan. Put each lot away before you run the next line." : "Nothing to add. The shelves already hold this much from the step before.", needs]);
  if (wages) out.push(["Pay", "Split it between the lockers.", [[line("cash", { n: wages * 7 }), "A week of wages"]]]);
  return out;
}
function commandsTab(s) {
  const key = `${s.id}/${st.step}`; if (run.key !== key) { run.key = key; run.at = 0; }
  const all = sections(s), flat = all.flatMap((x) => x[2]), now = flat[run.at]; let n = -1;
  return `<div class="card stack next"><div><p class="small soft">${now ? `Command ${run.at + 1} of ${flat.length}: ${esc(now[1])}` : "That was the last one"}</p>${now ? `<code>${esc(now[0])}</code>` : ""}</div><div class="row">${now ? `<button type="button" class="solid" data-next>Copy and go to next</button>` : ""}${run.at ? '<button type="button" class="quiet" data-restart>Start over</button>' : ""}</div></div>
${st.step > 1 ? `<label class="check"><input type="checkbox" data-only${run.only ? " checked" : ""}> Only what the ${stepName(s, st.step - 1)} step adds</label>` : ""}
${all.map(([title, note, list]) => `<div class="card"><div class="days"><h2>${title}</h2>${title === "Supplies" && s.kind !== "stash" ? `<label class="small">Amount <select data-days>${[[0, "Full shelves"], [1, "Up to 1 day"], [2, "Up to 2 days"], [3, "Up to 3 days"]].map(([d, n]) => `<option value="${d}"${d === run.days ? " selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}</div>${note ? `<p class="small soft">${note}</p>` : ""}<ul class="cmds"${list.length ? "" : " hidden"}>${list.map(([c, what]) => { n++; return `<li class="${n < run.at ? "ok" : ""}"><div><code>${esc(c)}</code><span>${esc(what)}</span></div><button type="button" class="quiet" data-line="${n}" aria-label="Copy ${esc(c)}">Copy</button></li>`; }).join("")}</ul></div>`).join("")}
<p class="small soft">Turn the console on for each save: press Escape, then switch on Console at the top of the Game page. Use a copy of your save if you want to keep your real one clean. More commands are on the <a href="#console">Console page</a>.</p>`;
}

/* ---------- every command ---------- */
const cards = () => D.groups.flatMap((g) => g.commands);
const start0 = (f) => (f[0] === "pick" ? (D.lists[f[2]].length > 30 ? f[3] : D.lists[f[2]].find((x) => x[1] === f[3])[0]) : f[2]);
function field(f, c, i) {
  const [kind, label] = f, a = `data-f="${i}"`, list = kind === "pick" && D.lists[f[2]];
  const input = list ? (list.length > 30 ? `<input type="text" ${a} list="l-${f[2]}" value="${esc(f[3])}" autocomplete="off">` : `<select ${a}>${list.map(([id, n]) => `<option value="${id}"${n === f[3] ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>`)
    : kind === "num" ? `<input type="number" ${a} value="${f[2]}" min="${f[3]}" max="${f[4]}" step="${f[5]}">` : `<input type="${kind === "time" ? "time" : "text"}" ${a} value="${esc(f[2])}">`;
  return `<label>${esc(label)}${input}</label>`;
}
// Turns what's typed into the command, or says what to fix.
export function build(c, values) {
  const out = [c.word];
  for (const [i, f] of c.fields.entries()) {
    const v = String(values[i] ?? "").trim();
    if (f[0] === "pick") { const low = v.toLowerCase(), hit = D.lists[f[2]].find((x) => x[0] === low || x[1].toLowerCase() === low); if (!hit) return { problem: `Pick ${/^[aeiou]/i.test(f[1]) ? "an" : "a"} ${f[1].toLowerCase()} from the list` }; out.push(hit[0]); }
    else if (f[0] === "num") { if (v === "" || !(+v >= f[3] && +v <= f[4])) return { problem: `${f[1]} goes from ${f[3].toLocaleString("en-US")} to ${f[4].toLocaleString("en-US")}` }; out.push(+v); }
    else if (!v) return { problem: `Fill in ${f[1].toLowerCase()}` };
    else out.push(f[0] === "time" ? v.replace(":", "").slice(0, 4) : v);
  }
  return { text: out.join(" ") };
}
let search = "";
function drawConsole() {
  document.title = "Console commands, Schedule I admin";
  const big = [...new Set(cards().flatMap((c) => c.fields.filter((f) => f[0] === "pick" && D.lists[f[2]].length > 30).map((f) => f[2])))];
  main.innerHTML = `<div class="page"><h1>Console commands</h1><p class="soft" style="max-width:70ch;margin:8px 0 16px">All ${cards().length} of them. Change the boxes, then copy the line. To turn the console on, press Escape in your save and switch on Console at the top of the Game page.</p>
<label class="field" style="max-width:480px">Search<input type="search" id="find" value="${esc(search)}" placeholder="money, police, weather"></label><p class="small soft" id="found" role="status"></p>
${D.groups.map((g) => `<section class="gap" data-group><h2>${esc(g.title)}</h2><div class="crs">${g.commands.map((c) => { const b = build(c, c.fields.map(start0)); return `<div class="cr" data-word="${c.word}" data-text="${esc(`${c.word} ${c.job} ${c.does} ${g.title}`.toLowerCase())}"><div><h3>${esc(c.job)}</h3>${c.does ? `<p class="small soft">${esc(c.does)}</p>` : ""}</div>${c.fields.length ? `<div class="ins">${c.fields.map((f, i) => field(f, c, i)).join("")}</div>` : ""}<div class="run"><code>${esc(b.text)}</code><button type="button" class="quiet" data-copy aria-label="Copy the ${c.word} command">Copy</button></div></div>`; }).join("")}</div></section>`).join("")}
${big.map((k) => `<datalist id="l-${k}">${D.lists[k].map(([id, n]) => `<option value="${esc(n)}">${id}</option>`).join("")}</datalist>`).join("")}</div>`;
  filter();
}
function filter() {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
  for (const g of document.querySelectorAll("[data-group]")) { let any = false; for (const c of g.querySelectorAll(".cr")) { const on = words.every((w) => c.dataset.text.includes(w)); c.hidden = !on; any ||= on; n += on; } g.hidden = !any; }
  $("#found").textContent = words.length ? (n ? `${n} ${n === 1 ? "command" : "commands"}` : "No command matches that") : "";
}

/* ---------- events ---------- */
async function copy(text, button) { // says whether it worked
  const name = "next" in button.dataset ? "Copy and go to next" : "Copy"; let ok = true; // its text may still say Copied
  try { await navigator.clipboard.writeText(text); button.textContent = "Copied"; say(`Copied ${text}`); }
  catch { ok = false; const code = button.closest("li, .cr, .next")?.querySelector("code"); if (code) getSelection().selectAllChildren(code); button.textContent = "Press Ctrl+C"; }
  setTimeout(() => { if (button.isConnected) button.textContent = name; }, 1500); return ok;
}
async function clicks(e) {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if ("copy" in d) copy($("code", b.parentNode).textContent, b);
  else if ("line" in d || "next" in d) {
    const n = "line" in d ? +d.line : run.at, c = sections(setup()).flatMap((x) => x[2])[n]; if (!(await copy(c[0], b))) return; // redrawing would undo the selection
    run.at = n + 1;
    const y = $("#panel").scrollTop; drawSide(); $("#panel").scrollTop = y;
    const again = $("line" in d ? `[data-line="${n}"]` : "[data-next], [data-restart]"); if (again) { again.focus({ preventScroll: true }); if ("line" in d) { again.textContent = "Copied"; setTimeout(() => { again.textContent = "Copy"; }, 1500); } }
  } else if ("restart" in d) { run.at = 0; drawSide(); $("[data-next]")?.focus({ preventScroll: true }); }
}
function typed(e) {
  const t = e.target, card = t.closest?.(".cr");
  if (t.id === "find") { search = t.value; filter(); }
  else if (card) { const c = cards().find((x) => x.word === card.dataset.word), b = build(c, [...card.querySelectorAll("[data-f]")].map((x) => x.value)); $("code", card).textContent = b.text || b.problem; $("[data-copy]", card).disabled = !b.text; }
  else if (e.type === "change" && "only" in t.dataset) { run.only = t.checked; run.at = 0; drawSide(); $("[data-only]")?.focus({ preventScroll: true }); }
  else if (e.type === "change" && "days" in t.dataset) { // only the supplies change, so everything before them stays done
    const all = sections(setup()), before = all.slice(0, all.findIndex((x) => x[0] === "Supplies")).flatMap((x) => x[2]).length;
    run.days = +t.value; run.at = Math.min(run.at, before); drawSide(); $("[data-days]")?.focus({ preventScroll: true });
  }
}

if (!globalThis.crypto?.subtle) main.innerHTML = '<p class="page">Signing in needs a secure connection. Open this page with https.</p>';
else try {
  const r = await fetch("vault.json", { cache: "no-cache" }); if (!r.ok) throw Error(r.status); box = await r.json();
  const key = saved(); if (key) try { D = await open(from64(key)); } catch { forget(); }
} catch { main.innerHTML = '<p class="page">The sign-in file didn\'t load. Check your connection and reload the page.</p>'; }
if (box) D ? enter() : form();
