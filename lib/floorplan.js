// Draws floor plans as SVG strings. One unit is one tile.
import { PROPERTIES } from "./properties.js";
import { ITEMS } from "./game.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const r2 = (n) => Math.round(n * 100) / 100;

// Joins neighbouring tiles of one kind into wide rectangles to keep the SVG small.
function runs(rows, test) {
  let d = "";
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (test(row[x])) { const s = x; while (x + 1 < row.length && test(row[x + 1])) x++; d += `M${s} ${y}h${x - s + 1}v1h${s - x - 1}z`; } });
  return d;
}

export function thumb(property, scale = 1.45) {
  const rows = PROPERTIES[property].floors[0], W = Math.max(...rows.map((r) => r.length)), H = rows.length;
  return `<svg width="${r2(W * scale)}" height="${r2(H * scale)}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="f" d="${runs(rows, (c) => c !== " " && c !== "#")}"/><path class="w" d="${runs(rows, (c) => c === "#")}"/></svg>`;
}

export function center(i) { return [i.x + i.w / 2, i.y + i.h / 2]; }

// Every label is the same size. Names that are too long for their piece use a shorter form.
const SIZE = 0.82, PAD = 0.2;
const SHORT = {
  Packaging: ["Pack"], Finished: ["Done"], Supplies: ["Sup."], Chemicals: ["Chem"], Growing: ["Grow"], "Leaf + gas": ["Leaf"], "Jars, gear": ["Gear"],
  Paracetamol: ["Paracet.", "Para."], "Mega Bean": ["Mega B.", "Mega"], "Horse Semen": ["Horse S.", "Horse"], "Motor Oil": ["Motor O.", "Motor"], "Energy Drink": ["Energy", "Enrg."], "Flu Medicine": ["Flu Med.", "Flu"], "Mouth Wash": ["Mouth W.", "Mouth"], Gasoline: ["Gas"], Battery: ["Batt."], Banana: ["Ban."], Viagor: ["Viag."], Iodine: ["Iod."],
};
// Letter widths of the label font, rounded up.
const wide = (t) => [...t].reduce((n, c) => n + (/[ijlI., ]/.test(c) ? 0.22 : /[frt1]/.test(c) ? 0.31 : /[mwMW]/.test(c) ? 0.67 : 0.47), 0) * SIZE;
export function labelFor(i, text) {
  const fits = (t, room) => wide(t) <= room - PAD, split = (t) => t.split(/ (?=\S+$)/), all = [text, ...(SHORT[text] || [])];
  for (const t of all) {
    if (fits(t, i.w)) return { lines: [t] };
    if (i.h >= 2 && t.includes(" ") && split(t).every((l) => fits(l, i.w))) return { lines: split(t) };
    if (i.w === 1 && fits(t, i.h)) return { lines: [t], turned: true };
  }
  if (i.h > i.w) for (const t of all) if (fits(t, i.h)) return { lines: [t], turned: true };
  const t = all.at(-1); return { lines: [t], turned: i.w === 1, size: (SIZE * ((i.w === 1 ? i.h : i.w) - PAD)) / wide(t) };
}
// Text sits in the middle of the space the front bar leaves free. Capitals are centred on the line; on one-tile pieces
// letters that hang below it (p, g, y) count too.
const CAPS = 0.35; // half the height of a capital letter: the distance from the middle of the text down to its baseline
const BAR = { edge: 0.01, thick: 0.11, clear: 0.03 };
function label(i, text) {
  if (!text) return "";
  const { lines, turned, size = SIZE } = labelFor(i, text), [mx, my] = center(i), clear = NO_FRONT.includes(i.t) ? 0 : BAR.clear;
  const cx = r2(mx + (i.side === 2 ? -clear : i.side === 3 ? clear : 0)), cy = r2(my + (i.side === 0 ? -clear : i.side === 1 ? clear : 0));
  const base = size * (CAPS - ((turned ? i.w : i.h) === 1 && /[gjpqy]/.test(text) ? 0.075 : 0));
  const spans = lines.map((l, j) => `<tspan x="${cx}" y="${r2(cy + base + (j - (lines.length - 1) / 2) * size)}">${esc(l)}</tspan>`).join("");
  return `<text font-size="${r2(size)}"${turned ? ` transform="rotate(-90 ${cx} ${cy})"` : ""}>${spans}</text>`;
}

