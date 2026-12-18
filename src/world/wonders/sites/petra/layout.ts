import { hashPoint } from '@/art/random';
import { clamp, smoothstep } from '@/lib/math';
import { rect, type Rect, type Span } from '../../carve';

/*
 * Where everything at Petra is, in world coordinates with heights above the
 * factory's yard. The factory lands in the square before the Treasury, which
 * faces it from the south (+z). The Siq runs off to the west (-x) to its mouth,
 * the dam and the flood tunnel. The Outer Siq leaves to the east, past the
 * Street of Facades to the theatre and the valley of the city, with the Royal
 * Tombs on its eastern cliff. Rock-cut stairs climb to the High Place of
 * Sacrifice above the Outer Siq and to the Monastery on the heights to the west
 * of the valley.
 */

export type Point = readonly [number, number, number];
export type XZ = readonly [number, number];

/** How high the sandstone stands above the valley floors, and the heights the stairs climb to. */
export const CLIFF = 28;
export const HEIGHTS = 28;

/** The open square in front of the Treasury, where the factory lands. */
export const SQUARE = rect([-24, 24], [-32, 26]);

/** The Treasury: its front, its rooms, the imagined stair to its upper storey and the excavated tombs beneath the square. */
export const TREASURY = {
  face: 30,
  notch: rect([-15, 15], [25, 60]),
  mass: { rect: rect([-17, 17], [30, 61]), y: [-4.6, 27] as Span },
  porch: { rect: rect([-7.5, 7.5], [30, 33.5]), y: [0.9, 10.35] as Span },
  door: { rect: rect([-1.6, 1.6], [33.5, 35]), y: [1.5, 6.3] as Span },
  chamber: { rect: rect([-5, 5], [35, 45]), y: [1.5, 8.5] as Span },
  recesses: [rect([-2, 2], [45, 48.5]), rect([-8.5, -5], [38.5, 41.5]), rect([5, 8.5], [38.5, 41.5])],
  recessTop: 5.4,
  sideDoors: [rect([-8.5, -7.5], [31.6, 33.2]), rect([7.5, 8.5], [31.6, 33.2])],
  sideDoorTop: 3.6,
  sides: [rect([-12.6, -8.5], [31.2, 37]), rect([8.5, 12.6], [31.2, 37])],
  sideTop: 4.5,
  /** The ledge the upper storey stands on, and the recess the tholos stands in. */
  upper: 14.2,
  ledge: rect([-10, 10], [28.2, 30]),
  recess: { rect: rect([-5, 5], [30, 34]), y: [14.2, 21] as Span },
  /** The stair cut up through the rock from the right-hand side room: imagined. */
  stair: { x: [-14.4, -12.6] as Span, from: 37, steps: 44, tread: 0.42, headroom: 2.8 },
  landing: rect([-14.4, -6.2], [55.48, 57.5]),
  passage: rect([-8, -6.2], [30, 57.5]),
  passageTop: 16.8,
  /** The excavation in front of the Treasury, down to the tombs cut below the old ground. */
  pit: rect([5, 15], [18, 28.2]),
  pitFloor: -3.9,
  lining: 1.5,
  pitStair: { x: [6.5, 8] as Span, from: 19.5, steps: 13, tread: 0.55 },
  front: rect([5, 15], [28.2, 30]),
  tombDoor: { rect: rect([9.2, 10.8], [28.2, 31.2]), y: [-3.9, -1.7] as Span },
  tomb: { rect: rect([7.4, 13.2], [31.2, 36.2]), y: [-3.9, -1.4] as Span },
  loculi: [rect([6.6, 7.4], [32, 33.4]), rect([6.6, 7.4], [34, 35.4]), rect([13.2, 14], [32, 33.4]), rect([13.2, 14], [34, 35.4]), rect([9.4, 11.2], [36.2, 37])],
  loculusY: [-3.1, -2.3] as Span,
} as const;

