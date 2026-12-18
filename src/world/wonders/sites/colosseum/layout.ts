import type { Block } from '@/world/shared/Blocks';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';

/*
 * The Flavian Amphitheatre at half its real size, in its own coordinates: x
 * along the long axis (east positive), z along the short axis (south positive,
 * away from the factory), y up from the ground outside.
 *
 * The plan is a set of rings, each a fixed distance `d` in from the outer face,
 * divided into bays: 80 for the arches and the walls that carry them, 40 for
 * the seating. Everything is built of pieces of a ring between two angles.
 */

export type Point = readonly [number, number, number];
export type Span = readonly [number, number];

export const ORIGIN = { x: 0, y: YARD_HEIGHT, z: 48 };
export const toWorld = ([x, y, z]: Point): [number, number, number] => [x + ORIGIN.x, y + ORIGIN.y, z + ORIGIN.z];

/** Half-axes of the outer face: the real building is about 189 by 156 metres. */
export const A = 47.25;
export const B = 39;

/** Floor levels: the ground, the second and third storeys of corridors, and the gallery at the top. */
export const L0 = 0;
export const L1 = 6;
export const L2 = 11.5;
export const L3 = 17;
export const SLAB = 0.5;
/** The top of the outer wall's attic storey. */
export const ATTIC_TOP = 24;
/** The floor of the hypogeum, and of every space dug below the ground. */
export const PIT = -4;

/** The rings, by their distance in from the outer face. */
export const W0: Span = [0, 1.2];
export const A1: Span = [1.2, 4.0];
export const W1: Span = [4.0, 4.8];
export const A2: Span = [4.8, 7.6];
/** The third storey's corridor runs over the two outer rings; its inner wall stands behind the top seats. */
export const CORRIDOR_2: Span = [1.2, 5.0];
export const WALL_2: Span = [5.0, 5.4];
/** The mass between the second corridor and the seats, standing to the second walkway. */
export const FILL: Span = [7.6, 9.8];
export const PRAECINCTIO_2: Span = [9.8, 10.6];
export const PRAECINCTIO_1: Span = [17.9, 18.7];
export const PODIUM: Span = [23.5, 25.5];
export const PODIUM_TOP = 3.25;
/** The arena's edge, and the ledge round the hypogeum below it. */
export const ARENA_D = 25.5;
export const LEDGE: Span = [25.5, 26.3];

export interface Rows {
  span: Span;
  count: number;
  /** Height of the walkway at the rows' inner edge, and of their top row. */
  from: number;
  to: number;
}

/** The seats, in tiers that rise outward: their rows are steps the explorer can climb. */
export const PRIMUM: Rows = { span: [18.7, 23.5], count: 12, from: PODIUM_TOP, to: L1 };
export const IMUM: Rows = { span: [10.6, 17.9], count: 18, from: L1, to: L2 };
export const SUMMUM: Rows = { span: [5.4, 9.8], count: 11, from: L2, to: 14.8 };

export interface Row {
  d: Span;
  top: number;
}

/** Row by row from the inner edge outward. */
export function rowsOf({ span: [outer, inner], count, from, to }: Rows): Row[] {
  const tread = (inner - outer) / count;
  const rise = (to - from) / count;
  return Array.from({ length: count }, (_, k) => ({ d: [inner - tread * (k + 1), inner - tread * k] as Span, top: from + rise * (k + 1) }));
}

/** The seat's height at a distance in, for standing spots. */
export function seatAt(rows: Rows, d: number): number {
  const row = rowsOf(rows).find(({ d: [d0, d1] }) => d >= d0 && d <= d1);
  if (!row) throw new Error(`No row at ${d}`);
  return row.top;
}

/* ------------------------------------------------------------------------------------------ */
/* Rings and bays                                                                             */
/* ------------------------------------------------------------------------------------------ */

export const ARCHES = 80;
export const SEAT_BAYS = 40;
const TURN = Math.PI * 2;
export const archAngle = (i: number) => (i * TURN) / ARCHES;
export const seatAngle = (j: number) => (j * TURN) / SEAT_BAYS;
export const archSpan = (i: number): Span => [archAngle(i - 0.5), archAngle(i + 0.5)];
export const seatSpan = (j: number): Span => [seatAngle(j - 0.5), seatAngle(j + 0.5)];

export const EAST = 0;
export const SOUTH = Math.PI / 2;
export const WEST = Math.PI;
export const NORTH = Math.PI * 1.5;

/** A point on the ring `d` in from the outer face. */
export const ring = (angle: number, d: number): [number, number] => [Math.cos(angle) * (A - d), Math.sin(angle) * (B - d)];
export const polar = (angle: number, d: number, y: number): Point => {
  const [x, z] = ring(angle, d);
  return [x, y, z];
};

