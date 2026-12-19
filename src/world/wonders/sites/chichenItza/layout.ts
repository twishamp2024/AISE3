import { hashPoint } from '@/art/random';
import { smoothstep } from '@/lib/math';
import { rect, type Rect, type Room, type Span } from '../../carve';

/*
 * Where everything at Chichén Itzá stands, in metres above the plaza (the
 * site adds the yard's height). North is -z: the factory lands at the north
 * edge of the Great Platform, facing south towards El Castillo. The Sacred
 * Cenote is up the causeway to the north, the ball court to the west, the
 * Temple of the Warriors to the east, and the Osario and the Caracol to the
 * south. Distances are much shorter than at the real site.
 */

export type Point = [number, number, number];
export type XZ = [number, number];

/** Steps everywhere are a quarter of a metre high: low enough to climb without stalling. */
export const RISE = 0.25;
export const TREAD = 0.3;

/* El Castillo: nine terraces, a stairway of 91 steps up each side and the temple on top. */
export const CASTILLO = {
  at: [0, 60] as XZ,
  half: 27.5,
  layers: 9,
  steps: 91,
  stairWidth: 8,
  topHalf: 9.75,
};
export const CASTILLO_TOP = CASTILLO.steps * RISE;
export const CASTILLO_LAYER = CASTILLO_TOP / CASTILLO.layers;
/** Each terrace is set in this far, so the top one is the platform the stairways reach. */
export const CASTILLO_INSET = (CASTILLO.half - CASTILLO.topHalf) / (CASTILLO.layers - 1);
/** How far a stairway's foot reaches from the middle. */
export const CASTILLO_FOOT = CASTILLO.topHalf + CASTILLO.steps * TREAD;

/** Inside, in El Castillo's own frame (its middle at 0, 0): the tunnel, the inner stair and the inner temple. */
export const INNER = {
  /** The tunnel from the foot of the north face, beside the stairway. */
  tunnel: rect([-6.2, -4.6], [-CASTILLO.half, -24]),
  /** The stair up the inner pyramid's face, in a channel of its own. */
  stair: { x: [-6.2, -4.6] as Span, from: -24, steps: 56 },
  /** Level floor under a higher ceiling before the first step, so nobody's head meets the tunnel's roof as they start up. */
  landing: 1.4,
  /** Enough for the climber's lift as they step up, over the steps behind them as well as the one they stand on. */
  headroom: 3,
  floor: 14,
  /** The block of fill the inner temple is cut out of: two terraces high. */
  core: rect([-7, 5], [-7.2, 6]),
  coreLayers: [5, 7] as Span,
};
/** The top of the inner stair's channel: the top of the terrace its headroom ends in. */
export const INNER_CHANNEL_TOP = CASTILLO_LAYER * INNER.coreLayers[1];

export const innerRooms = (): Room[] => {
  const y = INNER.floor;
  return [
    { rect: rect([-6.2, 4.5], [-7.2, -2.2]), y: [y, y + 2.8] },
    { rect: rect([-1.2, 1.2], [-2.3, -1.5]), y: [y, y + 2.4] },
    { rect: rect([-4, 4], [-1.6, 1.6]), y: [y, y + 2.8] },
    { rect: rect([-0.8, 0.8], [1.5, 2.3]), y: [y, y + 2.3] },
    { rect: rect([-3, 3], [2.2, 5.2]), y: [y, y + 2.8] },
  ];
};

/** The temple on top, in its own frame: a vestibule behind the north doorways, the sanctuary, and the gallery round it. */
export const UPPER = {
  half: 6.5,
  room: 3.4,
  door: 2.4,
  roof: 0.8,
};
export const upperRooms = (): Room[] => {
  const [y, room, door] = [CASTILLO_TOP, UPPER.room, UPPER.door];
  const tall = (r: Rect): Room => ({ rect: r, y: [y, y + room] });
  const low = (r: Rect): Room => ({ rect: r, y: [y, y + door] });
  return [
    tall(rect([-5.5, 5.5], [-5.5, -2.6])),
    low(rect([-3.6, 3.6], [-6.6, -5.4])),
    low(rect([-1, 1], [-2.7, -1.5])),
    tall(rect([-3.2, 3.2], [-1.6, 3.2])),
    tall(rect([-5.5, -4.2], [-1.6, 5.5])),
    tall(rect([4.2, 5.5], [-1.6, 5.5])),
    tall(rect([-5.5, 5.5], [4.2, 5.5])),
    low(rect([-6.6, -5.4], [-1, 1])),
    low(rect([5.4, 6.6], [-1, 1])),
    low(rect([-1, 1], [5.4, 6.6])),
  ];
};

