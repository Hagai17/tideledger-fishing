// Seeded randomness for Tideledger. Every roll in the game (which fish bites,
// how heavy it is, how hard it fights) comes from one mulberry32 stream, so a
// seed in the URL reproduces a day exactly — that is also what makes the
// ?shot= screenshot scenes deterministic.

/** Hash a string seed ("tide-7") into a 32-bit integer. */
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A small fast PRNG: next() in [0,1), range(a,b), int(a,b), pick(list), chance(p). */
export function makeRng(seedText) {
  let state = hashSeed(String(seedText ?? 'tideledger'));
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range: (a, b) => a + next() * (b - a),
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    /** Weighted pick: entries are [value, weight] pairs. */
    weighted(pairs) {
      let total = 0;
      for (const [, w] of pairs) total += w;
      let roll = next() * total;
      for (const [value, w] of pairs) {
        roll -= w;
        if (roll <= 0) return value;
      }
      return pairs[pairs.length - 1][0];
    },
  };
}

/** Clamp v into [lo, hi]. */
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Linear interpolation. */
export const lerp = (a, b, t) => a + (b - a) * t;

/** Smoothstep easing between 0 and 1. */
export const smooth = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
