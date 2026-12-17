import type { Rect } from '@/lib/geometry2d';

/*
 * The settlement stands around a small square. Positions are relative to the
 * middle of it, with y = 0 at ground level.
 */
export const TOWN = { x: -14, y: 1.3, z: -6 } as const;

/** The well in the square. Below it is a world of its own: see `src/world/well`. */
export const WELL = {
  x: 0.2, z: 1.2, sides: 8,
  /** To the middle of its stones, which stand this thick and this high. */
  radius: 1.05, stone: 0.34, rim: 0.8,
  /** Underside of the beam that the rope hangs from, and of the roof. */
  beam: 1.75, roof: 2.4,
} as const;

/** Level ground, in world coordinates. */
export const TOWN_GROUND: Rect = { minX: -24.5, maxX: -4, minZ: -15.5, maxZ: 3.5 };

/** Outer edges of the two buildings with roofs. */
export const MEETING_HOUSE: Rect = { minX: -4.2, maxX: 4.2, minZ: -8.8, maxZ: -3.4 };
export const HOME: Rect = { minX: -9.8, maxX: -4.9, minZ: -1.2, maxZ: 4.2 };

export const WALL = 0.42;
export const MEETING_HEIGHT = 3.3;

/** Steps beside the home climb to its roof. */
export const ROOF_STAIRS = { steps: 8, rise: 0.37, tread: 0.5, width: 1.2 } as const;
export const HOME_ROOF = ROOF_STAIRS.steps * ROOF_STAIRS.rise;

const within = (x: number, z: number, { minX, maxX, minZ, maxZ }: Rect) =>
  x > minX && x < maxX && z > minZ && z < maxZ;

/** How far indoors a point is, relative to the settlement. */
export function shelterAt(x: number, y: number, z: number): number {
  if (within(x, z, MEETING_HOUSE) && y < MEETING_HEIGHT - 0.5) return 0.6;
  return within(x, z, HOME) && y < HOME_ROOF - 0.5 ? 0.6 : 0;
}
