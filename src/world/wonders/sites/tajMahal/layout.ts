import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import type { Span } from '../../carve';

/*
 * The Taj Mahal complex in its own coordinates: x across (the real east is
 * -x and the real west +x), z from the gateway beside the factory (-z, the
 * real south) to the river (+z, the real north), y up from the garden.
 *
 * The tomb is drawn at about 0.6 of its size so its rooms can be walked, the
 * plinth, terrace and buildings round it at about half, and the garden
 * shortened most of all.
 */

export type Point = readonly [number, number, number];

export const ORIGIN = { x: 0, y: YARD_HEIGHT, z: 110 };
export const toWorld = ([x, y, z]: Point): [number, number, number] => [x + ORIGIN.x, y + ORIGIN.y, z + ORIGIN.z];

/* ------------------------------------------------------------------------------------------ */
/* Levels                                                                                     */
/* ------------------------------------------------------------------------------------------ */

/** The riverside terrace, a step up from the garden. */
export const TERRACE = { y: 1, x: 60, z: [-32, 34] as Span };
/** The tomb's floor: the top of its plinth. Everything in `tomb` is measured from here. */
export const FLOOR = 4.4;
export const PLINTH = { half: 25, height: FLOOR - TERRACE.y };

/** The river: its bank, its bed and the water over it, and the far bank. */
export const RIVER = { bank: -3, bed: -4.2, water: -3.4, from: 39.5, far: 62, up: 66 };

/* ------------------------------------------------------------------------------------------ */
/* The tomb, from its floor and its middle                                                    */
/* ------------------------------------------------------------------------------------------ */

export const TOMB = {
  half: 17,
  /** Where the corners are cut off: along each face from the corner. */
  chamfer: 4.8,
  /** The octagonal hall in the middle, across its flat sides. */
  centre: 5,
};
export const CORNER_FROM = TOMB.half - TOMB.chamfer;

/** The storeys: ground rooms, a floor, upper rooms, the roof. */
export const STOREY = { ground: 4, upper: 4.5, spring: 7.9, roofUnder: 9.9, roof: 10.4, parapet: 11.5 };

/** The rooms of one quarter, drawn for the +z side and turned for the others. */
export const ROOMS = {
  /** The room on each axis, behind the great arch of its face. */
  axial: { x: [-2.6, 2.6] as Span, z: [6.2, 10.6] as Span },
  /** The arch from the hall into it. */
  arch: { x: [-1.4, 1.4] as Span, z: [TOMB.centre, 6.2] as Span },
  /** The wall between it and the great arch, with the door on the entrance side. */
  back: { x: [-1.1, 1.1] as Span, z: [10.6, 11.4] as Span },
  /** The great arch itself, the iwan, open to the outside. */
  iwan: { x: [-3.2, 3.2] as Span, z: [11.4, TOMB.half] as Span },
  /** The corner rooms, octagonal in the building and square here. */
  corner: [6.6, CORNER_FROM] as Span,
  /** Passages from each axial room to the corner rooms either side of it. */
  passage: { x: [2.6, 6.6] as Span, z: [8, 9.4] as Span },
};

/** The stairs in each corner room: one up to the upper rooms along its outer side, one on to the roof along the next. */
export const STAIRS = {
  /** The strip each flight takes, along the room's outer edge. */
  strip: [11, CORNER_FROM] as Span,
  /** Where each flight runs along it: the first from a landing at the room's inner edge, the second on into the wall beyond the room. */
  first: [7.2, 11] as Span,
  second: [3.4, 11] as Span,
  steps: [12, 20] as const,
};

/** The lower tomb chamber in the plinth, and the stair down to it from the entrance room. */
export const CRYPT = { half: 4, floor: -3.1, ceiling: -0.3 };
export const CRYPT_STAIR = { x: [-0.6, 0.6] as Span, from: -9.6, to: -6.2, steps: 9 };

/** The dome: the drum, the hollow inside it over the inner dome, and the deck across it. */
export const DRUM = { inner: 4.8, outer: 5.8, top: 17.5, door: 2.1 };
export const DECK = 10.6;

