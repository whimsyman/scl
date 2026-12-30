// Turns hand-drawn rows into piece positions.
// A row reads "x,y facing: a b 1 c". Pieces sit side by side from that corner, numbers are empty tiles,
// "fin=rack" swaps the piece type and "up" in front puts the row upstairs. Backs line up, whatever the depth.
import { ITEMS } from "../lib/game.js";
import { plan } from "./plans.mjs";

const SIDES = { down: 0, up: 1, right: 2, left: 3 };
export function place(id, rows) {
  const p = plan(id), by = Object.fromEntries(p.items.map((i) => [i.k, i])), bay = {}, out = [], seen = new Set();
  for (const m of p.modules) if (m.type === "bay") for (const k of [...m.plants, ...m.dryers, ...m.air]) bay[k] = m.id;
  for (const row of rows) {
    const m = row.trim().match(/^(upstairs )?(\d+),(\d+) (down|up|right|left): (.*)$/); if (!m) throw Error(`${id}: can't read "${row}"`);
    const side = SIDES[m[4]], across = side < 2, x0 = +m[2], y0 = +m[3], tokens = m[5].trim().split(/\s+/);
    const list = tokens.map((t) => { if (/^\d+$/.test(t)) return { gap: +t }; const [k, as] = t.split("="); if (!by[k]) throw Error(`${id}: no piece called ${k}`); if (seen.has(k)) throw Error(`${id}: ${k} placed twice`); seen.add(k); const type = as || by[k].t; return { k, t: type, w: ITEMS[type].w, d: ITEMS[type].d }; });
    const deep = Math.max(...list.map((i) => i.d || 0)); let at = across ? x0 : y0;
    for (const i of list) {
      if (i.gap) { at += i.gap; continue; }
      const off = side === 1 || side === 3 ? deep - i.d : 0;
      out.push({ k: i.k, t: i.t, x: across ? at : x0 + off, y: across ? y0 + off : at, w: across ? i.w : i.d, h: across ? i.d : i.w, side, bay: bay[i.k], ...(m[1] ? { floor: 1 } : {}) });
      at += i.w;
    }
  }
  const missing = p.items.filter((i) => !seen.has(i.k)).map((i) => i.k);
  if (missing.length) throw Error(`${id}: not placed yet: ${missing.join(" ")}`);
  return out;
}