/* The Great Platform's smaller monuments. */
export const VENUS = { at: [20, 10] as XZ, half: 5, height: 1.75 };
export const EAGLES = { at: [-6, 16] as XZ, half: 4, height: 1.75 };
export const TZOMPANTLI = { x: [-40, -18] as Span, z: [2, 10] as Span, height: 1.75, stair: [-31, -27] as Span };

/* The Great Ball Court: the alley between two long walls, with temples at the ends and on the east wall. */
export const BALL = {
  alley: rect([-77, -59], [-12, 62]),
  west: rect([-85, -77], [-12, 62]),
  east: rect([-59, -51], [-12, 62]),
  wall: 7.5,
  bench: { height: 1.2, depth: 1.6 },
  ring: { y: 6, z: 25 },
};
/** The Upper Temple of the Jaguars, on the south end of the east wall, and its stair up the wall's end. */
export const JAGUAR = {
  outline: rect([-57.4, -51.4], [40, 52]),
  stair: { x: -55, width: 4, foot: BALL.east.z[1] + (BALL.wall / RISE) * TREAD },
};
export const jaguarRooms = (): Room[] => {
  const y = BALL.wall;
  return [
    { rect: rect([-57.5, -56.8], [42.4, 49.6]), y: [y, y + 2.6] },
    { rect: rect([-56.8, -54.8], [41, 51]), y: [y, y + 3.4] },
    { rect: rect([-54.9, -54.1], [45, 47]), y: [y, y + 2.4] },
    { rect: rect([-54.2, -52], [41.5, 50.5]), y: [y, y + 3.4] },
  ];
};
export const LOWER_JAGUAR = { outline: rect([-51, -45], [44, 52]), room: rect([-50.4, -44.9], [44.6, 51.4]), height: 3.6 };
export const NORTH_TEMPLE = { platform: rect([-74, -62], [-30, -21]), height: 2, outline: rect([-72, -64], [-29, -23]), room: rect([-71.4, -64.6], [-28.4, -24.6]) };
export const SOUTH_TEMPLE = { platform: rect([-76, -60], [68, 78]), height: 2 };

/* The causeway north to the Sacred Cenote. */
export const SACBE = { x: [16, 24] as Span, z: [-78, 2.6] as Span, height: 0.3 };
export const CENOTE = { at: [20, -100] as XZ, radius: 22, floor: -20, water: -14 };
export const CENOTE_PLATFORM = { x: [15, 25] as Span, z: [-84, -76] as Span, height: 0.6 };

