/*
 * The cabin's own coordinates: y = 0 is the floor, and the front door faces +Z.
 */
export const CABIN = { x: 13, z: -9, radius: 7.6, height: 1.6 } as const;
export const CABIN_YAW = -0.5;
/** The floor sits one low step above the snow. */
export const FLOOR_LIFT = 0.22;

/** Half the outside width and depth. */
export const HALF = { x: 3.8, z: 2.9 } as const;
export const LOG = 0.45;
export const LOG_ROWS = 6;
export const WALL_HEIGHT = LOG * LOG_ROWS;
export const WALL = 0.38;

/** Roof pitch in radians. */
export const PITCH = 0.6;

export const DOOR = { x: 1.5, width: 1.3, height: LOG * 5 } as const;

export const DESK = { x: 1.5, z: -2.08, top: 0.78 } as const;
/** The head of the bunk is at +Z, against the front wall. */
export const BUNK = { x: -2.85, z: 1.45, width: 1.05, length: 2.05, blanket: 0.62 } as const;

const [COS, SIN] = [Math.cos(CABIN_YAW), Math.sin(CABIN_YAW)];

export const toWorld = (x: number, z: number): [x: number, z: number] => [
  CABIN.x + x * COS + z * SIN,
  CABIN.z - x * SIN + z * COS,
];

export function toCabin(x: number, z: number): [x: number, z: number] {
  const [dx, dz] = [x - CABIN.x, z - CABIN.z];
  return [dx * COS - dz * SIN, dx * SIN + dz * COS];
}

/** Height of the underside of the roof above the floor. */
export const ceilingAt = (z: number) => WALL_HEIGHT + (HALF.z - Math.abs(z)) * Math.tan(PITCH);

/** How far indoors a point in the world is. */
export function shelterAt(worldX: number, worldY: number, worldZ: number): number {
  const [x, z] = toCabin(worldX, worldZ);
  const y = worldY - CABIN.height - FLOOR_LIFT;
  const inside = Math.abs(x) < HALF.x - 0.2 && Math.abs(z) < HALF.z - 0.2;
  return inside && y < ceilingAt(z) ? 0.5 : 0;
}
