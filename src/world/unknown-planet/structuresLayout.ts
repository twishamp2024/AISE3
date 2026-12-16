/*
 * Where the unknown builders put things, kept free of scenery code so the
 * terrain and the tests can use it. Angles run from +X towards +Z.
 */
export type Point2 = readonly [x: number, z: number];

/** A circle of standing stones around a floating core. */
export const CIRCLE = { x: -13, z: 2, radius: 7.5, height: 1.4 } as const;
const CIRCLE_RADIUS = 5.8;

export interface TinePlan {
  at: Point2;
  /** Turns the stone's marked side towards the middle. */
  yaw: number;
  tall: number;
  lean: number;
}

/** Eight even places, with the one towards the portal left open. */
export const TINES: readonly TinePlan[] = [4.4, 5.3, 4.1, 5.8, 4.7, 5.4, 3.9].map((tall, index) => {
  const angle = 1.1 + ((index + 1) / 8) * Math.PI * 2;
  const [x, z] = [Math.cos(angle), Math.sin(angle)];
  return {
    at: [x * CIRCLE_RADIUS, z * CIRCLE_RADIUS],
    yaw: Math.atan2(-x, -z),
    tall,
    lean: 0.05 + (index % 3) * 0.035,
  };
});

/** An eight-sided room, reached through a passage of ribs from +Z. */
export const CHAMBER = { x: -13, z: -21.5, radius: 7.4, height: 1.5 } as const;
/** From the middle of the room to the inside of any wall. */
export const CHAMBER_REACH = 4.6;
export const CHAMBER_WALL = { height: 3.3, thick: 0.5 } as const;
export const CHAMBER_DOOR = { width: 1.9, height: 2.5 } as const;
/** The floor stands this far above the ground. */
export const FLOOR_LIFT = 0.1;

export const RIB_PLACES = [5.9, 7.6, 9.3, 11, 12.7] as const;

export const PASSAGE = {
  minX: CHAMBER.x - 2.4,
  maxX: CHAMBER.x + 2.4,
  minZ: CHAMBER.z + CHAMBER_REACH,
  maxZ: CHAMBER.z + 13.2,
} as const;

/** How far indoors a point in the world is. */
export function shelterAt(worldX: number, worldY: number, worldZ: number): number {
  const [x, z] = [worldX - CHAMBER.x, worldZ - CHAMBER.z];
  const y = worldY - CHAMBER.height - FLOOR_LIFT;
  if (y > CHAMBER_WALL.height) return 0;
  // An octagon is where two squares overlap, one turned by 45 degrees.
  const square = Math.max(Math.abs(x), Math.abs(z));
  const diamond = (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2;
  return Math.max(square, diamond) < CHAMBER_REACH ? 0.55 : 0;
}

/** A curling stair of slabs that hang in the air. */
export const STAIR = { x: 19, z: 8, radius: 8.4, height: 1.6 } as const;
export const SLAB = { wide: 2.3, thick: 0.2, deep: 0.98 } as const;
export const STAIR_RISE = 0.3;
const STAIR_RADIUS = 4.6;
const STAIR_STEPS = 18;
const STAIR_START = 1;
const STAIR_TURN = 0.17;

export interface SlabPlan {
  at: Point2;
  /** Height of the walking surface above the ground. */
  top: number;
  angle: number;
}

export const SLABS: readonly SlabPlan[] = Array.from({ length: STAIR_STEPS }, (_, index) => {
  const angle = STAIR_START - index * STAIR_TURN;
  return {
    at: [Math.cos(angle) * STAIR_RADIUS, Math.sin(angle) * STAIR_RADIUS],
    top: (index + 1) * STAIR_RISE,
    angle,
  };
});

const last = SLABS[SLABS.length - 1];
const LOOKOUT_RADIUS = 2.8;
/** Where the stair arrives: straight on from the last slab, one step up. */
export const LOOKOUT = {
  x: last.at[0] + Math.sin(last.angle) * (LOOKOUT_RADIUS + 0.2),
  z: last.at[1] - Math.cos(last.angle) * (LOOKOUT_RADIUS + 0.2),
  top: last.top + STAIR_RISE,
  radius: LOOKOUT_RADIUS,
} as const;

/** Trails of lit stones that join everything up. */
export const PATHS: readonly (readonly Point2[])[] = [
  // Portal to the circle
  [[-3.6, 16.5], [-7, 11.5], [-10.4, 7.2]],
  // Circle to the passage
  [[-13, -3.8], [-13, -7.8]],
  // Portal to the stair
  [[-0.5, 16.5], [8, 15.6], [16.5, 14.4], [20.2, 12.7]],
  // Circle to the pod
  [[-6.4, 0.4], [-1, -3.5], [5, -5.6]],
];
