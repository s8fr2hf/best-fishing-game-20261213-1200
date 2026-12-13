// Deterministic random source for The Lantern Creel.
// A small mulberry32 generator: the same seed always deals the same lake,
// which keeps screenshot staging honest and lets players share a lucky day.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range(lo, hi) {
      return lo + next() * (hi - lo);
    },
    int(lo, hi) {
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(p) {
      return next() < p;
    },
    // Weighted choice: entries are [value, weight] pairs.
    weighted(pairs) {
      let total = 0;
      for (const pair of pairs) total += pair[1];
      let roll = next() * total;
      for (const pair of pairs) {
        roll -= pair[1];
        if (roll <= 0) return pair[0];
      }
      return pairs[pairs.length - 1][0];
    },
    // A bell-ish roll in [-1, 1], handy for fish weight around a mean.
    bell() {
      return (next() + next() + next()) / 1.5 - 1;
    },
  };
}

export function seedFromQuery(search) {
  const params = new URLSearchParams(search || '');
  const raw = params.get('seed');
  const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
  if (Number.isFinite(parsed)) return parsed >>> 0;
  // No seed asked for: deal a fresh lake from the clock.
  return (Date.now() % 2147483647) >>> 0;
}

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