/* The Temple of the Warriors, its colonnade, the buried Temple of the Chac Mool and the Thousand Columns. */
export const WARRIORS = {
  at: [92, 44] as XZ,
  half: 16,
  layers: 4,
  layer: 2.5,
  inset: 1.25,
  stairWidth: 8,
  base: 0.25,
};
export const WARRIORS_TOP = WARRIORS.layers * WARRIORS.layer;
export const WARRIORS_STEPS = (WARRIORS_TOP - WARRIORS.base) / RISE;
export const WARRIORS_TOP_HALF = WARRIORS.half - (WARRIORS.layers - 1) * WARRIORS.inset;
export const WARRIORS_FOOT = WARRIORS.at[0] - WARRIORS_TOP_HALF - WARRIORS_STEPS * TREAD;
export const WARRIOR_TEMPLE = { outline: rect([83, 101], [36, 52]), hall: rect([84, 100], [37, 51]), wall: 3.6, door: rect([82.9, 84.1], [41.6, 46.4]) };
export const COLONNADE = { platform: rect([56, 76], [26, 62]), xs: [58.5, 62, 65.5], zs: [27, 30.4, 33.8, 37.2, 50.8, 54.2, 57.6, 61] };
export const THOUSAND = { xs: Array.from({ length: 15 }, (_, i) => 66 + i * 3), zs: [66, 69, 72, 75, 78] };
/** The buried temple, entered by a tunnel in the north face and ten steps up. */
export const BURIED = {
  tunnel: rect([90, 91.8], [27.4, 34]),
  core: rect([84, 100], [34, 52]),
  floor: 2.5,
  stairFrom: 35,
};
export const buriedRooms = (): Room[] => {
  const steps = BURIED.floor / RISE;
  const rooms: Room[] = Array.from({ length: steps }, (_, k): Room => ({
    rect: rect([90, 91.8], [BURIED.stairFrom + k * TREAD, BURIED.stairFrom + (k + 1) * TREAD]),
    y: [(k + 1) * RISE, (k + 1) * RISE + 3],
  }));
  const y = BURIED.floor;
  return [
    { rect: rect([90, 91.8], [BURIED.tunnel.z[1], BURIED.stairFrom]), y: [0, 3.2] },
    ...rooms,
    { rect: rect([85, 99], [38, 44]), y: [y, y + 3.3] },
    { rect: rect([91, 93], [43.9, 44.7]), y: [y, y + 2.4] },
    { rect: rect([86, 98], [44.6, 50]), y: [y, y + 3.3] },
  ];
};

/* The Osario: a smaller El Castillo over a shaft that drops to a cave. */
export const OSARIO = {
  at: [0, 140] as XZ,
  half: 12,
  layers: 5,
  layer: 2,
  inset: 1.2,
  stairWidth: 5,
};
export const OSARIO_TOP = OSARIO.layers * OSARIO.layer;
export const OSARIO_STEPS = OSARIO_TOP / RISE;
export const OSARIO_TEMPLE = { half: 4.5, room: 3, door: 2.4 };
/** The shaft from the sanctuary floor down to the cave. */
export const SHAFT = rect([-0.7, 0.7], [141.2, 142.6]);
export const CAVE = { rect: rect([-6, 6], [135, 147]), floor: -8, roof: -4.5 };
/** The rock the cave is in, and the made-up stair up out of it to the south. */
export const UNDER = { outline: rect([-8.5, 11], [132.5, 159]), bottom: -8.6, lowered: rect([-6.5, 9], [134.5, 157]) };
export const CAVE_STAIR = { x: [7, 8.6] as Span, from: 147, steps: 32 };

export const osarioRooms = (): Room[] => {
  const { x, from, steps } = CAVE_STAIR;
  const floor = CAVE.floor;
  return [
    { rect: CAVE.rect, y: [floor, CAVE.roof] },
    { rect: rect([5.5, x[1]], [144.6, from]), y: [floor, CAVE.roof - 0.5] },
    { rect: SHAFT, y: [CAVE.roof - 0.1, 0.01] },
    ...Array.from({ length: steps }, (_, k): Room => ({
      rect: rect(x, [from + k * TREAD, from + (k + 1) * TREAD]),
      y: [floor + (k + 1) * RISE, floor + (k + 1) * RISE + 3],
    })),
  ];
};

/* The Caracol: a round tower on two platforms, with passages round a spiral stair. */
export const CARACOL = {
  at: [70, 140] as XZ,
  lower: { rect: rect([52, 88], [124, 156]), top: 2.4 },
  upper: { rect: rect([60, 80], [130, 150]), top: 4.8 },
  /** Steps up to the platforms, a little higher than elsewhere: there are only eight of them. */
  rise: 0.3,
  tread: 0.4,
  /** Radii of the core round the stair, the inner wall and the outer wall. */
  newel: 0.3,
  shaft: 1.7,
  core: 2.4,
  inner: [3.8, 4.5] as Span,
  outer: [5.9, 6.6] as Span,
  roof: 10.3,
  chamber: [3, 3.6] as Span,
  chamberTop: 13.3,
  perTurn: 16,
  /** The stair's door, facing west into the inner passage. */
  stairDoor: Math.PI,
};
export const CARACOL_STEPS = 28;
export const CARACOL_RISE = (CARACOL.roof - CARACOL.upper.top) / CARACOL_STEPS;
export const caracolStepAngle = (k: number) => CARACOL.stairDoor + ((k + 1) * Math.PI * 2) / CARACOL.perTurn;

