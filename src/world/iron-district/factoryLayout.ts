import type { Rect } from '@/lib/geometry2d';
import type { Opening } from '@/world/shared/walls';

/*
 * The factory hall. Positions are relative to the middle of the hall, with
 * y = 0 at yard level. The loading doors face south, towards the portal.
 */
export const HALL = { x: 0, z: -18, width: 24, depth: 12, height: 6, wall: 0.4 } as const;
export const FLOOR = 0.1;

/** The hall's footprint in world coordinates, with a little room around it. */
export const HALL_GROUND: Rect = {
  minX: HALL.x - HALL.width / 2 - 0.4,
  maxX: HALL.x + HALL.width / 2 + 0.4,
  minZ: HALL.z - HALL.depth / 2 - 0.4,
  maxZ: HALL.z + HALL.depth / 2 + 0.4,
};

/** Each bay has one tooth of the saw-toothed roof, glazed on its tall side. */
export const BAYS = 6;
export const BAY = HALL.width / BAYS;
export const TOOTH = 1.7;

export const LOADING_DOOR = { from: -1.9, to: 1.9, top: 4 } as const;
export const SIDE_DOOR = { from: 3, to: 4.5, top: 2.5 } as const;

const windowAt = (center: number, sill = 2.95, top = 4.85): Opening => ({
  from: center - 0.58, to: center + 0.58, sill, top,
});
const pair = (center: number) => [windowAt(center - 0.75), windowAt(center + 0.75)];

/** Measured along each wall: x for the south wall, z for the west. */
export const SOUTH_WINDOWS = [-10, -6, 6, 10].flatMap(pair);
export const WEST_WINDOWS = [-2.8, 2.8].flatMap(pair);

/** Raised above the hall floor in the north-east corner. */
export const CONTROL_ROOM = {
  minX: 7, maxX: HALL.width / 2 - HALL.wall, minZ: -HALL.depth / 2 + HALL.wall, maxZ: -1.6,
  floor: 2.9, height: 2.3,
} as const;

/** In the east wall, looking out from the control room. */
export const CONTROL_ROOM_WINDOW: Opening = {
  from: -4.5, to: -2.9, sill: CONTROL_ROOM.floor + 1, top: CONTROL_ROOM.floor + 2,
};

/** Stairs climb east along the back wall to the control room door. */
const STEPS = 8;
export const STAIRS = {
  steps: STEPS,
  rise: (CONTROL_ROOM.floor - FLOOR) / STEPS,
  tread: 0.42,
  width: 1.2,
  bottom: CONTROL_ROOM.minX - STEPS * 0.42,
} as const;

/** The belt, and the machine housings that its ends disappear into. */
export const CONVEYOR = {
  z: 2.7, width: 1, height: 0.9,
  west: { from: -11.6, to: -10.2 },
  east: { from: -4.4, to: -2.9 },
  /** Distance between castings. */
  spacing: 1.2,
  castings: 6,
  castingLength: 0.8,
} as const;

/** Where the first casting sits, hidden in the western housing. */
export const FIRST_CASTING = CONVEYOR.west.from + 0.75;

const within = (x: number, z: number, { minX, maxX, minZ, maxZ }: Rect) =>
  x > minX && x < maxX && z > minZ && z < maxZ;

/** How far indoors a point is, relative to the hall. */
export function shelterAt(x: number, y: number, z: number): number {
  const half = { minX: -HALL.width / 2, maxX: HALL.width / 2, minZ: -HALL.depth / 2, maxZ: HALL.depth / 2 };
  return y < HALL.height && within(x, z, half) ? 0.45 : 0;
}