// Heaters, coolers, cans and beds work from any side.
const NO_FRONT = ["heat", "cool", "trash", "sleep"];
// A short dark bar along the edge you work from.
function front(i) {
  const { edge: e, thick: t } = BAR, len = (n) => Math.min(n - 0.5, 1.4), mid = (a, n) => a + (n - len(n)) / 2;
  const [x, y, w, h] = i.side < 2 ? [mid(i.x, i.w), i.side ? i.y + e : i.y + i.h - e - t, len(i.w), t] : [i.side === 2 ? i.x + i.w - e - t : i.x + e, mid(i.y, i.h), t, len(i.h)];
  return `<rect class="front" x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx=".05"/>`;
}

// The point where a line from the middle of a piece towards x, y leaves it. A part below 1 stops earlier.
function edge(i, x, y, part) {
  const [cx, cy] = center(i), dx = x - cx, dy = y - cy, t = part * Math.min(dx ? i.w / 2 / Math.abs(dx) : 9, dy ? i.h / 2 / Math.abs(dy) : 9);
  return [cx + dx * t, cy + dy * t];
}

// A shelf's number hangs off its front edge, where the floor stays free for the workers anyway. It sits in the middle
// and slides along the edge when another number or piece is already there.
export const TAG = { high: 1.05, wide: (n) => (n > 9 ? 1.35 : 1.05), over: 0.125 };
export function tagSpots(items, tags) {
  const out = {};
  for (const i of items) {
    const n = tags[i.k]; if (!n) continue;
    const w = TAG.wide(n), [cx, cy] = center(i), off = (i.side < 2 ? TAG.high : w) / 2 - TAG.over, slide = Math.max(0, (i.side < 2 ? i.w : i.h) / 2 - 0.6);
    const at = (d) => [[cx + d, i.y + i.h + off], [cx + d, i.y - off], [i.x + i.w + off, cy + d], [i.x - off, cy + d]][i.side];
    const apart = ([x, y]) => !Object.values(out).some((o) => Math.abs(o.x - x) < (o.w + w) / 2 && Math.abs(o.y - y) < TAG.high);
    const clear = ([x, y]) => !items.some((o) => o !== i && Math.abs(o.x + o.w / 2 - x) < (o.w + w) / 2 - TAG.over && Math.abs(o.y + o.h / 2 - y) < (o.h + TAG.high) / 2 - TAG.over);
    const spots = [0, slide / 2, -slide / 2, slide, -slide].map(at), [x, y] = spots.find((p) => apart(p) && clear(p)) || spots.find(apart) || spots[0];
    out[i.k] = { n, x, y, w };
  }
  return out;
}