/** Height of the imagined stair's step k, from the side room's floor to the ledge. */
export const treasuryStep = (k: number) => TREASURY.porch.y[0] + ((TREASURY.upper - TREASURY.porch.y[0]) * (k + 1)) / TREASURY.stair.steps;

/** The Siq: the gorge's middle line, with its half-width at each bend, from the square out to its mouth. */
export const SIQ: readonly { at: XZ; half: number }[] = [
  { at: [-24, 12], half: 3.2 },
  { at: [-40, -2], half: 2.4 },
  { at: [-54, -8], half: 2.6 },
  { at: [-70, 0], half: 2.2 },
  { at: [-86, -8], half: 2.8 },
  { at: [-102, -2], half: 2.4 },
  { at: [-118, -8], half: 3 },
];
/** How thick the Siq's walls are drawn, standing in front of the cliff. */
export const SIQ_WALL = 4.5;
/** Bab as-Siq, outside the Siq's mouth, with the dam and the tunnel that took the floods away. */
export const MOUTH = { at: [-128, -8] as XZ, radius: 9 };
export const TUNNEL = { rect: rect([-129.3, -126.7], [-37, -15]), mass: rect([-134, -122], [-35, -17]), top: 3.4 };
export const WADI: readonly XZ[] = [[-128, -36], [-134, -52], [-130, -66]];

/** The Outer Siq, from the square to the Street of Facades. */
export const OUTER: readonly XZ[] = [[22, 4], [44, -2], [60, 8], [70, 28]];
export const FACADES = rect([58, 84], [24, 72]);
export const WEST_ROW = rect([47, 58], [28, 62]);
export const EAST_ROW = rect([84, 95], [26, 64]);
/** The valley of the city, with the Royal Tombs cut into its eastern cliff. */
export const VALLEY = rect([62, 120], [66, 174]);
export const ROYAL = rect([120, 138], [86, 170]);

/** The theatre, its cavea cut into the hillside west of the valley and facing east. */
export const THEATRE = { at: [64, 98] as XZ, orchestra: 7, rows: 20, tread: 0.8, rise: 0.4, rim: 2 };
export const theatreRowTop = (row: number) => THEATRE.rise * (row + 1);
export const THEATRE_OUTER = THEATRE.orchestra + THEATRE.rows * THEATRE.tread;

/** The Urn Tomb's terrace over its vaults, the stair up to it, and the hall behind its front. */
export const URN = {
  terrace: rect([106, 120], [90, 110]),
  top: 6,
  vaults: [rect([107.2, 119], [96, 99.6]), rect([107.2, 119], [101, 104.6])],
  vaultDoors: [rect([106, 107.2], [97.2, 98.4]), rect([106, 107.2], [102.2, 103.4])],
  vaultTop: 3.2,
  stair: { x: 98, z: [90, 93] as Span, steps: 20, tread: 0.4 },
  door: rect([120, 121.6], [99, 101]),
  hall: rect([121.6, 131.6], [95, 105]),
  apse: rect([131.6, 133.4], [98.6, 101.4]),
  loculi: [rect([131.6, 132.6], [96, 97.6]), rect([131.6, 132.6], [102.4, 104])],
};

/** The stairs to the heights: straight flights, each step a fixed rise, cut into a gully. */
export const STAIR_RISE = HEIGHTS / 94;
export const STAIR_TREAD = 0.5;
export const HIGH_STAIR = { x: [42, 46] as Span, from: -6, steps: 94 };
export const HIGH_PLACE = rect([28, 60], [-86, -54]);
export const MONASTERY_STAIR = { z: [148, 153] as Span, from: 61, steps: 94 };
export const MONASTERY_PLATEAU = rect([-28, 14], [126, 178]);
/** The Monastery's front, facing east across its plaza, and its hall and niche in its own frame (front at z = 0, rock behind). */
export const MONASTERY = {
  front: [-16, 152] as XZ,
  width: 26,
  depth: 22,
  height: 26,
  door: rect([-1.8, 1.8], [0, 1.6]),
  hall: rect([-6, 6], [1.6, 12.6]),
  niche: rect([-2.5, 2.5], [12.6, 15]),
  floor: 1.2,
  nicheFloor: 2.4,
};