/** Metres along the ring per radian of angle, at a point. */
const speed = (angle: number, d: number) => Math.hypot((A - d) * Math.sin(angle), (B - d) * Math.cos(angle));
/** The angle a length takes up along a ring, at a point. */
export const angleOf = (length: number, angle: number, d: number) => length / speed(angle, d);

/** How far in from the outer face a point is: negative outside, beyond 25.5 in the arena. */
export function depthOf(x: number, z: number): number {
  let low = -80;
  let high = B - 0.001;
  for (let step = 0; step < 40; step++) {
    const d = (low + high) / 2;
    if ((x / (A - d)) ** 2 + (z / (B - d)) ** 2 > 1) high = d;
    else low = d;
  }
  return low;
}

type Look = Pick<Block, 'color' | 'wear' | 'solid'>;

/**
 * A piece of a ring between two angles and two depths: a box along the chord,
 * long enough to meet its neighbours, sitting halfway between chord and arc.
 */
export function arc([a0, a1]: Span, [d0, d1]: Span, [y0, y1]: Span, look: Look): Block {
  const dm = (d0 + d1) / 2;
  const am = (a0 + a1) / 2;
  const [x0, z0] = ring(a0, dm);
  const [x1, z1] = ring(a1, dm);
  const [xm, zm] = ring(am, dm);
  const [ox0, oz0] = ring(a0, d0);
  const [ox1, oz1] = ring(a1, d0);
  const length = Math.hypot(ox1 - ox0, oz1 - oz0) + 0.04;
  return {
    at: [((x0 + x1) / 2 + xm) / 2, y0, ((z0 + z1) / 2 + zm) / 2],
    size: [length, y1 - y0, d1 - d0],
    yaw: -Math.atan2(z1 - z0, x1 - x0),
    ...look,
  };
}

/** A piece of a ring of a given length, centred on an angle: a pier, or a wall across a corridor. */
export const across = (angle: number, length: number, d: Span, y: Span, look: Look): Block => {
  const half = angleOf(length, angle, (d[0] + d[1]) / 2) / 2;
  return arc([angle - half, angle + half], d, y, look);
};

/* ------------------------------------------------------------------------------------------ */
/* What each bay is for                                                                       */
/* ------------------------------------------------------------------------------------------ */

/** The south side lost its outer ring in the earthquake of 1349: the arches there are broken. */
export const isBroken = (angle: number) => Math.sin(angle) > 0.25;
export const archBroken = (i: number) => isBroken(archAngle(i));

/**
 * The seat bays: the gates on the long axis, the boxes on the short one,
 * passages up to the seats from the second storey (every fourth bay) and from
 * the third (between them, where the outer ring still stands).
 */
export type BayKind = 'gate' | 'box' | 'vomitorium-1' | 'vomitorium-2' | 'plain';
export const GATES = { libitinensis: 0, triumphalis: 20 } as const;
export const BOXES = { pulvinar: 10, tribunal: 30 } as const;

export function bayKind(j: number): BayKind {
  const bay = ((j % SEAT_BAYS) + SEAT_BAYS) % SEAT_BAYS;
  if (bay === GATES.libitinensis || bay === GATES.triumphalis) return 'gate';
  if (bay === BOXES.pulvinar || bay === BOXES.tribunal) return 'box';
  if (bay % 4 === 2) return 'vomitorium-1';
  if (bay % 4 === 0 && !isBroken(seatAngle(bay))) return 'vomitorium-2';
  return 'plain';
}

/** The middle half of a seat bay: the width of one arch, which a passage through the seats takes up. */
export const middleOf = (j: number): Span => archSpan(2 * j);

/** Where the passages under the seats are roofed: below this the seats are cut open over them. */
export const VOMITORIUM_1 = { floor: L1, ceiling: L1 + 2.75 };
export const VOMITORIUM_2 = { floor: L2, ceiling: L2 + 2.75 };
/** The ground-floor passages to the gates and boxes. */
export const PASSAGE_CEILING = 4.5;
export const UNDER_PODIUM = PODIUM_TOP - 0.4;

/* ------------------------------------------------------------------------------------------ */
/* Stairs between the storeys                                                                 */
/* ------------------------------------------------------------------------------------------ */

export interface Flight {
  id: string;
  /** Arch-bay positions where the flight starts and ends: it climbs from `from` towards `to`. */
  from: number;
  to: number;
  d: Span;
  y: Span;
  steps: number;
}

/** In the outer corridors on the north side, where all the storeys still stand. */
export const FLIGHTS: readonly Flight[] = [
  { id: 'up-1', from: 56.5, to: 59.5, d: [1.3, 3.9], y: [L0, L1], steps: 24 },
  { id: 'up-2', from: 61.5, to: 64.5, d: [1.3, 3.9], y: [L1, L2], steps: 22 },
  { id: 'up-3', from: 66.5, to: 69.5, d: [1.3, 2.9], y: [L2, L3], steps: 22 },
];

