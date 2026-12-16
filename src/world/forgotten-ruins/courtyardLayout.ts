import type { Rect } from '@/lib/geometry2d';

/*
 * The courtyard stands on top of the underground chamber: its paving is the
 * chamber's ceiling. The ground beneath dips into a pit to make room.
 *
 * Positions are relative to the middle of the courtyard, with y = 0 at the top
 * of the paving. Pit edges fall halfway between terrain corners, which are
 * 1.5 m apart and up to 0.4 m off their grid. That keeps the sloping sides of
 * the pit behind the chamber walls and beneath the paving.
 */

/** Ground level around the courtyard, and the top of its paving. */
export const GROUND_LEVEL = 1;
export const COURT = { x: -18, y: GROUND_LEVEL + 0.2, z: 0 } as const;

export const COURT_FLOOR: Rect = { minX: -8, maxX: 8, minZ: -10.4, maxZ: 9.5 };
export const PAVING_THICKNESS = 0.5;

/** The bent corridor from the temple's side door, including its walls. */
export const CORRIDOR = { z: -14.7, x: -3, innerWidth: 2.4, wall: 0.6, east: 8.2 } as const;
export const CORRIDOR_FLOOR: Rect = { minX: -4.8, maxX: 8.3, minZ: -16.5, maxZ: -10.4 };

export const CHAMBER_DEPTH = 4.1;
export const CHAMBER: Rect = { minX: -4.1, maxX: 4.1, minZ: -2.6, maxZ: 5.6 };

const STEPS = 14;
const TREAD = 0.42;
export const STAIRS = {
  minX: 1.9,
  maxX: 4.1,
  top: -8.1,
  steps: STEPS,
  tread: TREAD,
  rise: CHAMBER_DEPTH / STEPS,
} as const;

/** Gaps in the paving: one above the stairs, one where the ceiling fell in. */
export const STAIR_OPENING: Rect = { minX: STAIRS.minX, maxX: STAIRS.maxX, minZ: STAIRS.top, maxZ: -4 };
export const SKYLIGHT: Rect = { minX: 1.2, maxX: 3.4, minZ: 2.4, maxZ: 4.6 };

const CHAMBER_PIT: Rect = { minX: -5.25, maxX: 5.25, minZ: -3.75, maxZ: 6.75 };
const STAIR_PIT: Rect = { minX: 0.75, maxX: 5.25, minZ: -8.25, maxZ: -3 };

export const inside = (x: number, z: number, { minX, maxX, minZ, maxZ }: Rect) =>
  x > minX && x < maxX && z > minZ && z < maxZ;

export const inPit = (x: number, z: number) =>
  inside(x, z, CHAMBER_PIT) || inside(x, z, STAIR_PIT);

/** How far indoors a point is, from 0 in the open to 1 underground. */
export function shelterAt(x: number, y: number, z: number): number {
  if (y < -0.4 && inPit(x, z)) return Math.min(1, (-0.4 - y) / 2.4);
  return inside(x, z, CORRIDOR_FLOOR) && y < 2.5 ? 0.45 : 0;
}

/** The same rectangle in world coordinates. */
export const toWorld = ({ minX, maxX, minZ, maxZ }: Rect): Rect => ({
  minX: minX + COURT.x,
  maxX: maxX + COURT.x,
  minZ: minZ + COURT.z,
  maxZ: maxZ + COURT.z,
});