/** The mountain where Aaron is said to be buried, seen from the High Place. */
export const HOR = { at: [30, -192] as XZ, radius: 40, height: 58 };

/* The ground: a valley floor wherever the rock has been cut back or worn away, cliffs everywhere else. */

interface Opening {
  /** How far a point is outside the opening; zero or less inside. */
  outside: (x: number, z: number) => number;
  /** How high the floor is inside. */
  level: (x: number, z: number) => number;
  /** Over how many metres the rock rises from its edge. */
  steep: number;
}

const inRect = ({ x, z }: Rect) => (px: number, pz: number) => {
  const dx = Math.max(x[0] - px, px - x[1]);
  const dz = Math.max(z[0] - pz, pz - z[1]);
  return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz);
};

/** Distance from a polyline less its half-width there. */
export function outsideCorridor(px: number, pz: number, line: readonly { at: XZ; half: number }[]): number {
  let nearest = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1].at;
    const [bx, bz] = line[i].at;
    const [dx, dz] = [bx - ax, bz - az];
    const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const half = line[i - 1].half + (line[i].half - line[i - 1].half) * t;
    nearest = Math.min(nearest, Math.hypot(px - ax - dx * t, pz - az - dz * t) - half);
  }
  return nearest;
}

const flat = (level: number) => () => level;
const lane = (points: readonly XZ[], half: number) => points.map((at) => ({ at, half }));

const OPENINGS: Opening[] = [
  { outside: inRect(SQUARE), level: flat(0), steep: 3 },
  { outside: inRect(TREASURY.notch), level: flat(0), steep: 3 },
  { outside: inRect(TREASURY.pit), level: flat(TREASURY.pitFloor), steep: 0.6 },
  // Under the rock, round the tomb cut below the old ground, so the land does not fill it
  { outside: inRect(rect([6.6, 14.2], [TREASURY.pit.z[1], 37.4])), level: flat(TREASURY.pitFloor - 0.5), steep: 0.6 },
  { outside: (x, z) => outsideCorridor(x, z, SIQ) - 1.5, level: flat(0), steep: 3 },
  { outside: (x, z) => Math.hypot(x - MOUTH.at[0], z - MOUTH.at[1]) - MOUTH.radius, level: flat(0), steep: 4 },
  { outside: inRect(TUNNEL.rect), level: flat(0), steep: 2 },
  { outside: (x, z) => outsideCorridor(x, z, lane(WADI, 2.5)), level: flat(0), steep: 4 },
  { outside: (x, z) => outsideCorridor(x, z, lane(OUTER, 5)), level: flat(0), steep: 3 },
  { outside: inRect(FACADES), level: flat(0), steep: 3 },
  { outside: inRect(WEST_ROW), level: flat(0), steep: 3 },
  { outside: inRect(EAST_ROW), level: flat(0), steep: 3 },
  { outside: inRect(VALLEY), level: flat(0), steep: 4 },
  { outside: inRect(ROYAL), level: flat(0), steep: 3 },
  {
    outside: (x, z) => Math.hypot(x - THEATRE.at[0], z - THEATRE.at[1]) - THEATRE_OUTER - THEATRE.rim,
    level: (x, z) => clamp(((Math.hypot(x - THEATRE.at[0], z - THEATRE.at[1]) - THEATRE.orchestra) / THEATRE.tread) * THEATRE.rise - 0.6, 0, theatreRowTop(THEATRE.rows - 1)),
    steep: 3,
  },
  {
    outside: inRect(rect(HIGH_STAIR.x, [HIGH_PLACE.z[1], HIGH_STAIR.from + 2])),
    level: (_, z) => clamp(((HIGH_STAIR.from - z) / STAIR_TREAD) * STAIR_RISE - 0.8, 0, HEIGHTS),
    steep: 2,
  },
  { outside: inRect(HIGH_PLACE), level: flat(HEIGHTS), steep: 3 },
  {
    outside: inRect(rect([MONASTERY_PLATEAU.x[1], VALLEY.x[0]], MONASTERY_STAIR.z)),
    level: (x) => clamp(((MONASTERY_STAIR.from - x) / STAIR_TREAD) * STAIR_RISE - 0.8, 0, HEIGHTS),
    steep: 2,
  },
  { outside: inRect(MONASTERY_PLATEAU), level: flat(HEIGHTS), steep: 3 },
];

