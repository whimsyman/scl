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

export function thumb(property, scale = 1.75) {
  const rows = PROPERTIES[property].floors[0], W = Math.max(...rows.map((r) => r.length)), H = rows.length;
  return `<svg width="${r2(W * scale)}" height="${r2(H * scale)}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="f" d="${runs(rows, (c) => c !== " " && c !== "#")}"/><path class="w" d="${runs(rows, (c) => c === "#")}"/></svg>`;
}

export function center(i) { return [i.x + i.w / 2, i.y + i.h / 2]; }

function label(i, text) {
  const tall = i.h > i.w, long = tall ? i.h : i.w, short = tall ? i.w : i.h, [cx, cy] = center(i);
  const lines = short >= 2 && text.length * 0.4 > long && text.includes(" ") ? text.split(/ (?=\S+$)/) : [text], n = Math.max(...lines.map((l) => l.length));
  const size = Math.min(lines.length > 1 ? 0.88 : short >= 2 ? 1.15 : 0.82, (long - 0.3) / (n * 0.43));
  if (size < 0.3) return "";
  const spans = lines.map((l, j) => `<tspan x="${cx}" y="${r2(cy + (j - (lines.length - 1) / 2) * size * 0.95)}">${esc(l)}</tspan>`).join("");
  return `<text font-size="${r2(size)}"${tall ? ` transform="rotate(-90 ${cx} ${cy})"` : ""}>${spans}</text>`;
}

function front(i) {
  const t = 0.18;
  return i.side === 0 ? [i.x, i.y + i.h - t, i.w, t] : i.side === 1 ? [i.x, i.y, i.w, t] : i.side === 2 ? [i.x + i.w - t, i.y, t, i.h] : [i.x, i.y, t, i.h];
}

// view: { floor, step, zoom, labels(item), on:Set, selected, done:Set, arrows:[{from,to,n,route}] }
export function floorplan(setup, view) {
  const rows = PROPERTIES[setup.property].floors[view.floor], W = Math.max(...rows.map((r) => r.length)), H = rows.length, m = 1.3;
  const by = Object.fromEntries(setup.items.map((i) => [i.k, i]));
  let grid1 = "", grid5 = "", axis = "";
  for (let x = 1; x < W; x++) (x % 5 === 1 ? (grid5 += `M${x} 0V${H}`) : (grid1 += `M${x} 0V${H}`));
  for (let y = 1; y < H; y++) (y % 5 === 1 ? (grid5 += `M0 ${y}H${W}`) : (grid1 += `M0 ${y}H${W}`));
  for (let x = 1; x < W - 1; x++) if (x === 1 || x % 5 === 0) axis += `<text x="${x + 0.5}" y="-.7">${x}</text>`;
  for (let y = 1; y < H - 1; y++) if (y === 1 || y % 5 === 0) axis += `<text x="-.75" y="${y + 0.5}">${y}</text>`;
  const inside = runs(rows, (c) => c !== " " && c !== "#");
  const pieces = setup.items.filter((i) => (i.floor || 0) === view.floor).sort((a, b) => b.step - a.step).map((i) => {
    const later = i.step > view.step, on = view.on?.has(i.k), done = view.done?.has(i.k) && !later, f = front(i);
    const cls = ["pc", later && "later", on && "on", view.selected === i.k && "sel", done && "done"].filter(Boolean).join(" ");
    return `<g class="${cls}" data-piece="${i.k}"><title>${esc(view.title(i))}</title><rect class="b" x="${i.x + 0.05}" y="${i.y + 0.05}" width="${i.w - 0.1}" height="${i.h - 0.1}" rx=".14" style="fill:var(--${ITEMS[i.t].group})"/>${["heat", "cool", "trash", "sleep"].includes(i.t) ? "" : `<rect class="front" x="${r2(f[0])}" y="${r2(f[1])}" width="${f[2]}" height="${f[3]}"/>`}${label(i, view.label(i))}${done ? `<circle class="tick" cx="${i.x + i.w - 0.45}" cy="${i.y + 0.45}" r=".38"/><path class="tickm" d="M${i.x + i.w - 0.64} ${i.y + 0.46}l.14.15.26-.3"/>` : ""}</g>`;
  }).join("");
  let arrows = "", badges = "";
  for (const a of view.arrows || []) {
    const A = by[a.from], B = by[a.to]; if (!A || !B || (A.floor || 0) !== view.floor || (B.floor || 0) !== view.floor) continue;
    const [x1, y1] = center(A), [x2, y2] = center(B), dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, bend = Math.min(2.2, len * 0.14);
    const mx = (x1 + x2) / 2 - (dy / len) * bend, my = (y1 + y2) / 2 + (dx / len) * bend, back = Math.min(0.9, len / 3), ex = x2 - ((x2 - mx) / Math.hypot(x2 - mx, y2 - my)) * back, ey = y2 - ((y2 - my) / Math.hypot(x2 - mx, y2 - my)) * back;
    arrows += `<path class="arrow${a.route ? " r" : ""}${a.thin ? " thin" : ""}" marker-end="url(#head)" d="M${r2(x1)} ${r2(y1)}Q${r2(mx)} ${r2(my)} ${r2(ex)} ${r2(ey)}"/>`;
    if (a.n) badges += `<g class="badge"><circle cx="${r2(A.x + 0.1)}" cy="${r2(A.y + 0.1)}" r=".72"/><text x="${r2(A.x + 0.1)}" y="${r2(A.y + 0.14)}">${a.n}</text></g>`;
  }
  return `<svg viewBox="${-m - 0.2} ${-m} ${W + m + 0.4} ${H + m + 0.2}" width="${r2((W + m + 0.4) * view.zoom)}" height="${r2((H + m + 0.2) * view.zoom)}" class="${view.on?.size ? "dim" : ""}" role="img" aria-label="${esc(view.alt)}">
<defs><marker id="head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path class="head-m" d="M0 0 10 5 0 10z"/></marker><clipPath id="in"><path d="${inside}"/></clipPath></defs>
<path class="floor" d="${inside}"/><g clip-path="url(#in)"><path class="g1" d="${grid1}"/><path class="g5" d="${grid5}"/></g>
<path class="keep" d="${runs(rows, (c) => c === "D")}"/><path class="stair" d="${runs(rows, (c) => c === "S")}"/><path class="sink" d="${runs(rows, (c) => c === "W")}"/><path class="door" d="${runs(rows, (c) => c === "E" || c === "e")}"/><path class="wall" d="${runs(rows, (c) => c === "#")}"/>
<g class="ax">${axis}</g>${pieces}${arrows}${badges}</svg>`;
}