/** The arch bays a flight's stairwell takes out of the floor above it. */
export const wellOf = ({ from, to }: Flight) => Array.from({ length: Math.round(to - from) }, (_, k) => Math.round(from + 0.5) + k);

/* ------------------------------------------------------------------------------------------ */
/* The arena and below it                                                                     */
/* ------------------------------------------------------------------------------------------ */

/** The arena: about 83 by 48 metres at full size. */
export const ARENA = { x: A - ARENA_D, z: B - ARENA_D };
/** The hypogeum, inside the ledge. */
export const HYPOGEUM = { x: A - LEDGE[1], z: B - LEDGE[1] };
/** The restored floor covers the arena east of this line; west of it the hypogeum is open. */
export const DECK_FROM = -2;
export const DECK_UNDERSIDE = -0.35;

/** Corridors along the hypogeum, by their extent across it. */
export const CENTRAL: Span = [-1.2, 1.2];
export const SIDE_1: Span = [3.0, 5.2];
export const SIDE_2: Span = [6.4, 8.6];
/** The walls between them, mirrored either side of the middle. */
export const LIFT_WALL: Span = [1.2, 3.0];
export const MIDDLE_WALL: Span = [5.2, 6.4];
export const CELL_WALL: Span = [8.6, 9.6];
/** Where passages cross the long walls. */
export const CROSSINGS = [-16, -10, -4, 2, 8, 14];
export const CROSSING_WIDTH = 1.4;

/** Half the width of the hypogeum at a point along it. */
export const hypogeumReach = (x: number) => HYPOGEUM.z * Math.sqrt(Math.max(0, 1 - (x / HYPOGEUM.x) ** 2));

/** Stairs down from the western gate into the central corridor, and up from a side corridor to the floor. */
export const WEST_STAIRS = { from: -HYPOGEUM.x, steps: 16, tread: 0.5 };
export const DECK_STAIRS = { to: DECK_FROM, steps: 16, tread: 0.5, z: SIDE_1 };

/** The gladiators' tunnel, east from the hypogeum to the Ludus Magnus. */
export const TUNNEL = { z: CENTRAL, wall: 0.7, to: 59.5 };

/** The Ludus Magnus, the gladiators' school: its small arena, sunk below the street. */
export const LUDUS = { x: 72, z: 0, arena: { x: 13, z: 8.5 }, cells: 4.6 };
/** The modern stairs out of it, on the north side. */
export const LUDUS_STAIRS = { x: [70.9, 73.1] as Span, from: -LUDUS.arena.z + 0.3, steps: 16, tread: 0.55 };

/** The ground, in the amphitheatre's coordinates. */
export function groundAt(x: number, z: number): number {
  if (depthOf(x, z) >= 0.2) return PIT;
  if (x > 44 && x < LUDUS.x - LUDUS.arena.x + 1 && Math.abs(z) < 3.9) return PIT;
  const lx = (x - LUDUS.x) / (LUDUS.arena.x + LUDUS.cells + 2);
  const lz = z / (LUDUS.arena.z + LUDUS.cells + 2);
  const sx = (x - LUDUS.x) / (LUDUS.arena.x + 2);
  const sz = z / (LUDUS.arena.z + 2);
  if (z <= 0 ? Math.hypot(lx, lz) < 1 : Math.hypot(sx, sz) < 1) return PIT;
  const stairsEnd = LUDUS_STAIRS.from - LUDUS_STAIRS.steps * LUDUS_STAIRS.tread;
  if (x > LUDUS_STAIRS.x[0] - 2 && x < LUDUS_STAIRS.x[1] + 2 && z < 0 && z > stairsEnd - 2) return PIT;
  return 0;
}

/* ------------------------------------------------------------------------------------------ */
/* Places to stand                                                                            */
/* ------------------------------------------------------------------------------------------ */

const NORTH_BAY = 60;

