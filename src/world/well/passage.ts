import type { Climb } from '@/systems/climbing/climbPath';
import { TOWN, WELL } from '@/world/red-frontier/settlementLayout';
import { LANDING, LANDING_CEILING } from '@/world/undermere/layout';

/*
 * The well, which belongs to two worlds at once. Everything here is in the
 * well's own coordinates: x = z = 0 is the rope, and y = 0 is the ground of the
 * square in Red Frontier. Both worlds build the same shaft from these numbers.
 */

/** From the square down to the open mouth in Undermere's ceiling. */
export const SHAFT = {
  /** Where the shaft has opened out to its full width. */
  shoulder: -1.5,
  /** Inside the stones at the top, then everywhere below the shoulder. */
  neck: 0.9,
  radius: 1.75,
  sides: 12,
  bottom: -17,
} as const;

/** The hole in Red Frontier's ground. Its edge is hidden under the stones. */
export const MOUTH_RADIUS = 1.04;

/** From the square to the floor of the cavern. */
export const DEPTH = LANDING_CEILING - LANDING.height - SHAFT.bottom;

/** How far from the rope the explorer hangs. */
const HANG = 0.42;
/** Height of the feet where one world gives way to the other, with rock all round. */
export const SEAM = -9.5;

const STEEP = 1.1;

export const WELL_CLIMB: Climb = {
  id: 'well',
  top: { place: 'red-frontier', origin: [TOWN.x + WELL.x, TOWN.y, TOWN.z + WELL.z] },
  bottom: { place: 'undermere', origin: [LANDING.x, LANDING.height + DEPTH, LANDING.z] },
  seam: SEAM,
  // Between the posts, from the front or the back.
  sides: [0, Math.PI],
  path: [
    { at: [0, 0, 1.9], reach: 0.2, tip: 0.25 },
    { at: [0, 0.1, 1.65], tuck: 0.6, reach: 0, tip: 0.25, camera: [0, 2.85, 3.3] },
    // Over the stones with knees up, under the beam and the roof. The camera stays
    // above the bunting across the square, then comes down to look in under the roof.
    { at: [0, 0.5, 1.2], tuck: 1, reach: 0, tip: 0.25, camera: [0, 2.65, 3] },
    { at: [0, 0.5, 0.6], tuck: 1, reach: 0, tip: 0.3, camera: [0, 2.3, 2.8] },
    { at: [0, -0.4, HANG], tuck: 0.3, reach: 0.1, tip: 0.6, camera: [0, 1.85, 2.4] },
    // The camera follows over the rim, then down through the neck
    { at: [0, -1.5, HANG], reach: 0.8, tip: 0.9, camera: [0, 1.6, 1.1] },
    { at: [0, -2.9, HANG], reach: 1, tip: STEEP, camera: [0, 0.8, 0.5] },
    { at: [0, -4, HANG], reach: 1, tip: STEEP, camera: [0, -0.4, 0.5] },
    { at: [0, -5.4, HANG], reach: 1, tip: STEEP, camera: [0, -1.75, 1.15] },
    { at: [0, -6.6, HANG], reach: 1, tip: STEEP },
    { at: [0, SHAFT.bottom - 2.2, HANG], reach: 1, tip: STEEP },
    { at: [0, SHAFT.bottom - 6, HANG], reach: 1, tip: 0.3 },
    { at: [0, -DEPTH + 0.05, HANG], reach: 0.8, tip: 0.2 },
    { at: [0, -DEPTH, 1.05], reach: 0.3, tip: 0.22 },
  ],
};

/** How far from daylight a point in the shaft is, where `y` is its height in the well. */
export function gloomAt(y: number): number {
  const fromTop = (-y - 1) / 6;
  const fromBottom = (y - SHAFT.bottom) / 6;
  return Math.min(1, Math.max(0, Math.min(fromTop, fromBottom)));
}

/** Height in the well of a point in one of its worlds, or null outside the shaft. */
export function heightInShaft(end: 'top' | 'bottom', x: number, y: number, z: number): number | null {
  const [ox, oy, oz] = WELL_CLIMB[end].origin;
  const height = y - oy;
  const inside = height < 0 && height > SHAFT.bottom && Math.hypot(x - ox, z - oz) < SHAFT.radius;
  return inside ? height : null;
}

export const gloomIn = (end: 'top' | 'bottom', x: number, y: number, z: number) =>
  gloomAt(heightInShaft(end, x, y, z) ?? 0);

/** The world outside fades as the walls close in. */
export const shelterIn = (end: 'top' | 'bottom', x: number, y: number, z: number) =>
  Math.min(1, gloomIn(end, x, y, z) * 2) * 0.8;