// view: { floor, step, zoom, label(item), title(item), on:Set, selected, done:Set, arrows:[{from,to,n,route,thin}], tags:{key: number} }
export function floorplan(setup, view) {
  const rows = PROPERTIES[setup.property].floors[view.floor], W = Math.max(...rows.map((r) => r.length)), H = rows.length, m = 1.3;
  const by = Object.fromEntries(setup.items.map((i) => [i.k, i]));
  let grid1 = "", grid5 = "", axis = "";
  for (let x = 1; x < W; x++) (x % 5 === 1 ? (grid5 += `M${x} 0V${H}`) : (grid1 += `M${x} 0V${H}`));
  for (let y = 1; y < H; y++) (y % 5 === 1 ? (grid5 += `M0 ${y}H${W}`) : (grid1 += `M0 ${y}H${W}`));
  for (let x = 1; x < W - 1; x++) if (x === 1 || x % 5 === 0) axis += `<text x="${x + 0.5}" y="-.4">${x}</text>`;
  for (let y = 1; y < H - 1; y++) if (y === 1 || y % 5 === 0) axis += `<text x="-.75" y="${y + 0.8}">${y}</text>`;
  let stairs = "";
  rows.forEach((row, y) => { for (const m of row.matchAll(/S+/g)) if (rows[y - 1]?.[m.index] !== "S") { let h = 1; while (rows[y + h]?.[m.index] === "S") h++; if (m[0].length > 2 && h > 2) stairs += `<text class="st" x="${m.index + m[0].length / 2}" y="${y + h / 2 + 0.29}">Stairs</text>`; } });
  const inside = runs(rows, (c) => c !== " " && c !== "#");
  const pieces = setup.items.filter((i) => (i.floor || 0) === view.floor).sort((a, b) => b.step - a.step).map((i) => {
    const later = i.step > view.step, on = view.on?.has(i.k), done = view.done?.has(i.k) && !later;
    const cls = ["pc", later && "later", on && "on", view.selected === i.k && "sel", done && "done"].filter(Boolean).join(" ");
    return `<g class="${cls}" data-piece="${i.k}"><title>${esc(view.title(i))}</title><rect class="b" x="${r2(i.x + 0.06)}" y="${r2(i.y + 0.06)}" width="${r2(i.w - 0.12)}" height="${r2(i.h - 0.12)}" rx=".18" style="fill:var(--${ITEMS[i.t].group})"/>${NO_FRONT.includes(i.t) ? "" : front(i)}${label(i, view.label(i))}${done ? `<circle class="tick" cx="${i.x + i.w - 0.45}" cy="${i.y + 0.45}" r=".38"/><path class="tickm" d="M${i.x + i.w - 0.64} ${i.y + 0.46}l.14.15.26-.3"/>` : ""}</g>`;
  }).join("");
  let arrows = "", badges = ""; const stops = {};
  for (const a of view.arrows || []) {
    const A = by[a.from], B = by[a.to]; if (!A || !B || (A.floor || 0) !== view.floor || (B.floor || 0) !== view.floor) continue;
    const [x1, y1] = center(A), [x2, y2] = center(B), dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, bend = Math.min(2.2, len * 0.14);
    const mx = (x1 + x2) / 2 - (dy / len) * bend, my = (y1 + y2) / 2 + (dx / len) * bend, near = (a, b) => [edge(A, mx, my, a), edge(B, mx, my, b)];
    // Edge to edge keeps the names readable. Neighbours have no room for that, so there the arrow crosses the line between them.
    let [[sx, sy], [ex, ey]] = near(1, 1); if (Math.hypot(ex - sx, ey - sy) < 1.4) [[sx, sy], [ex, ey]] = near(0.55, 0.55);
    arrows += `<path class="arrow${a.route ? " r" : ""}${a.thin ? " thin" : ""}" marker-end="url(#head${view.floor})" d="M${r2(sx)} ${r2(sy)}Q${r2(mx)} ${r2(my)} ${r2(ex)} ${r2(ey)}"/>`;
    if (a.n) (stops[a.from] ||= []).push(a.n);
  }
  // One badge per rack with the numbers of every route that starts there. It sits beside thin racks and on the corner of the rest.
  for (const [k, n] of Object.entries(stops)) {
    const A = by[k], run = n.every((x, i) => !i || x === n[i - 1] + 1), text = n.length > 1 ? (run ? `${n[0]}–${n.at(-1)}` : n.join(", ")) : String(n[0]), w = Math.max(1.4, text.length * 0.46 + 0.6);
    const x = A.h === 1 ? A.x - w / 2 + 0.15 : A.w === 1 ? A.x + 0.5 : A.x + 0.1, y = A.h === 1 ? A.y + 0.5 : A.w === 1 ? A.y - 0.5 : A.y + 0.1;
    badges += `<g class="badge"><rect x="${r2(x - w / 2)}" y="${r2(y - 0.7)}" width="${r2(w)}" height="1.4" rx=".7"/><text x="${r2(x)}" y="${r2(y + 0.33)}">${text}</text></g>`;
  }
  for (const [k, { n, x, y, w }] of Object.entries(tagSpots(setup.items.filter((i) => i.step <= view.step && (i.floor || 0) === view.floor), view.tags || {})))
    badges += `<g class="badge${view.on?.size && !view.on.has(k) ? " off" : ""}"><rect x="${r2(x - w / 2)}" y="${r2(y - TAG.high / 2)}" width="${w}" height="${TAG.high}" rx="${TAG.high / 2}"/><text x="${r2(x)}" y="${r2(y + 0.32)}">${n}</text></g>`;
  return `<svg viewBox="${-m - 0.2} ${-m} ${W + m + 0.4} ${H + m + 0.2}" width="${r2((W + m + 0.4) * view.zoom)}" height="${r2((H + m + 0.2) * view.zoom)}" class="${view.on?.size ? "dim" : ""}" role="img" aria-label="${esc(view.alt)}">
<defs><marker id="head${view.floor}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path class="head-m" d="M0 0 10 5 0 10z"/></marker><clipPath id="in${view.floor}"><path d="${inside}"/></clipPath></defs>
<path class="floor" d="${inside}"/><g clip-path="url(#in${view.floor})"><path class="g1" d="${grid1}"/><path class="g5" d="${grid5}"/></g>
<path class="keep" d="${runs(rows, (c) => c === "D")}"/><path class="stair" d="${runs(rows, (c) => c === "S")}"/><path class="sink" d="${runs(rows, (c) => c === "W")}"/><path class="door" d="${runs(rows, (c) => c === "E" || c === "e")}"/><path class="wall" d="${runs(rows, (c) => c === "#")}"/>
${stairs}<g class="ax">${axis}</g>${pieces}${arrows}${badges}</svg>`;
}