/* The ground: level everywhere people walk, with the cenote's pit and the Osario's cave cut into it. */
const CORE = { minX: -95, maxX: 115, minZ: -130, maxZ: 166 };

export function groundAt(x: number, z: number): number {
  const [cx, cz] = CENOTE.at;
  const fromCenote = Math.hypot(x - cx, z - cz);
  if (fromCenote < CENOTE.radius) return CENOTE.floor * smoothstep(CENOTE.radius, CENOTE.radius - 1.5, fromCenote);
  const { lowered } = UNDER;
  if (x > lowered.x[0] && x < lowered.x[1] && z > lowered.z[0] && z < lowered.z[1]) return UNDER.bottom - 0.4;
  const outside = Math.max(CORE.minX - x, x - CORE.maxX, CORE.minZ - z, z - CORE.maxZ, 0);
  const roll = Math.sin(x * 0.05) * Math.cos(z * 0.04) * 0.8 + hashPoint(Math.round(x / 8), 0, Math.round(z / 8), 5) * 0.3;
  return roll * smoothstep(2, 12, outside);
}

/** Inside, out of the weather: the tunnels, temples and cave. */
export const INDOORS: Room[] = [
  { rect: rect([-6.2, 5], [32.4, 66]), y: [-0.5, INNER_CHANNEL_TOP] },
  { rect: rect([-UPPER.half, UPPER.half], [60 - UPPER.half, 60 + UPPER.half]), y: [CASTILLO_TOP - 0.5, CASTILLO_TOP + UPPER.room] },
  { rect: JAGUAR.outline, y: [BALL.wall - 0.5, BALL.wall + 3.4] },
  { rect: LOWER_JAGUAR.outline, y: [-0.5, LOWER_JAGUAR.height] },
  { rect: NORTH_TEMPLE.outline, y: [NORTH_TEMPLE.height - 0.5, NORTH_TEMPLE.height + 3.2] },
  { rect: rect([84, 100], [27.4, 52]), y: [-0.5, 6] },
  { rect: rect([-4.5, 4.5], [135.5, 144.5]), y: [OSARIO_TOP - 0.5, OSARIO_TOP + 3] },
  { rect: UNDER.outline, y: [CAVE.floor - 0.5, -0.3] },
  { rect: rect([63.4, 76.6], [133.4, 146.6]), y: [CARACOL.upper.top - 0.5, CARACOL.chamberTop] },
];

/* Where to stand in each space, and where its plaque is. */
const onStep = (k: number) => (k + 1) * RISE;
const stairAngle = caracolStepAngle(8);

export const SPOTS: Record<string, Point> = {
  plaza: [0, 0, 4],
  kukulcan: [8, 0, 21],
  castillo: [0, onStep(45), 60 - CASTILLO_FOOT + 45.5 * TREAD],
  'castillo-temple': [0, CASTILLO_TOP, 56],
  gallery: [4.85, CASTILLO_TOP, 62],
  tunnel: [-5.4, 0, 34],
  'inner-temple': [-2, INNER.floor, 60],
  throne: [-2, INNER.floor, 63],
  venus: [20, VENUS.height, 10],
  eagles: [-6, EAGLES.height, 16],
  tzompantli: [-34, TZOMPANTLI.height, 6],
  'ball-court': [-68, 0, 25],
  'north-temple': [-70, NORTH_TEMPLE.height, -26.5],
  'jaguar-temple': [-55.8, BALL.wall, 43],
  'lower-jaguar': [-48, 0, 48],
  sacbe: [20, SACBE.height, -40],
  cenote: [20, SACBE.height, -74],
  maidens: [20, CENOTE_PLATFORM.height, -81],
  warriors: [89.5, WARRIORS_TOP, 44],
  colonnade: [60.25, WARRIORS.base, 32],
  'chac-mool-temple': [91, BURIED.floor, 41.5],
  thousand: [67.5, 0, 70.5],
  osario: [0, OSARIO_TOP, 138],
  'osario-cave': [-3, CAVE.floor, 140],
  'osario-stair': [7.8, CAVE.floor + onStep(16), CAVE_STAIR.from + 16.5 * TREAD],
  caracol: [54, CARACOL.lower.top, 140],
  'caracol-passages': [64.8, CARACOL.upper.top, 140],
  'caracol-stair': [70 + Math.cos(stairAngle), CARACOL.upper.top + 9 * CARACOL_RISE, 140 + Math.sin(stairAngle)],
  'caracol-top': [72.4, CARACOL.roof, 140],
};