/** A spot in every space, on its floor: the tests check each has ground and room to stand. */
export const SPOTS: Record<string, Point> = {
  approach: [0, L0, -B - 6],
  'north-entrance': polar(NORTH, 2.6, L0),
  ambulacrum: polar(archAngle(NORTH_BAY + 3), 6.2, L0),
  'stairs-top': polar(archAngle(NORTH_BAY), 2.6, L1),
  'upper-ambulacrum': polar(archAngle(NORTH_BAY + 3), 6.2, L1),
  vomitorium: polar(seatAngle(26), 12, L1),
  'praecinctio-1': polar(seatAngle(31), 18.3, L1),
  primum: polar(seatAngle(31), 21.3, seatAt(PRIMUM, 21.3)),
  podium: polar(seatAngle(31), 24.5, PODIUM_TOP),
  tribunal: polar(NORTH, 24.4, PODIUM_TOP),
  'praecinctio-2': polar(seatAngle(31), 10.2, L2),
  imum: polar(seatAngle(31), 14.1, seatAt(IMUM, 14.1)),
  summum: polar(seatAngle(31), 7.6, seatAt(SUMMUM, 7.6)),
  'corridor-2': polar(archAngle(65), 3.0, L2),
  'vomitorium-2': polar(seatAngle(32), 7.6, L2),
  gallery: polar(archAngle(71), 4.0, L3),
  triumphalis: polar(WEST, 20, L0),
  libitinensis: polar(EAST, 20, L0),
  commodus: polar(SOUTH, 12, L0),
  pulvinar: polar(SOUTH, 24.4, PODIUM_TOP),
  arena: [10.2, L0, 5.1],
  'west-ledge': [-HYPOGEUM.x - 0.4, L0, 0],
  hypogeum: [-8, PIT, 0],
  'under-floor': [6, PIT, 0],
  lift: [-7, PIT, -1.7],
  nemesis: [4.5, PIT, -10.6],
  tunnel: [36, PIT, 0],
  ludus: [LUDUS.x, PIT, 3],
  'ludus-exit': [LUDUS.x, L0, LUDUS_STAIRS.from - LUDUS_STAIRS.steps * LUDUS_STAIRS.tread - 1.5],
};

/** Each space's plaque: where it stands, which way it faces, and on a post or against a wall. */
export interface PlaqueSpot {
  space: string;
  at: Point;
  yaw: number;
  mount?: 'post';
}

export const PLAQUES: readonly PlaqueSpot[] = [
  { space: 'outer-wall', at: [4, L0, -B - 4], yaw: Math.PI, mount: 'post' },
  { space: 'north-entrance', at: polar(NORTH + 0.03, 1.4, L0), yaw: Math.PI, mount: 'post' },
  { space: 'ambulacra', at: polar(archAngle(NORTH_BAY + 2), 7.3, L0), yaw: Math.PI, mount: 'post' },
  { space: 'stairs', at: polar(archAngle(NORTH_BAY + 0.5), 3.7, L1), yaw: Math.PI, mount: 'post' },
  { space: 'vomitoria', at: polar(seatAngle(26) + 0.03, 9.4, L1), yaw: 0, mount: 'post' },
  { space: 'primum', at: polar(seatAngle(31) + 0.02, 18.3, L1), yaw: 0, mount: 'post' },
  { space: 'podium', at: polar(seatAngle(31) + 0.03, 24.4, PODIUM_TOP), yaw: 0, mount: 'post' },
  { space: 'tribunal', at: polar(NORTH - 0.03, 24, PODIUM_TOP), yaw: 0, mount: 'post' },
  { space: 'secundum', at: polar(seatAngle(31) + 0.02, 10.2, L2), yaw: 0, mount: 'post' },
  { space: 'gallery', at: polar(archAngle(72), 4.4, L3), yaw: 0, mount: 'post' },
  { space: 'velarium', at: polar(archAngle(73.5), 1.6, L3), yaw: Math.PI, mount: 'post' },
  { space: 'triumphalis', at: polar(WEST, 24, L0), yaw: 0, mount: 'post' },
  { space: 'libitinensis', at: polar(EAST, 24, L0), yaw: 0, mount: 'post' },
  { space: 'commodus', at: polar(SOUTH, 10, L0), yaw: 0, mount: 'post' },
  { space: 'pulvinar', at: polar(SOUTH + 0.04, 24.6, PODIUM_TOP), yaw: 0, mount: 'post' },
  { space: 'arena', at: [DECK_FROM + 1.5, L0, -2.5], yaw: 0, mount: 'post' },
  { space: 'hypogeum', at: [-9, PIT, -0.8], yaw: 0, mount: 'post' },
  { space: 'lift', at: [-5.6, PIT, -0.8], yaw: 0, mount: 'post' },
  { space: 'nemesis', at: [5.4, PIT, -10.2], yaw: 0, mount: 'post' },
  { space: 'tunnel', at: [33, PIT, -0.9], yaw: 0, mount: 'post' },
  { space: 'ludus', at: [LUDUS.x - 2, PIT, 4], yaw: 0, mount: 'post' },
  { space: 'colossus', at: [-58, L0, -30], yaw: 0, mount: 'post' },
  { space: 'arch', at: [-64, L0, 20], yaw: 0, mount: 'post' },
  { space: 'cross', at: [5.2, L0, -10.4], yaw: 0, mount: 'post' },
];