/** The minarets at the plinth's corners, each with a stair winding up inside it. */
export const MINARET = {
  at: 22.2,
  shaft: 1.6,
  wall: 2,
  balcony: 3.2,
  newel: 0.25,
  /** Low steps, so the next but one is still within a stride on the tight turn. */
  rise: 0.2,
  perTurn: 16,
  balconies: [7.2, 14.4],
  top: 21,
};

/* ------------------------------------------------------------------------------------------ */
/* The complex                                                                                */
/* ------------------------------------------------------------------------------------------ */

/** The great gateway, the Darwaza-i Rauza, between the factory and the garden. */
export const GATE = { x: 12, z: [-108, -92] as Span, roof: 11.5, hall: 4.2 };
/** Its stair, up through the mass beside the outer arch to the roof. */
export const GATE_STAIR = { x: [6.2, 7.6] as Span, from: -106.4, to: -95, steps: 38 };

/** The garden: walls, the cross of channels and the raised tank where they meet. */
export const GARDEN = { x: 60, z: [-92, TERRACE.z[0]] as Span };
export const TANK = { z: -62, half: 6, top: 0.6 };

/** The mosque on the west (+x) of the tomb, and its twin on the east. */
export const MOSQUE = { x: [40, 52] as Span, z: [-14, 14] as Span, roof: 8 };

/** The rooms under the riverside terrace: a corridor and 22 cells along it. */
export const CELLS = { x: [-40, 40] as Span, corridor: [26.5, 29] as Span, door: [29, 29.4] as Span, cells: [29.4, 33.6] as Span, count: 22 };
/** The river wall, the breach into the last cell, and the stair down beside it. */
export const RIVER_WALL: Span = [33.6, 35.8];
export const BREACH = { x: [37.4, 39] as Span, top: -1 };
export const GHAT = { x: [44, 46.5] as Span, from: 21.6, to: 33.6, steps: 14 };

/** The moonlight garden across the river, its octagonal pool, and the dark stones of the story. */
export const MEHTAB = { z: RIVER.up, pool: { z: 78, radius: 7 }, stones: { z: 98, half: 10 } };

/** The ground, in the complex's coordinates. Dug out under the riverside rooms and the stair beside them. */
export function groundAt(x: number, z: number): number {
  if (z > RIVER.up) return 0;
  if (z > RIVER.far) return RIVER.bank * (1 - (z - RIVER.far) / (RIVER.up - RIVER.far));
  // The river's bed, shelving gently from each bank
  if (z > RIVER.from) return Math.max(RIVER.bed, RIVER.bank - Math.min(z - RIVER.from, RIVER.far - z) * 0.35);
  if (z > TERRACE.z[1]) return RIVER.bank;
  if (Math.abs(x) <= 43 && z > 23) return RIVER.bank;
  if (x >= GHAT.x[0] && x <= GHAT.x[1] && z > 22) return RIVER.bank;
  if (Math.abs(x) <= TERRACE.x && z >= TERRACE.z[0]) return TERRACE.y;
  return 0;
}

/* ------------------------------------------------------------------------------------------ */
/* Places to stand                                                                            */
/* ------------------------------------------------------------------------------------------ */

const up = (y: number) => FLOOR + y;
/** The minaret at +x, -z: a balcony and the top, on the side away from the tomb. */
const out = (r: number) => MINARET.at + r * Math.SQRT1_2;
/** The top of a step of the stair down to the crypt, from the tomb's floor. */
export const cryptStep = (k: number) => (CRYPT.floor * (k + 1)) / CRYPT_STAIR.steps;

