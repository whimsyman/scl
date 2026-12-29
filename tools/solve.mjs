// Places each plan's modules with simulated annealing, then keeps the best seed.
// Usage: node tools/solve.mjs [id-filter] [seconds per seed] [seeds]
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { cpus } from "node:os";
import fs from "node:fs";
import { plan, IDS } from "./plans.mjs";
import { ITEMS } from "../lib/game.js";
import { PROPERTIES } from "../lib/properties.js";
import { grid, checkFloor, checkStaff, KEEP } from "./check.mjs";
import { simulate } from "./sim.mjs";

function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Module shapes in local tiles. Items: [key, x, y, w, h, side]. Aisles: [x, y, w, h].
function shapes(mod, types) {
  const T = (k) => ITEMS[types[k]], out = [];
  const one = (k, x, y, side = 0) => [k, x, y, T(k).w, T(k).d, side];
  if (mod.type === "single" || mod.type === "locker") { const { w, d } = T(mod.k); if (["heat", "cool"].includes(types[mod.k])) out.push({ w, h: d, items: [one(mod.k, 0, 0)], aisles: [] }); else out.push({ w, h: d + 2, items: [one(mod.k, 0, 0)], aisles: [[0, d, w, 2]] }); }
  if (mod.type === "pair") {
    const A = T(mod.a), O = T(mod.o);
    for (const gap of [2, 3]) out.push({ w: 4, h: A.d + gap + 2, items: [one(mod.a, 0, 0), one(mod.o, 0, A.d + gap, 1)], aisles: [[0, A.d, 4, gap]] });
    out.push({ w: 8, h: A.d + 2, items: [one(mod.a, 0, 0), one(mod.o, 4, A.d - 2)], aisles: [[0, A.d, 8, 2]] });
  }
  if (mod.type === "mix") {
    const n = mod.m.length, sd = T(mod.r[0]).d;
    for (const gap of [2, 3]) out.push({ w: 4 * n, h: sd + gap + 2, items: [...mod.r.map((k, i) => one(k, 4 * i, 0)), ...mod.m.map((k, i) => one(k, 4 * i, sd + gap, 1))], aisles: [[0, sd, 4 * n, gap]] });
  }
  if (mod.type === "bay") {
    const P = mod.plants, D = mod.dryers, A = mod.air;
    const col = (list, x, side) => { let y = 0; const r = list.map((k) => { const t = types[k], h = t === "dry" ? 3 : 2, i = [k, x, y, 2, h, t === "dry" || P.includes(k) || t === "trash" ? side : 0]; y += h; return i; }); return [r, y]; };
    const mid = (l, a) => { const h = Math.ceil(l.length / 2); return [...l.slice(0, h), ...a, ...l.slice(h)]; };
    const splits = [[mid(P, A), D]];
    if (P.length === 5) splits.push([mid(P.slice(0, 4), A), D.length ? [D[0], P[4], ...D.slice(1)] : [P[4]]]);
    if (P.length === 4 && D.length <= 3) splits.push([mid(P.slice(0, 3), A), D.length ? [D[0], P[3], ...D.slice(1)] : [P[3]]]);
    if (D.length >= 2 && P.length >= 3) { const h = Math.ceil(P.length / 2); splits.push([[...P.slice(0, h), ...A, D[0]], [...P.slice(h), ...D.slice(1)]]); }
    for (const [l, r] of splits) for (const gap of [2, 3, 4]) {
      const [li, lh] = col(l, 0, 2), [ri, rh] = col(r, 2 + gap, 3), sup = { 2: "srack", 3: "mrack", 4: "rack" }[gap];
      // The supplies rack closes one end of the aisle. A two-tile plant right beside it can't be reached, so slide that column down.
      const shut = (list) => { const t = types[list[0][0]]; return ["pot", "bed", "trash"].includes(t); };
      const slide = (len, other, list) => [...new Set([0, 1, Math.max(0, other - len)])].filter((d) => d || !shut(list));
      const down = (list, d) => list.map((i) => [i[0], i[1], i[2] + d, ...i.slice(3)]);
      for (const dl of slide(lh, rh, li)) for (const dr of slide(rh, lh, ri)) {
        const h = Math.max(lh + dl, rh + dr); if (h > Math.max(lh, rh) + 1) continue;
        out.push({ w: 4 + gap, h, items: [...down(li, dl), ...down(ri, dr), [mod.sup, 2, 0, gap, 1, 0]], aisles: [[2, 1, gap, h - 1]], retype: { [mod.sup]: sup } });
      }
    }
  }
  // All eight orientations, without duplicates.
  const all = [], seen = new Set();
  for (const s of out) for (let o = 0; o < 8; o++) {
    const rot = o % 4, flip = o > 3;
    const box = (x, y, w, h) => { let W = s.w, H = s.h; if (flip) x = W - x - w; for (let r = 0; r < rot; r++) { [x, y, w, h] = [H - y - h, x, h, w]; [W, H] = [H, W]; } return [x, y, w, h]; };
    const turn = (d) => { if (flip && d > 1) d = 5 - d; for (let r = 0; r < rot; r++) d = [3, 2, 0, 1][d]; return d; };
    const v = { w: rot % 2 ? s.h : s.w, h: rot % 2 ? s.w : s.h, items: s.items.map(([k, x, y, w, h, d]) => [k, ...box(x, y, w, h), turn(d)]), aisles: s.aisles.map((a) => box(...a)), retype: s.retype };
    const key = JSON.stringify([v.items, v.aisles]); if (!seen.has(key)) { seen.add(key); all.push(v); }
  }
  return all;
}

