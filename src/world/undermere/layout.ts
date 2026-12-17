import type { Line } from '@/lib/geometry2d';

/*
 * Where everything in Undermere stands, in world coordinates with no scenery
 * code. The terrain, the models, the well and the tests all read it from here.
 */

export const RADIUS = 38;

/** Surface of the lake. */
export const WATER = 0;
export const MERE = { x: 2, z: -3, radius: 14.5 } as const;

/** Where the rope comes down. */
export const LANDING = { x: 0, z: 23, radius: 6.5, height: 1.2 } as const;
/** Level rock above it, where the shaft opens. */
export const LANDING_CEILING = 11.2;

export const ISLAND = { x: 3, z: -5, radius: 4.6, height: 0.6 } as const;
export const VILLAGE = { x: -25, z: 1, radius: 8.5, height: 1.9 } as const;
export const WHEEL = { x: 26, z: -2, radius: 6.5, height: 1 } as const;
export const ROOTS = { x: -3, z: -28, radius: 6.5, height: 1.5 } as const;
export const MURAL = { x: 17, z: 20, radius: 5, height: 1.5 } as const;
export const CRYSTALS = { x: 19, z: -21, radius: 5, height: 1.1 } as const;

export const SITES = [LANDING, ISLAND, VILLAGE, WHEEL, ROOTS, MURAL, CRYSTALS] as const;

/** Trodden ways between the landmarks. One goes all the way round the lake. */
export const PATHS: readonly Line[] = [
  [[0, 23], [-10, 18.5], [-18, 11], [-23, 3]],
  [[-23, 0], [-21, -10], [-14, -20], [-4, -25]],
  [[-2, -26], [8, -23], [18, -19], [24, -10], [25, -3]],
  [[25, -1], [23, 8], [18, 16], [9, 21], [0, 23]],
  // Down to the stepping stones, and up again on the far side
  [[0, 20], [1.5, 13]],
  [[1, -18], [-2, -25]],
];

/** Flat stones across the lake, by way of the island. */
export const CROSSINGS: readonly Line[] = [
  [[1.5, 13.4], [2.8, 6], [3, -0.6]],
  [[2.6, -9.4], [1.8, -14], [1, -18.4]],
];
export const STEPPING_STONE = { spacing: 1.25, radius: 0.56, top: 0.24 } as const;