/** A spot in every space, on its floor: the tests check each has ground and room to stand. */
export const SPOTS: Record<string, Point> = {
  approach: [0, 0, -114],
  gate: [0, 0, -100],
  'gate-roof': [2, GATE.roof, -100],
  garden: [24, 0, -80],
  tank: [-4, 0, TANK.z - 8.2],
  terrace: [-20, TERRACE.y, -29],
  plinth: [-14, FLOOR, -22],
  entrance: [0, FLOOR, -14],
  'entrance-room': [1.8, FLOOR, -8],
  chamber: [0, FLOOR, -4.3],
  cenotaphs: [-1.7, FLOOR, 1.6],
  rooms: [8.4, FLOOR, 7.6],
  'upper-rooms': [0, up(STOREY.upper), 8.4],
  'tomb-stairs': [11.6, up(STOREY.upper), 11.6],
  roof: [0, up(STOREY.roof), -13.5],
  'dome-hatch': [0, up(STOREY.roof), -6.6],
  'dome-void': [1.5, up(DECK), 1.5],
  'crypt-stair': [0, up(cryptStep(5)), -7.5],
  crypt: [-2, up(CRYPT.floor), 1.5],
  minaret: [out(2.6), up(MINARET.balconies[0]), -out(2.6)],
  'minaret-top': [out(2.6), up(MINARET.top), -out(2.6)],
  mosque: [46, TERRACE.y, 0],
  jawab: [-46, TERRACE.y, 0],
  cells: [0.3, RIVER.bank, 27.75],
  'cells-breach': [38.2, RIVER.bank, 31.5],
  ghat: [45.25, RIVER.bank, 37.6],
  ford: [10, RIVER.bed, 58],
  mehtab: [0, 0, MEHTAB.pool.z - 10],
  'black-taj': [14.5, 0, MEHTAB.stones.z],
};

export interface PlaqueSpot {
  space: string;
  at: Point;
  yaw: number;
}

/** Each space's plaque, on a post of its own beside it. */
export const PLAQUES: readonly PlaqueSpot[] = [
  { space: 'gate', at: [-5.5, 0, -112], yaw: Math.PI },
  { space: 'gate-roof', at: [-2, GATE.roof, -98], yaw: 0 },
  { space: 'garden', at: [-4.5, 0, -89], yaw: Math.PI },
  { space: 'tank', at: [-7, 0, TANK.z - 8.2], yaw: Math.PI },
  { space: 'plinth', at: [-5, TERRACE.y, -34.8 + 3.6], yaw: Math.PI },
  { space: 'entrance', at: [-2.2, FLOOR, -15.5], yaw: Math.PI },
  { space: 'crypt-stair', at: [-1.8, FLOOR, -9.6], yaw: Math.PI },
  { space: 'chamber', at: [-3.8, FLOOR, -4.2], yaw: Math.PI },
  { space: 'cenotaphs', at: [-2.3, FLOOR, 0.6], yaw: -Math.PI / 2 },
  { space: 'rooms', at: [7.4, FLOOR, 10.8], yaw: Math.PI },
  { space: 'tomb-stairs', at: [7.4, FLOOR, 7.4], yaw: Math.PI },
  { space: 'upper-rooms', at: [-1.8, up(STOREY.upper), 9.8], yaw: Math.PI },
  { space: 'roof', at: [2.4, up(STOREY.roof), -12.8], yaw: Math.PI },
  { space: 'dome-hatch', at: [2.4, up(STOREY.roof), -7.2], yaw: Math.PI },
  { space: 'dome-void', at: [-1.6, up(DECK), -1.6], yaw: Math.PI },
  { space: 'crypt', at: [2.6, up(CRYPT.floor), -3], yaw: Math.PI },
  { space: 'minaret', at: [MINARET.at - 2.6, FLOOR, -MINARET.at + 2.6], yaw: Math.PI },
  { space: 'mosque', at: [37.6, TERRACE.y, 2.4], yaw: -Math.PI / 2 },
  { space: 'jawab', at: [-37.6, TERRACE.y, 2.4], yaw: Math.PI / 2 },
  { space: 'cells', at: [-2, RIVER.bank, 27.75], yaw: 0 },
  { space: 'cells-breach', at: [36.9, RIVER.bank, 37], yaw: Math.PI },
  { space: 'ghat', at: [42.4, TERRACE.y, 19], yaw: 0 },
  { space: 'ford', at: [3, RIVER.bank, 37.2], yaw: 0 },
  { space: 'mehtab', at: [-4, 0, MEHTAB.pool.z - 10], yaw: 0 },
  { space: 'black-taj', at: [12, 0, MEHTAB.stones.z - 3], yaw: 0 },
];