export function solve(id, seconds, seed) {
  const P = plan(id), { property } = P, g = grid(property), { W, H } = g, R = rnd(seed), types = Object.fromEntries(P.items.map((i) => [i.k, i.t]));
  const free = Uint8Array.from(g.build), upstairs = PROPERTIES[property].floors.length > 1;
  for (const [x, y, w, h] of KEEP[property]) for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) free[b * W + a] = 0;
  const lockers = P.modules.find((m) => m.type === "lockers")?.k || [];
  const loose = P.config.loose, split = (m) => (!loose ? [m] : m.type === "bay" ? [...m.plants, ...m.dryers, ...m.air, m.sup].map((k) => ({ type: "single", k, bay: m.sup })) : m.type === "pair" ? [m.a, m.o].map((k) => ({ type: "single", k })) : m.type === "mix" ? [...m.m, ...m.r].map((k) => ({ type: "single", k })) : [m]);
  const mods = P.modules.filter((m) => m.type !== "lockers").flatMap(split).concat(upstairs ? [] : lockers.map((k) => ({ type: "locker", k })));
  const V = mods.map((m) => shapes(m, types)), N = mods.length, index = {};
  mods.forEach((m, i) => V[i][0].items.forEach((it) => (index[it[0]] = i)));
  const flows = P.flows.filter(([a, b]) => a in index && b in index);
  const S = new Int16Array(W * H), A = new Int16Array(W * H), seen = new Uint8Array(W * H), queue = new Int32Array(W * H), { walk } = g;
  const starts = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ("Ee".includes(g.at(x, y))) for (const [a, b] of [[1, 0], [-2, 0], [0, 1], [0, -2]]) starts.push([x + a, y + b]);
  const clampX = (i, s) => { s.x = Math.max(0, Math.min(W - V[i][s.v].w, s.x)); s.y = Math.max(0, Math.min(H - V[i][s.v].h, s.y)); return s; };
  const fit = mods.map((_, i) => V[i].map((v, k) => (v.w <= W && v.h <= H ? k : -1)).filter((k) => k >= 0));
  const pickV = (i) => fit[i][Math.floor(R() * fit[i].length)];
  const state = mods.map((_, i) => { const v = pickV(i); return clampX(i, { v, x: Math.floor(R() * W), y: Math.floor(R() * H) }); });
  const fronts = {}, mine = mods.map((_, i) => flows.filter(([a, b]) => index[a] === i || index[b] === i));
  let hard = 0, edge = 0, soft = 0;
  const pen = (t) => (S[t] ? (free[t] ? 0 : S[t]) + S[t] - 1 + 0.6 * A[t] : 0) + (walk[t] ? 0 : 0.6 * A[t]);
  // Trips that start or end at module i. Pass the other half of a swap as skip so a shared trip counts once.
  const flowOf = (i, skip = -1) => { let e = 0; for (const [a, b, n] of mine[i]) { if (skip >= 0 && (index[a] === skip || index[b] === skip)) continue; const p = fronts[a], q = fronts[b]; e += n * (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])); } return e; };
  const flowAll = () => { let e = 0; for (const [a, b, n] of flows) { const p = fronts[a], q = fronts[b]; e += n * (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])); } return e; };
  // Adds or removes one module and keeps the totals up to date.
  function stamp(i, d) {
    const s = state[i], v = V[i][s.v];
    for (const [k, x, y, w, h, side] of v.items) {
      const X = s.x + x, Y = s.y + y;
      for (let b = Y; b < Y + h; b++) for (let a = X; a < X + w; a++) {
        const t = b * W + a, was = S[t]; hard -= pen(t); S[t] += d; hard += pen(t);
        if (!was !== !S[t]) { const on = S[t] ? 1 : -1; for (const n of [t + 1, t - 1, t + W, t - W]) if (n >= 0 && n < W * H) { if (S[n]) edge -= walk[t] ? on : 0; else if (walk[n]) edge += on; } }
      }
      fronts[k] = side === 0 ? [X + w / 2, Y + h + 1] : side === 1 ? [X + w / 2, Y - 1] : side === 2 ? [X + w + 1, Y + h / 2] : [X - 1, Y + h / 2];
    }
    for (const [x, y, w, h] of v.aisles) for (let b = s.y + y; b < s.y + y + h; b++) for (let a = s.x + x; a < s.x + x + w; a++) { const t = b * W + a; hard -= pen(t); A[t] += d; hard += pen(t); }
  }
  for (let i = 0; i < N; i++) stamp(i, 1);
  soft = flowAll();
  const ok = (x, y) => x >= 0 && y >= 0 && x + 1 < W && y + 1 < H && walk[y * W + x] && walk[y * W + x + 1] && walk[(y + 1) * W + x] && walk[(y + 1) * W + x + 1] && !S[y * W + x] && !S[y * W + x + 1] && !S[(y + 1) * W + x] && !S[(y + 1) * W + x + 1];
  let lost = null;
  function cuts() {
    seen.fill(0); let n = 0, m = 0, cut = 0; for (const [x, y] of starts) if (ok(x, y)) { seen[y * W + x] = 1; queue[n++] = y * W + x; break; }
    while (m < n) { const t = queue[m++], x = t % W, y = (t / W) | 0; if (!seen[t + 1] && ok(x + 1, y)) { seen[t + 1] = 1; queue[n++] = t + 1; } if (!seen[t - 1] && ok(x - 1, y)) { seen[t - 1] = 1; queue[n++] = t - 1; } if (!seen[t + W] && ok(x, y + 1)) { seen[t + W] = 1; queue[n++] = t + W; } if (!seen[t - W] && ok(x, y - 1)) { seen[t - W] = 1; queue[n++] = t - W; } }
    for (let i = 0; i < N; i++) { const s = state[i]; for (const [k, x, y, w, h, d] of V[i][s.v].items) { if (types[k] === "heat" || types[k] === "cool") continue; const X = s.x + x, Y = s.y + y; let hit = 0; if (d < 2) { const b = d ? Y - 2 : Y + h; if (b >= 0 && b < H) for (let a = X; a <= X + w - 2; a++) if (seen[b * W + a]) hit = 1; } else { const a = d === 2 ? X + w : X - 2; if (a >= 0 && a < W) for (let b = Y; b <= Y + h - 2; b++) if (seen[b * W + a]) hit = 1; } if (!hit) { cut++; lost?.push(k); } } }
    for (const [x, y, w, h] of KEEP[property]) { let hit = 0; for (let b = y - 1; b < y + h; b++) for (let a = x - 1; a < x + w; a++) if (a >= 0 && b >= 0 && seen[b * W + a]) hit = 1; if (!hit) { cut += 2; lost?.push([x, y, w, h].join()); } }
    let slit = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const t = y * W + x; if (walk[t] && !S[t] && !seen[t] && !seen[t - 1] && !seen[t - W] && !seen[t - W - 1]) slit++; }
    return [cut, slit];
  }
  // Real walking distance between two stations, for the trips that happen all day.
  const chain = flows.filter(([a, b, n]) => n >= 10 && index[a] !== index[b]), box = {}, mark = new Int32Array(W * H), steps = new Int32Array(W * H); let stampId = 0;
  function spots(k) { const [X, Y, w, h, d] = box[k], r = []; if (d < 2) { const b = d ? Y - 2 : Y + h; for (let a = X; a <= X + w - 2; a++) r.push(b * W + a); } else { const a = d === 2 ? X + w : X - 2; for (let b = Y; b <= Y + h - 2; b++) r.push(b * W + a); } return r; }
  function pathLen(a, b) {
    const goal = new Set(spots(b)); let n = 0, m = 0; stampId++;
    for (const t of spots(a)) if (seen[t]) { mark[t] = stampId; steps[t] = 0; queue[n++] = t; }
    while (m < n) { const t = queue[m++]; if (goal.has(t)) return steps[t]; for (const u of [t + 1, t - 1, t + W, t - W]) if (seen[u] && mark[u] !== stampId) { mark[u] = stampId; steps[u] = steps[t] + 1; queue[n++] = u; } }
    return 200;
  }
  function detours() {
    for (let i = 0; i < N; i++) { const s = state[i]; for (const [k, x, y, w, h, d] of V[i][s.v].items) box[k] = [s.x + x, s.y + y, w, h, d]; }
    let e = 0; for (const [a, b] of chain) { const p = fronts[a], q = fronts[b]; e += pathLen(a, b) - 0.5 * (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])); } return e;
  }
  // Tidiness: matching stations should face the same way and share a row or column.
  const kinds = {}; mods.forEach((m, i) => (kinds[m.type === "single" ? types[m.k] : m.type] ||= []).push(i));
  const groups = Object.values(kinds).filter((l) => l.length > 1);
  function untidy() {
    let e = 0;
    for (const l of groups) for (const i of l) { let best = 9; const a = state[i], A = V[i][a.v]; for (const j of l) if (j !== i) { const b = state[j], B = V[j][b.v]; const d = (A.w === B.w && A.h === B.h ? 0 : 2.5) + Math.min(4, Math.abs(a.x - b.x), Math.abs(a.y - b.y)); if (d < best) best = d; } e += best; }
    return e;
  }
  // Path checks are slow, so skip them when the quick part alone already puts a move over the limit.
  const energy = (f, limit = Infinity) => {
    const quick = hard * (3 + 27 * f) + soft * 0.05 + untidy() * 1.4 + edge * 0.35 + (hard < 0.5 ? -2 : (chain.length * 8 + 10) * 0.9);
    if (quick > limit) return null;
    let cut = 0, slit = 0; if (f > 0.25 || hard < 0.5) [cut, slit] = cuts();
    const walk = hard >= 0.5 ? 0 : 2 + (cut === 0 ? detours() : chain.length * 8 + 10) * 0.9;
    return { bad: (hard < 0.5 ? 0 : hard) + cut, e: quick + cut * (1 + 20 * f) + walk + slit * 0.35 };
  };
  const end = Date.now() + seconds * 1000, T0 = 30; let t = T0, cur = energy(0), best = null, f = 0, n = 0;
  while (true) {
    if ((n++ & 1023) === 0) { f = 1 - (end - Date.now()) / (seconds * 1000); if (f >= 1) break; t = T0 * Math.pow(0.35 / T0, f); const real = flowAll(); if (Math.abs(real - soft) > 0.01) throw Error(`${id}: trip total drifted by ${real - soft}`); soft = real; cur = energy(f); }
    const i = Math.floor(R() * N), a = { ...state[i] }, r = R(); let j = -1, b, q = { ...a }, z;
    if (r < 0.55) { const m = R() < 0.7 ? 1.5 : 5; q.x += Math.round((R() * 2 - 1) * m); q.y += Math.round((R() * 2 - 1) * m); }
    else if (r < 0.72) { q.v = pickV(i); const o = V[i][a.v], p = V[i][q.v]; q.x += Math.round((o.w - p.w) / 2); q.y += Math.round((o.h - p.h) / 2); }
    else if (r < 0.86) { q.v = pickV(i); q.x = Math.floor(R() * W); q.y = Math.floor(R() * H); }
    else { j = Math.floor(R() * N); if (j === i) continue; b = { ...state[j] }; if (mods[i].type === mods[j].type && V[i].length === V[j].length) { q = { ...b }; z = { ...a }; } else { const p = V[i][a.v], u = V[j][b.v]; q.x = Math.round(b.x + (u.w - p.w) / 2); q.y = Math.round(b.y + (u.h - p.h) / 2); z = { ...b, x: Math.round(a.x + (p.w - u.w) / 2), y: Math.round(a.y + (p.h - u.h) / 2) }; } clampX(j, z); }
    clampX(i, q); if (j < 0 && q.v === a.v && q.x === a.x && q.y === a.y) continue;
    const swap = (s1, s2) => { soft -= flowOf(i) + (j < 0 ? 0 : flowOf(j, i)); stamp(i, -1); if (j >= 0) stamp(j, -1); state[i] = s1; if (j >= 0) state[j] = s2; stamp(i, 1); if (j >= 0) stamp(j, 1); soft += flowOf(i) + (j < 0 ? 0 : flowOf(j, i)); };
    swap(q, z); const limit = cur.e - t * Math.log(R() || 1e-12), next = energy(f, limit);
    if (next && next.e <= limit) { cur = next; if (next.bad === 0 && (!best || next.e < best.e)) best = { e: next.e, state: state.map((s) => ({ ...s })) }; }
    else swap(a, b);
  }
  if (!best) { lost = []; cuts(); return { id, seed, n, fail: cur.bad, why: JSON.stringify({ hard, lost }), shot: state.map((s, i) => [mods[i].type, s.x, s.y, V[i][s.v].w, V[i][s.v].h].join(" ")) }; }
  const put = {}; mods.forEach((m, i) => { const s = best.state[i], v = V[i][s.v]; for (const [k, x, y, w, h, side] of v.items) put[k] = { x: s.x + x, y: s.y + y, w, h, side, t: v.retype?.[k] }; });
  const items = P.items.map((i) => ({ ...i, ...(put[i.k] ? { ...put[i.k], t: put[i.k].t || i.t } : {}) }));
  mods.forEach((m, i) => { if (m.type === "bay") for (const k of [...m.plants, ...m.dryers]) items.find((x) => x.k === k).bay = i; else if (m.bay) items.find((x) => x.k === m.k).bay = m.bay; });
  if (upstairs) placeUpstairs(property, items, lockers);
  const errors = [...checkFloor(property, items), ...checkStaff(property, items, P.workers.map((w) => ({ ...w, routes: (w.routes || []).filter((r) => !r.until) })))];
  const sims = P.steps.map((_, s) => simulate(P, items, s));
  return { id, seed, e: best.e, n, errors, items, sims, units: sims.at(-1).units };
}

