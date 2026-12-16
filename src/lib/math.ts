export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

export const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Frame-rate independent easing towards a target. `rate` is per second. */
export const damp = (current: number, target: number, rate: number, dt: number) =>
  lerp(target, current, Math.exp(-rate * dt));

export const moveTowards = (current: number, target: number, maxDelta: number) =>
  Math.abs(target - current) <= maxDelta
    ? target
    : current + Math.sign(target - current) * maxDelta;

/** Signed smallest rotation from one angle to another, in [-PI, PI). */
export const angleDelta = (from: number, to: number) => {
  const turn = Math.PI * 2;
  return ((((to - from + Math.PI) % turn) + turn) % turn) - Math.PI;
};

export const dampAngle = (current: number, target: number, rate: number, dt: number) =>
  current + angleDelta(current, target) * (1 - Math.exp(-rate * dt));
