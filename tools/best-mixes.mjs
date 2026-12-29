// Finds the most profitable recipe of every length by walking all reachable effect sets.
// Usage: node tools/best-mixes.mjs [maxSteps]
import { BASES, INGREDIENTS, step, priceOf } from "../lib/mix.js";
const max = +(process.argv[2] || 8);
for (const base of Object.keys(BASES)) {
  let layer = new Map([[BASES[base].effects.join("|"), { fx: BASES[base].effects, cost: 0, path: [] }]]);
  const seen = new Map();
  for (let n = 1; n <= max; n++) {
    const next = new Map();
    for (const s of layer.values())
      for (const ing in INGREDIENTS) {
        const fx = step(s.fx, ing), key = [...fx].sort().join("|"), cost = s.cost + INGREDIENTS[ing].price;
        const old = next.get(key);
        if ((!old || cost < old.cost) && !(seen.get(key) <= cost)) next.set(key, { fx, cost, path: [...s.path, ing] });
      }
    for (const [k, v] of next) seen.set(k, Math.min(v.cost, seen.get(k) ?? 1e9));
    layer = next;
    let best, top;
    for (const s of layer.values()) {
      const price = priceOf(base, s.fx);
      if (!best || price - s.cost > best.profit) best = { ...s, price, profit: price - s.cost };
      if (!top || price > top.price || (price === top.price && s.cost < top.cost)) top = { ...s, price };
    }
    console.log(`${base} ${n} | profit $${best.profit} sells $${best.price} costs $${best.cost} | ${best.path.join(" > ")}` + (top.price !== best.price ? `   (top price $${top.price}, cost $${top.cost}: ${top.path.join(" > ")})` : "") + `  [${layer.size}]`);
  }
}
