export type Random = () => number;

/** Seeded generator (mulberry32), so every visit finds the same world. */
export function createRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Repeatable value in [-1, 1] for a point. Equal points give equal values. */
export function hashPoint(x: number, y: number, z: number, seed = 0): number {
  const quantise = (value: number) => Math.round(value * 1000);
  let h = seed ^ 0x9e3779b9;
  for (const value of [quantise(x), quantise(y), quantise(z)]) {
    h = Math.imul(h ^ value, 0x85ebca6b);
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 0xc2b2ae35);
  return (((h ^ (h >>> 15)) >>> 0) / 4294967295) * 2 - 1;
}
