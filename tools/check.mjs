// Layout rules. A layout passes only if a player could build it and every worker could do the job.
import { PROPERTIES } from "../lib/properties.js";
import { ROLES, WORKS } from "../lib/game.js";

export const SIDE = [[0, 1], [0, -1], [1, 0], [-1, 0]]; // front faces: bottom, top, right, left

// Rectangles that stay empty: door swings, stair ends, sinks, doorways.
export const KEEP = {
  "motel-room": [[9, 5, 2, 2]],
  sweatshop: [[11, 3, 2, 2]],
  "sewer-office": [[4, 10, 2, 2]],
  "storage-unit": [[7, 17, 2, 2]],
  bungalow: [[11, 14, 2, 3], [14, 14, 2, 3], [11, 23, 2, 2], [14, 23, 2, 2], [20, 24, 2, 2]],
  barn: [[1, 13, 3, 6], [34, 8, 4, 2], [34, 19, 4, 2]],
  "docks-warehouse": [[1, 10, 2, 10], [35, 27, 2, 2], [11, 1, 2, 3], [11, 26, 2, 3], [28, 10, 3, 2], [28, 20, 3, 2]],
  manor: [[18, 1, 9, 6], [18, 19, 9, 6], [21, 7, 2, 12], [15, 4, 2, 2], [28, 4, 2, 2], [15, 20, 2, 2], [28, 20, 2, 2]],
};

export function grid(property, floor = 0) {
  const rows = PROPERTIES[property].floors[floor], H = rows.length, W = Math.max(...rows.map((r) => r.length));
  const at = (x, y) => (rows[y] || "")[x] || " ";
  const build = new Uint8Array(W * H), walk = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = at(x, y);
    build[y * W + x] = c === "." ? 1 : 0;
    walk[y * W + x] = c === "." || c === "D" || c === ":" ? 1 : 0;
  }
  return { rows, W, H, at, build, walk };
}

// Every position where a two-tile-wide body fits, flood-filled from the doors.
export function reach(property, floor, solid) {
  const { W, H, at, walk } = grid(property, floor);
  const ok = (x, y) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => x + a < W && y + b < H && x >= 0 && y >= 0 && walk[(y + b) * W + x + a] && !solid[(y + b) * W + x + a]);
  const seen = new Int32Array(W * H).fill(-1), q = [];
  const starts = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ("Ee".includes(at(x, y))) for (const [dx, dy] of [[1, 0], [-2, 0], [0, 1], [0, -2], [1, -1], [-1, 1], [-2, -1], [-1, -2]]) if (ok(x + dx, y + dy)) starts.push([x + dx, y + dy]);
  if (floor) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === "S" && ok(x - 2, y)) starts.push([x - 2, y]);
  if (!starts.length) out: for (let y = H - 1; y >= 0; y--) for (let x = 0; x < W; x++) if (ok(x, y)) { starts.push([x, y]); break out; }
  // One start only: every door has to connect to the others from the inside.
  if (starts.length) { seen[starts[0][1] * W + starts[0][0]] = 0; q.push(starts[0]); }
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ok(x + a, y + b) && seen[(y + b) * W + x + a] < 0) { seen[(y + b) * W + x + a] = 0; q.push([x + a, y + b]); }
  }
  return { seen, ok, W, H, count: q.length };
}

// Standing spots that touch at least two tiles of an item's front (one tile for lockers).
export function stands(item, W, H) {
  const out = [], { x, y, w, h, side } = item;
  if (side < 2) { const sy = side ? y - 2 : y + h; for (let sx = x - (w < 2 ? 1 : 0); sx <= x + w - (w < 2 ? 1 : 2); sx++) out.push([sx, sy]); }
  else { const sx = side === 2 ? x + w : x - 2; for (let sy = y - (h < 2 ? 1 : 0); sy <= y + h - (h < 2 ? 1 : 2); sy++) out.push([sx, sy]); }
  return out.filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H);
}

export function solidMap(items, W, H) {
  const s = new Uint8Array(W * H);
  for (const i of items) for (let y = i.y; y < i.y + i.h; y++) for (let x = i.x; x < i.x + i.w; x++) s[y * W + x] = 1;
  return s;
}