/** The ground's height above the yard at a point. */
export function groundAt(x: number, z: number): number {
  let ground = Infinity;
  let nearest = Infinity;
  for (const { outside, level, steep } of OPENINGS) {
    const distance = Math.max(0, outside(x, z));
    nearest = Math.min(nearest, distance);
    if (distance > steep + 1 && ground <= CLIFF) continue;
    const rise = smoothstep(0, steep, distance) * CLIFF;
    const ledges = Math.floor(rise / 3.5) * 3.5 * 0.4 + rise * 0.6;
    ground = Math.min(ground, level(x, z) + ledges);
  }
  ground = Math.min(ground, CLIFF + 0.0001);
  const crags = hashPoint(Math.round(x / 6), 0, Math.round(z / 6), 3) * 4 * smoothstep(2, 10, nearest);
  const peak = smoothstep(HOR.radius, 0, Math.hypot(x - HOR.at[0], z - HOR.at[1]));
  return peak > 0 ? Math.max(ground + crags, CLIFF + HOR.height * peak) : ground + crags;
}

/** Rooms and covered places, for the sound of being indoors: a rectangle and the heights it covers. */
export const INDOORS: readonly { rect: Rect; y: Span }[] = [
  { rect: rect([-15, 15], [30, 58]), y: [-4.5, 21] },
  { rect: TUNNEL.rect, y: [0, TUNNEL.top] },
  { rect: rect([107, 133.5], [94, 106]), y: [0, 13] },
  { rect: rect([-33, -16], [143, 161]), y: [HEIGHTS, HEIGHTS + 10] },
];

/** A standing spot in every space, for the tests and for checking in the game. */
export const SPOTS: Record<string, Point> = {
  mouth: [-128, 0, -4],
  dam: [-128, 0, -26],
  'siq-arch': [-115, 0, -7],
  siq: [-78, 0, -4],
  channels: [-94, 0, -5],
  caravan: [-62, 0, -4],
  betyls: [-46, 0, -5],
  square: [0, 0, 8],
  treasury: [0, 0.9, 31.5],
  chamber: [0, 1.5, 40],
  'side-rooms': [10.5, 0.9, 34],
  below: [10, TREASURY.pitFloor, 33.5],
  pit: [11, TREASURY.pitFloor, 24],
  'treasury-stair': [-13.5, treasuryStep(20), TREASURY.stair.from + 20.5 * TREASURY.stair.tread],
  urn: [3, TREASURY.upper, 29.1],
  facades: [71, 0, 46],
  tomb: [54, 0.3, 36],
  triclinium: [88, 0.3, 44],
  dwelling: [54, 0.3, 50],
  theatre: [THEATRE.at[0] - 14.4, theatreRowTop(9), THEATRE.at[1]],
  stage: [THEATRE.at[0] + 8, 1.2, THEATRE.at[1] + 6],
  'high-stair': [44, STAIR_RISE * 41, HIGH_STAIR.from - 40.5 * STAIR_TREAD],
  'high-place': [44, HEIGHTS, -61],
  obelisks: [36, HEIGHTS, -78],
  aaron: [44, HEIGHTS, -83],
  'urn-tomb': [126, URN.top, 100],
  vaults: [113, 0, 98],
  'royal-tombs': [112, 0, 140],
  'monastery-stair': [61 - 40.5 * STAIR_TREAD, STAIR_RISE * 41, 150.5],
  'monastery-plaza': [6, HEIGHTS, 152],
  monastery: [-24, HEIGHTS + MONASTERY.floor, 150],
};

