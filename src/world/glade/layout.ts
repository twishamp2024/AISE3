import type { Line } from '@/lib/geometry2d';

/*
 * Where things are in the glade, in metres. North is -Z and east is +X.
 * Terrain, scatter and structures all read from here, so moving a landmark
 * moves its flat ground and keeps trees out of it.
 */

export const WATER_LEVEL = 0;

/** Level ground for structures, at a fixed height. */
export const CAMP = { x: 0, z: 16, radius: 8, height: 1.5 } as const;
export const RUINS = { x: 25, z: -17, radius: 12.5, height: 2 } as const;
export const OVERLOOK = { x: -21, z: -20, radius: 19, height: 8 } as const;
export const BRIDGE = { x: 20, z: 4, length: 14, height: 1.5 } as const;

/** A sheltered arm of the sea, crossed by the bridge. */
export const INLET: Line = [
  [60, 2],
  [34, 5],
  [20, 4],
  [9, 1],
];

export const PATHS: readonly Line[] = [
  [
    [1, 16],
    [10, 15],
    [20, 12],
  ],
  [
    [20, -4],
    [23, -7],
    [25, -12],
  ],
  [
    [0, 15],
    [-9, 7],
    [-15, -4],
    [-20.5, -17],
  ],
];

/** Walkable limit, a few steps out into the shallows. */
export const BOUNDARY_RADIUS = 53;