function placeUpstairs(property, items, keys) {
  const { W, H, build } = grid(property, 1), used = new Uint8Array(W * H), spots = [];
  for (let x = 1; x + 3 < W; x++) spots.push([x, 1, 3, 1, 0]);
  for (let y = 2; y + 3 < H; y++) spots.push([1, y, 1, 3, 2]);
  for (let x = 1; x + 3 < W; x++) spots.push([x, H - 2, 3, 1, 1]);
  for (let y = 4; y + 2 < H; y++) for (let x = 1; x + 3 < W; x++) spots.push([x, y, 3, 1, 0]);
  for (const k of keys) {
    const s = spots.find(([x, y, w, h, side]) => { const pad = side === 2 ? [x, y, w + 2, h] : side === 0 ? [x, y, w, h + 2] : [x, y - 2, w, h + 2]; for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (!build[b * W + a] || used[b * W + a]) return false; for (let b = pad[1]; b < pad[1] + pad[3]; b++) for (let a = pad[0]; a < pad[0] + pad[2]; a++) if (!build[b * W + a] || used[b * W + a] === 1) return false; return true; });
    if (!s) throw Error("no locker spot " + property);
    const [x, y, w, h, side] = s; for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) used[b * W + a] = 1;
    const front = side === 2 ? [x + 1, y, 2, h] : side === 0 ? [x, y + 1, w, 2] : [x, y - 2, w, 2]; for (let b = front[1]; b < front[1] + front[3]; b++) for (let a = front[0]; a < front[0] + front[2]; a++) used[b * W + a] ||= 2;
    Object.assign(items.find((i) => i.k === k), { x, y, w, h, side, floor: 1 });
  }
}