export interface PlaqueSpot {
  space: string;
  at: Point;
  yaw: number;
}

/** A plaque for every space, where it can be read on the way in. Yaw zero faces +z. */
export const PLAQUES: readonly PlaqueSpot[] = [
  { space: 'mouth', at: [-124, 0, 0], yaw: Math.PI / 2 },
  { space: 'dam', at: [-125, 0, -14], yaw: Math.PI },
  { space: 'siq-arch', at: [-113, 0, -9.5], yaw: -Math.PI / 2 },
  { space: 'siq', at: [-84, 0, -6.4], yaw: Math.PI / 2 },
  { space: 'channels', at: [-98, 0, -2], yaw: Math.PI / 2 },
  { space: 'caravan', at: [-60, 0, -3.3], yaw: Math.PI },
  { space: 'betyls', at: [-44, 0, -1], yaw: Math.PI / 2 },
  { space: 'square', at: [-6, 0, 18], yaw: Math.PI },
  { space: 'treasury', at: [-4.5, 0.9, 31], yaw: Math.PI },
  { space: 'chamber', at: [-3, 1.5, 36.5], yaw: Math.PI },
  { space: 'side-rooms', at: [11.5, 0.9, 33], yaw: -Math.PI / 2 },
  { space: 'pit', at: [9.5, 0, 16.5], yaw: Math.PI },
  { space: 'below', at: [8.4, TREASURY.pitFloor, 33.5], yaw: Math.PI / 2 },
  { space: 'treasury-stair', at: [-11, 0.9, 35.5], yaw: Math.PI / 2 },
  { space: 'urn', at: [6.5, TREASURY.upper, 29.1], yaw: Math.PI },
  { space: 'facades', at: [66, 0, 34], yaw: -Math.PI / 2 },
  { space: 'tomb', at: [55.5, 0.3, 37.8], yaw: -Math.PI / 2 },
  { space: 'triclinium', at: [86, 0.3, 42.2], yaw: Math.PI / 2 },
  { space: 'dwelling', at: [55.5, 0.3, 51.8], yaw: -Math.PI / 2 },
  { space: 'theatre', at: [THEATRE.at[0] - 4, 0, THEATRE.at[1] - 5], yaw: Math.PI / 2 },
  { space: 'stage', at: [THEATRE.at[0] + 7, 1.2, THEATRE.at[1] - 3], yaw: -Math.PI / 2 },
  { space: 'high-stair', at: [47.5, 0, -6], yaw: Math.PI },
  { space: 'high-place', at: [46, HEIGHTS, -57], yaw: Math.PI },
  { space: 'obelisks', at: [38, HEIGHTS, -76], yaw: Math.PI },
  { space: 'aaron', at: [48, HEIGHTS, -83], yaw: Math.PI },
  { space: 'urn-tomb', at: [118, URN.top, 96], yaw: -Math.PI / 2 },
  { space: 'vaults', at: [104, 0, 100], yaw: -Math.PI / 2 },
  { space: 'royal-tombs', at: [110, 0, 128], yaw: -Math.PI / 2 },
  { space: 'monastery-stair', at: [64, 0, 155.5], yaw: -Math.PI / 2 },
  { space: 'monastery-plaza', at: [8, HEIGHTS, 146], yaw: -Math.PI / 2 },
  { space: 'monastery', at: [-21, HEIGHTS + MONASTERY.floor, 146.5], yaw: 0 },
];
