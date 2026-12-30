// One finished room: the plan, the drawn positions and the best way to share routes between the handlers.
import { plan } from "./plans.mjs";
import { LAYOUTS } from "./layouts.mjs";
import { ROUTES } from "./routes.mjs";
import { place } from "./rows.mjs";
import { distances, simulate } from "./sim.mjs";

const LIMIT = 5; // routes per handler
// Every way to cut the route list into one run of neighbours per handler.
const splits = (from, to, n) => (n === 1 ? (to - from <= LIMIT ? [[range(from, to)]] : []) : range(1, Math.min(LIMIT, to - from) + 1).flatMap((a) => splits(from + a, to, n - 1).map((r) => [range(from, from + a), ...r])));
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
export const active = (w, s) => (w.routes || []).filter((r) => r.step <= s && !(r.until < s));

export function room(id, rows = LAYOUTS[id]) {
  const spots = Object.fromEntries(place(id, rows).map((i) => [i.k, i]));
  const build = (p) => p.items.map((i) => { const a = spots[i.k]; return { ...i, t: a.t, x: a.x, y: a.y, w: a.w, h: a.h, side: a.side, floor: a.floor || 0, bay: a.bay }; });
  let far;
  const make = (split) => {
    const p = plan(id, split), items = build(p);
    far ||= p.steps.map((_, s) => distances(p.property, items.filter((i) => i.step <= s + 1)));
    const days = p.steps.map((_, s) => simulate(p, items, s, far[s]));
    const busiest = Math.max(0, ...p.workers.filter((w) => w.role === "handler").map((w) => days.at(-1).usage[w.id] || 0));
    return { p, items, days, score: days.at(-1).units * 1000 + days.reduce((a, d) => a + d.units, 0) - busiest };
  };
  if (ROUTES[id]) return make(ROUTES[id]);
  const fits = (r) => r.p.workers.every((w) => w.role !== "handler" || r.p.steps.every((_, s) => active(w, s + 1).length <= LIMIT));
  let best = make();
  const H = best.p.config.H || 0; if (H < 2) return best;
  const crew = (r) => r.p.workers.filter((w) => w.mine).map((w) => w.mine), total = crew(best).flat().length;
  let how = crew(best);
  for (const split of splits(0, total, H)) { const r = make(split); if (r.score > best.score && fits(r)) { best = r; how = split; } }
  // Then swap single routes between handlers while that makes at least one more unit a day.
  for (let again = true; again; ) {
    again = false;
    for (let a = 0; a < H; a++) for (let b = a + 1; b < H; b++) for (const x of how[a]) for (const y of how[b]) {
      if (!how[a].includes(x) || !how[b].includes(y)) continue;
      const next = how.map((l, h) => (h === a ? l.map((i) => (i === x ? y : i)) : h === b ? l.map((i) => (i === y ? x : i)) : l).sort((p, q) => p - q));
      const r = make(next); if (r.days.at(-1).units > best.days.at(-1).units && fits(r)) { best = r; how = next; again = true; }
    }
  }
  return best;
}