if (isMainThread && process.argv[1]?.endsWith("solve.mjs")) {
  const [, , filter = "", sec = "15", seeds = "8"] = process.argv, ids = IDS.filter((i) => new RegExp(filter).test(i));
  const file = new URL("./solved.json", import.meta.url), solved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
  const jobs = ids.flatMap((id) => Array.from({ length: +seeds }, (_, i) => ({ id, seconds: +sec, seed: Date.now() % 1e6 + i * 7919 }))), got = {};
  let open = 0; const threads = Math.max(2, Math.min(Math.floor(cpus().length / 2), jobs.length));
  console.log(`${jobs.length} runs on ${threads} threads`);
  await new Promise((done) => {
    for (let i = 0; i < threads; i++) {
      const w = new Worker(new URL(import.meta.url), { workerData: 1 }); open++;
      const feed = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { w.terminate(); if (!--open) done(); } };
      w.on("message", (m) => { (got[m.id] ||= []).push(m); feed(); }); w.on("error", (e) => { console.log("ERR", e.message); if (!--open) done(); }); feed();
    }
  });
  for (const id of ids) {
    const good = (got[id] || []).filter((r) => !r.fail && !r.errors.length);
    if (!good.length) { const f = got[id]?.[0]; console.log(id.padEnd(24), "NO LAYOUT", (got[id] || []).map((r) => (r.fail ? r.fail.toFixed(1) : r.errors.slice(0, 2).join(";"))).join(" | "), "\n   ", f?.why, f?.n); continue; }
    // A tenth more output is worth 30 points of neatness and walking.
    const all = solved[id] && !process.env.FORCE ? [solved[id], ...good] : good, most = Math.max(1, ...all.map((r) => r.units)), score = (r) => (300 * r.units) / most - r.e;
    const top = all.reduce((a, r) => (score(r) > score(a) ? r : a)); solved[id] = { e: top.e, units: top.units, items: top.items.map(({ k, t, x, y, w, h, side, floor, bay }) => ({ k, t, x, y, w, h, side, floor, bay })) };
    console.log(id.padEnd(24), `${good.length}/${seeds} ok`, `e ${top.e.toFixed(0)}`, `units ${top.units}`, "| all", good.map((r) => `${r.units}@${r.e.toFixed(0)}`).join(" "), top.sims ? "| use " + Object.entries(top.sims.at(-1).usage).map((x) => x.join(" ")).join(", ") : "(kept)");
  }
  fs.writeFileSync(file, JSON.stringify(solved));
}
if (!isMainThread && workerData === 1) parentPort.on("message", (j) => parentPort.postMessage(solve(j.id, j.seconds, j.seed)));