// Lockers belong against something: a wall, or the back of another piece. End-on to a wall counts too.
export function looseLockers(property, items) {
  return items.filter((i) => i.t === "locker").filter((i) => {
    const { at } = grid(property, i.floor || 0), here = items.filter((o) => o !== i && o.t !== "locker" && (o.floor || 0) === (i.floor || 0));
    const wall = (x, y) => !".:DS".includes(at(x, y)), held = (x, y) => wall(x, y) || here.some((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h);
    const xs = Array.from({ length: i.w }, (_, n) => i.x + n), ys = Array.from({ length: i.h }, (_, n) => i.y + n);
    const back = i.side === 0 ? xs.map((x) => [x, i.y - 1]) : i.side === 1 ? xs.map((x) => [x, i.y + i.h]) : i.side === 2 ? ys.map((y) => [i.x - 1, y]) : ys.map((y) => [i.x + i.w, y]);
    const ends = i.side < 2 ? [[i.x - 1, i.y], [i.x + i.w, i.y]] : [[i.x, i.y - 1], [i.x, i.y + i.h]];
    return !back.every(([x, y]) => held(x, y)) && !ends.some(([x, y]) => wall(x, y));
  }).map((i) => `${i.k} stands loose in the room`);
}

const NO_ACCESS = ["heat", "cool"];
export function checkFloor(property, items) {
  const errors = [];
  for (let f = 0; f < PROPERTIES[property].floors.length; f++) {
    const { W, H, build, at } = grid(property, f), here = items.filter((i) => (i.floor || 0) === f), used = {};
    for (const i of here) for (let y = i.y; y < i.y + i.h; y++) for (let x = i.x; x < i.x + i.w; x++) {
      if (!build[y * W + x]) errors.push(`${i.k} is off the floor at ${x},${y} (${at(x, y)})`);
      if (used[`${x},${y}`]) errors.push(`${i.k} overlaps ${used[`${x},${y}`]} at ${x},${y}`);
      used[`${x},${y}`] = i.k;
    }
    if (!f) for (const i of here) for (const [x, y, w, h] of KEEP[property]) if (i.x < x + w && x < i.x + i.w && i.y < y + h && y < i.y + i.h) errors.push(`${i.k} blocks a door, stairs or sink`);
    if (!here.length) continue;
    const r = reach(property, f, solidMap(here, W, H));
    for (const i of here) if (!NO_ACCESS.includes(i.t) && !stands(i, W, H).some(([x, y]) => r.seen[y * W + x] >= 0)) errors.push(`${i.k} can't be reached through a two-tile aisle`);
  }
  return errors;
}

export function checkStaff(property, items, workers) {
  const errors = [], by = Object.fromEntries(items.map((i) => [i.k, i])), owner = {};
  if (workers.length > PROPERTIES[property].workers) errors.push(`${workers.length} workers, limit ${PROPERTIES[property].workers}`);
  for (const w of workers) {
    const role = ROLES[w.role];
    if (w.stations.length > role.stations) errors.push(`${w.id} has ${w.stations.length} stations, limit ${role.stations}`);
    if ((w.routes || []).length > role.routes) errors.push(`${w.id} has ${w.routes.length} routes, limit ${role.routes}`);
    for (const s of w.stations) {
      if (!by[s]) errors.push(`${w.id} works missing ${s}`);
      else if (!WORKS[w.role].includes(by[s].t)) errors.push(`${w.role} ${w.id} can't work ${s}`);
      if (owner[s]) errors.push(`${s} is assigned twice`);
      owner[s] = w.id;
    }
    for (const { from, to } of w.routes || []) if (!by[from] || !by[to]) errors.push(`${w.id} route ${from} > ${to} is broken`);
    if (w.role === "botanist" && w.stations.some((s) => by[s] && ["pot", "air", "bed"].includes(by[s].t)) && !by[w.supplies]) errors.push(`${w.id} has no supplies rack`);
    if (!items.some((i) => i.t === "locker" && i.owner === w.id)) errors.push(`${w.id} has no locker`);
  }
  return errors;
}