/** Each plaque: which space, where its post stands and which way it faces (0 faces +z, south). */
export const PLAQUES: { space: string; at: Point; yaw: number }[] = [
  { space: 'plaza', at: [4, 0, 2], yaw: Math.PI },
  { space: 'kukulcan', at: [8, 0, 18.5], yaw: Math.PI },
  { space: 'castillo', at: [-9, 0, 21], yaw: Math.PI },
  { space: 'castillo-temple', at: [-5, CASTILLO_TOP, 51.6], yaw: Math.PI },
  { space: 'gallery', at: [7.8, CASTILLO_TOP, 57.5], yaw: Math.PI / 2 },
  { space: 'tunnel', at: [-8, 0, 30.5], yaw: Math.PI },
  { space: 'inner-temple', at: [1, INNER.floor, 53.25], yaw: 0 },
  { space: 'throne', at: [2.3, INNER.floor, 62.7], yaw: -Math.PI / 2 },
  { space: 'venus', at: [14.5, 0, 3.5], yaw: Math.PI },
  { space: 'eagles', at: [-12, 0, 11], yaw: Math.PI },
  { space: 'tzompantli', at: [-24, 0, 0.5], yaw: Math.PI },
  { space: 'ball-court', at: [-62, 0, -14], yaw: Math.PI },
  { space: 'north-temple', at: [-73, NORTH_TEMPLE.height, -22], yaw: 0 },
  { space: 'jaguar-temple', at: [-55, BALL.wall, 56], yaw: 0 },
  { space: 'lower-jaguar', at: [-43, 0, 43], yaw: Math.PI / 2 },
  { space: 'sacbe', at: [25.5, 0, -40], yaw: -Math.PI / 2 },
  { space: 'cenote', at: [25.5, 0, -72], yaw: -Math.PI / 2 },
  { space: 'maidens', at: [23, CENOTE_PLATFORM.height, -80], yaw: 0 },
  { space: 'warriors', at: [82, WARRIORS_TOP, 38], yaw: -Math.PI / 2 },
  { space: 'colonnade', at: [56.6, WARRIORS.base, 44], yaw: -Math.PI / 2 },
  { space: 'chac-mool-temple', at: [94, 0, 26.5], yaw: Math.PI },
  { space: 'thousand', at: [63.5, 0, 66], yaw: -Math.PI / 2 },
  { space: 'osario', at: [-3.2, OSARIO_TOP, 134.8], yaw: Math.PI },
  { space: 'osario-cave', at: [-5, CAVE.floor, 136], yaw: 0 },
  { space: 'osario-stair', at: [10.5, 0, 158.5], yaw: -Math.PI / 2 },
  { space: 'caracol', at: [46.5, 0, 132], yaw: -Math.PI / 2 },
  { space: 'caracol-passages', at: [62, CARACOL.upper.top, 136], yaw: -Math.PI / 2 },
  { space: 'caracol-stair', at: [62, CARACOL.upper.top, 144], yaw: -Math.PI / 2 },
  { space: 'caracol-top', at: [75, CARACOL.roof, 140], yaw: -Math.PI / 2 },
];
