import type { Climb, ClimbPoint } from '@/systems/climbing/climbPath';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';

/*
 * Khufu's pyramid, measured from the middle of its base with +Z to the south
 * and Y up from the foot of the faces. Its outside is at half the real size;
 * the rooms inside are nearer their real size, and the passages are wider and
 * taller than the real ones (about 1.05 by 1.2 metres) so an explorer can walk
 * them. Everything inside is cut out of the masonry from the voids below.
 */

export type Span = readonly [from: number, to: number];
export type Point = readonly [x: number, y: number, z: number];

/** Where the middle of the base stands in the world. */
export const ORIGIN = { x: 0, y: YARD_HEIGHT, z: 78 } as const;
export const toWorld = ([x, y, z]: Point): [number, number, number] => [ORIGIN.x + x, ORIGIN.y + y, ORIGIN.z + z];

/** Half the base, about 230 metres a side in reality. */
export const HALF = 57.5;
/** The faces rise at about 51°50′. */
export const INSET = 1 / Math.tan((51.84 * Math.PI) / 180);
/** Courses of the core, one metre each. The top ten or so metres are gone, leaving a small platform. */
export const COURSES = 69;
/** The pyramid stands on a knoll of bedrock, which the lowest rooms are cut into. */
export const BEDROCK = -22;
/** Half the width of the course that starts at height `y`. */
export const reachAt = (y: number) => HALF - y * INSET;

/** The passage system runs north to south about 7.3 metres east of the middle (here half that). */
export const AX = 3.6;
const P = (from: number, to: number): Span => [AX + from, AX + to];

/** The slope of every passage: 26½°, as the real ones are. */
export const RISE = 0.25;
export const TREAD = 0.5;

/** Stairs on a passage floor, one cell per step. */
export interface Flight {
  /** Where the first step starts. */
  start: number;
  /** Which way along Z the steps climb. */
  toward: 1 | -1;
  /** The floor before the first step. */
  base: number;
  steps: number;
}

export interface Cell {
  z: Span;
  top: number;
}

export function cellsOf({ start, toward, base, steps }: Flight): Cell[] {
  return Array.from({ length: steps }, (_, index) => {
    const near = start + toward * TREAD * index;
    const far = start + toward * TREAD * (index + 1);
    return { z: [Math.min(near, far), Math.max(near, far)], top: base + RISE * (index + 1) };
  });
}

/** A layer of a room's height that is narrower than the floor, for corbels and gables. */
export interface Band {
  from: number;
  to: number;
  /** Taken off each side, across `across`. */
  inset: number;
}

export interface Rect {
  x: Span;
  z: Span;
}

export interface Void {
  id: string;
  x: Span;
  /** Ignored for a flight, whose cells say where it runs. */
  z: Span;
  floor: number | Flight;
  height: number;
  bands?: readonly Band[];
  across?: 'x' | 'z';
  /** Where the slab made good between the floor and the course below is left open. */
  floorOpenings?: readonly Rect[];
  ceilingOpenings?: readonly Rect[];
  /** Granite instead of limestone for anything made good. */
  granite?: boolean;
  /** Bare rock, hacked rather than built, for tunnels and caves. */
  rough?: boolean;
}

export const spanOf = (v: Void): Span => {
  if (typeof v.floor === 'number') return v.z;
  const cells = cellsOf(v.floor);
  return [Math.min(...cells.map(({ z }) => z[0])), Math.max(...cells.map(({ z }) => z[1]))];
};

/** Corbelling: walls that step in by a little at each course, as in the Grand Gallery. */
const corbelled = (wall: number, courses: number, step: number, each = 0.75): Band[] => [
  { from: 0, to: wall, inset: 0 },
  ...Array.from({ length: courses }, (_, index) => ({ from: wall + index * each, to: wall + (index + 1) * each, inset: step * (index + 1) })),
];

/* ------------------------------------------------------------------------------------------ */
/* Levels                                                                                    */
/* ------------------------------------------------------------------------------------------ */

/** The original entrance, on the north face, sixteen or seventeen metres up in reality. */
export const ENTRANCE = 8;
/** The robbers' tunnel enters lower down, where visitors go in today. */
export const ROBBERS = 3;
/** The Subterranean Chamber, cut about thirty metres into the bedrock. */
export const UNDER = -16;
/** The foot of the Grand Gallery, where the passage to the Queen's Chamber leaves. */
export const GALLERY_FOOT = 13;
/** The Queen's Chamber floor, one step below its passage. */
export const QUEENS = 12.5;
/** The top of the Grand Gallery, the Great Step and the King's Chamber. */
export const GALLERY_TOP = 24;
export const KINGS = 24.75;
export const KINGS_CEILING = 30.6;
/** The five relieving chambers over the King's Chamber, made tall enough to stand in. */
export const RELIEVING = [31.75, 35, 38.25, 41.5, 44.75] as const;
export const RELIEVING_HEIGHT = 2.25;
/** The North Face Corridor, behind the chevrons over the entrance. */
export const CORRIDOR = 12;
/** The imagined hall in the Big Void, above the Grand Gallery. */
export const VOID_FLOOR = 36;
/** Herodotus's island, below everything. */
export const ISLAND = -16.25;

/* ------------------------------------------------------------------------------------------ */
/* The passages and rooms                                                                    */
/* ------------------------------------------------------------------------------------------ */

const PASSAGE = P(-0.8, 0.8);
const PASSAGE_HEIGHT = 2.75;

export const DESCENDING: Flight = { start: -3, toward: -1, base: UNDER, steps: 96 };
export const ASCENDING: Flight = { start: -38.5, toward: 1, base: 4.5, steps: 34 };
/** The lowest steps of the Ascending Passage are the granite plugs that sealed it. */
export const PLUGGED = 7;
export const GALLERY: Flight = { start: -21.5, toward: 1, base: GALLERY_FOOT, steps: 44 };
/** The first stretch of the gallery floor has been lost, leaving the passage below open. */
export const GALLERY_GAP = 12;
/** The robbers' climb round the plugs, in the cave they hacked out. */
export const CAVE_STAIRS = { x: [0.2, 2.0] as Span, start: -38, steps: 20, rise: 0.25, tread: 0.3 };
export const CRAWL_RAMP: Flight = { start: 2, toward: -1, base: RELIEVING[0], steps: 17 };

/** The King's Chamber's own room, inside the granite that lines it. */
export const KINGS_ROOM = { x: P(-8.6, 1.85), z: [8.3, 13.5] as Span };
export const KINGS_WALL = 0.5;
/** The doorway through the King's Chamber's north wall. */
const KINGS_DOOR: Rect = { x: P(-0.8, 0.8), z: [KINGS_ROOM.z[0] - KINGS_WALL, KINGS_ROOM.z[0]] };
/** Where Vyse's men blasted up through the relieving chambers. */
export const VYSE_SHAFT: Rect = { x: P(0.45, 1.85), z: [8.3, 9.7] };
/** Where Davison's passage opens over the top of the gallery. */
const DAVISON_OPEN: Rect = { x: P(0.3, 1.5), z: [-1, 2.5] };
/** Herodotus's channel round the island, and the island itself. */
export const HALL = { x: [-5.4, 8.6] as Span, z: [23, 37] as Span };
export const ISLE = { x: [-2.4, 4.6] as Span, z: [26.6, 33.4] as Span };
export const CHANNEL = 1.3;
/** The pit in the Subterranean Chamber's floor. */
export const PIT: Rect = { x: [1.4, 3.4], z: [4.6, 6.6] };

/** The ring of water round Herodotus's island, as four strips, and the inlet from the east wall. */
export const CHANNEL_STRIPS: readonly Rect[] = [
  { x: [ISLE.x[0] - CHANNEL, ISLE.x[1] + CHANNEL], z: [ISLE.z[0] - CHANNEL, ISLE.z[0]] },
  { x: [ISLE.x[0] - CHANNEL, ISLE.x[1] + CHANNEL], z: [ISLE.z[1], ISLE.z[1] + CHANNEL] },
  { x: [ISLE.x[0] - CHANNEL, ISLE.x[0]], z: ISLE.z },
  { x: [ISLE.x[1], ISLE.x[1] + CHANNEL], z: ISLE.z },
  { x: [ISLE.x[1] + CHANNEL, HALL.x[1]], z: [29.4, 30.6] },
];

const relieving = RELIEVING.map((floor, index): Void => ({
  id: `relieving-${index + 1}`,
  x: KINGS_ROOM.x,
  z: KINGS_ROOM.z,
  floor,
  height: index === 4 ? 4.25 : RELIEVING_HEIGHT,
  bands: index === 4 ? [{ from: 0, to: 2.25, inset: 0 }, { from: 2.25, to: 3.25, inset: 1 }, { from: 3.25, to: 4.25, inset: 2 }] : undefined,
  across: 'z',
  granite: true,
  floorOpenings: index > 0 ? [VYSE_SHAFT] : [],
  ceilingOpenings: index < 4 ? [VYSE_SHAFT] : [],
}));

const vyse = RELIEVING.slice(0, 4).map((floor, index): Void => ({
  id: `vyse-${index + 1}`,
  ...VYSE_SHAFT,
  floor: floor + RELIEVING_HEIGHT,
  height: RELIEVING[index + 1] - floor - RELIEVING_HEIGHT,
  rough: true,
}));

export const VOIDS: readonly Void[] = [
  // The original entrance and the passage down into the rock
  { id: 'entrance', x: PASSAGE, z: [-54, -51], floor: ENTRANCE, height: PASSAGE_HEIGHT },
  { id: 'descending', x: PASSAGE, z: [0, 0], floor: DESCENDING, height: PASSAGE_HEIGHT },
  { id: 'lower-passage', x: PASSAGE, z: [-3, 1.5], floor: UNDER, height: 2.5, rough: true },
  { id: 'subterranean', x: [-6.9, 5.1], z: [1.5, 9], floor: UNDER, height: 4.25, rough: true },
  { id: 'pit', ...PIT, floor: UNDER - 4, height: 4, rough: true },
  { id: 'dead-end', x: [1.0, 2.2], z: [9, 19.5], floor: UNDER, height: 2.2, rough: true },
  // Imagined: a block worked loose at the dead end, and the way on to Herodotus's island
  { id: 'squeeze', x: [1.1, 2.1], z: [19.5, 23], floor: UNDER, height: 2.3, rough: true },
  { id: 'island-hall', ...HALL, floor: ISLAND, height: 5.75, rough: true, floorOpenings: CHANNEL_STRIPS },

  // The robbers' tunnel, the cave round the plugs, and the ways from it
  { id: 'robbers', x: [-1, 1], z: [-58, -43], floor: ROBBERS, height: PASSAGE_HEIGHT, rough: true },
  { id: 'cave', x: [-1.2, 2.0], z: [-43.5, -30.5], floor: ROBBERS, height: 8.5, rough: true },
  { id: 'cave-to-descending', x: [2.0, 2.8], z: [-41.5, -40], floor: ROBBERS, height: 2.5, rough: true },
  { id: 'cave-to-ascending', x: [2.0, 2.8], z: [-32, -31], floor: 8, height: 2.5, rough: true },
  { id: 'plug-window', x: [2.0, 2.8], z: [-38, -35.5], floor: 5, height: 1.5, rough: true },

  // Up to the Grand Gallery, and along beneath it to the Queen's Chamber
  { id: 'ascending', x: PASSAGE, z: [0, 0], floor: ASCENDING, height: PASSAGE_HEIGHT },
  // Open to the gallery above where the gallery's floor is missing, rather than roofed in the gallery's space
  {
    id: 'queens-passage', x: PASSAGE, z: [-21.5, -6], floor: GALLERY_FOOT, height: 2.5,
    ceilingOpenings: [{ x: PASSAGE, z: [GALLERY.start, GALLERY.start + GALLERY_GAP * TREAD] }],
  },
  // Room for the modern wooden stair beside it, which starts lower than the missing floor would
  { id: 'gallery-stair', x: P(-1.7, -0.8), z: [GALLERY.start, GALLERY.start + GALLERY_GAP * TREAD], floor: GALLERY_FOOT, height: 3 },
  { id: 'queens-step', x: PASSAGE, z: [-6, -2.8], floor: QUEENS, height: 3 },
  {
    id: 'queens', x: P(-2.6, 2.6), z: [-2.8, 2.8], floor: QUEENS, height: 6, across: 'z',
    bands: [{ from: 0, to: 4.5, inset: 0 }, { from: 4.5, to: 5.5, inset: 1.2 }, { from: 5.5, to: 6, inset: 2.2 }],
  },
  {
    id: 'niche', x: P(2.6, 3.6), z: [-0.2, 1.4], floor: QUEENS, height: 4.5, across: 'z',
    bands: [{ from: 0, to: 1.5, inset: 0 }, { from: 1.5, to: 2.5, inset: 0.2 }, { from: 2.5, to: 3.5, inset: 0.4 }, { from: 3.5, to: 4.5, inset: 0.6 }],
  },
  { id: 'hunters', x: P(3.6, 9), z: [0.1, 1.1], floor: QUEENS, height: 2.2, rough: true },

  // The well shaft, from the foot of the gallery down through the grotto to the Descending Passage
  // Tall enough that its lintel clears the head of anyone climbing the wooden stair beside it
  { id: 'well-mouth', x: P(-3.6, -1.7), z: [-21.5, -19], floor: GALLERY_FOOT, height: 3 },
  { id: 'well-upper', x: P(-3.4, -2.4), z: [-21.3, -20.3], floor: 3, height: 10, rough: true },
  { id: 'grotto', x: P(-5, -1), z: [-21.6, -6.8], floor: 0, height: 3, rough: true },
  { id: 'well-lower', x: P(-2.2, -1.2), z: [-8.3, -7.3], floor: -11, height: 11, rough: true },
  { id: 'well-foot', x: P(-2.4, -0.8), z: [-8.5, -7], floor: -13.5, height: 2.5, rough: true },

  // The Grand Gallery, the Great Step, the Antechamber and the King's Chamber
  // The walls rise sheer for about 2.3 metres above the ramps before the corbelling begins
  { id: 'gallery', x: P(-1.7, 1.7), z: [0, 0], floor: GALLERY, height: 7.75, bands: corbelled(3, 7, 0.12, (7.75 - 3) / 7) },
  {
    id: 'great-step', x: P(-1.7, 1.7), z: [0.5, 2.5], floor: KINGS, height: 7, bands: corbelled(2.5, 6, 0.12),
    ceilingOpenings: [DAVISON_OPEN],
  },
  { id: 'ante-passage', x: PASSAGE, z: [2.5, 3.8], floor: KINGS, height: 2.3 },
  { id: 'antechamber', x: P(-1.25, 1.25), z: [3.8, 7.0], floor: KINGS, height: 3.75, granite: true },
  ...[[4.2, 4.6], [5.1, 5.5], [5.8, 6.2], [6.5, 6.9]].map(([from, to], index): Void => ({
    id: `slot-${index}`, x: P(-1.5, 1.5), z: [from, to], floor: KINGS, height: 3.75, granite: true,
  })),
  // Through the King's Chamber's granite north wall, which has its own floor and lintel
  {
    id: 'kings-passage', x: PASSAGE, z: [7.0, 8.3], floor: KINGS, height: 2.3,
    floorOpenings: [KINGS_DOOR], ceilingOpenings: [KINGS_DOOR],
  },
  {
    id: 'kings', x: [KINGS_ROOM.x[0] - KINGS_WALL, KINGS_ROOM.x[1] + KINGS_WALL],
    z: [KINGS_ROOM.z[0] - KINGS_WALL, KINGS_ROOM.z[1] + KINGS_WALL], floor: GALLERY_TOP, height: 31 - GALLERY_TOP,
  },

  // Davison's passage from the top of the gallery, the five relieving chambers and Vyse's shaft
  {
    id: 'davison-passage', x: DAVISON_OPEN.x, z: [-1, KINGS_ROOM.z[0]], floor: RELIEVING[0], height: RELIEVING_HEIGHT,
    floorOpenings: [DAVISON_OPEN],
  },
  ...relieving,
  ...vyse,

  // Imagined: a crawl from Davison's chamber up into the Big Void
  { id: 'void-crawl', x: P(-3.3, -2.1), z: [2, KINGS_ROOM.z[0]], floor: RELIEVING[0], height: 2.3, rough: true },
  { id: 'void-ramp', x: P(-3.3, -2.1), z: [0, 0], floor: CRAWL_RAMP, height: 2.5, rough: true },
  { id: 'void-landing', x: P(-3.3, -1.8), z: [-7.5, -6], floor: VOID_FLOOR, height: 2.5, rough: true },
  { id: 'big-void', x: P(-1.8, 1.8), z: [-20, -4], floor: VOID_FLOOR, height: 7.75, bands: corbelled(2.5, 7, 0.12) },

  // The North Face Corridor, opening through the face above the chevrons
  {
    id: 'north-face-corridor', x: P(-0.9, 0.9), z: [-48.8, -42.5], floor: CORRIDOR, height: 4,
    bands: [{ from: 0, to: 3, inset: 0 }, { from: 3, to: 4, inset: 0.55 }],
  },
];

/* ------------------------------------------------------------------------------------------ */
/* Cutting the voids out of each course                                                      */
/* ------------------------------------------------------------------------------------------ */

const EPSILON = 1e-6;

const narrowed = (rect: Rect, inset: number, across: 'x' | 'z'): Rect =>
  across === 'x'
    ? { x: [rect.x[0] + inset, rect.x[1] - inset], z: rect.z }
    : { x: rect.x, z: [rect.z[0] + inset, rect.z[1] - inset] };

/** Joins rectangles that share their X span and touch along Z, so holes stay few. */
function joined(rects: Rect[]): Rect[] {
  const sorted = [...rects].sort((a, b) => a.x[0] - b.x[0] || a.x[1] - b.x[1] || a.z[0] - b.z[0]);
  const out: Rect[] = [];
  for (const rect of sorted) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.x[0] - rect.x[0]) < EPSILON && Math.abs(last.x[1] - rect.x[1]) < EPSILON && rect.z[0] <= last.z[1] + EPSILON) {
      out[out.length - 1] = { x: last.x, z: [last.z[0], Math.max(last.z[1], rect.z[1])] };
    } else {
      out.push(rect);
    }
  }
  return out;
}

/** Each stretch of floor a void has: the whole room, or each step of a flight. */
export const cellsIn = (v: Void): Cell[] => (typeof v.floor === 'number' ? [{ z: v.z, top: v.floor }] : cellsOf(v.floor));

const bandsOf = (v: Void): readonly Band[] => v.bands ?? [{ from: 0, to: v.height, inset: 0 }];

/** The holes to leave in a layer of masonry between two heights. */
export function holesBetween(y0: number, y1: number, voids: readonly Void[] = VOIDS): Rect[] {
  const rects: Rect[] = [];
  for (const v of voids) {
    for (const band of bandsOf(v)) {
      // Each step of a flight is a block deep enough to stand in for the masonry under it, so the
      // layer a step's top meets is cut too: left, its top would share the step's and flicker.
      const flush = typeof v.floor !== 'number' && band.from === 0 ? 2 * EPSILON : 0;
      for (const cell of cellsIn(v)) {
        if (cell.top + band.from - flush < y1 - EPSILON && cell.top + band.to > y0 + EPSILON) {
          rects.push(narrowed({ x: v.x, z: cell.z }, band.inset, v.across ?? 'x'));
        }
      }
    }
  }
  return joined(rects);
}

/** The ceiling of a room, which may be narrower than its floor. */
export function topOf(v: Void): { height: number; rect: Rect } {
  const bands = bandsOf(v);
  const last = bands[bands.length - 1];
  return { height: last.to, rect: narrowed({ x: v.x, z: v.z }, last.inset, v.across ?? 'x') };
}

/* ------------------------------------------------------------------------------------------ */
/* Climbs                                                                                    */
/* ------------------------------------------------------------------------------------------ */

/** A climb up or down a shaft inside the pyramid, both ends in this one place. */
function shaft(id: string, origin: Point, path: ClimbPoint[]): Climb {
  const end = { place: 'great-pyramid', origin: toWorld(origin) };
  return { id: `great-pyramid.${id}`, top: end, bottom: end, sides: [0], path };
}

/** Down a ladder: stand back from the hole, step over its edge, and climb straight down. */
function ladder(id: string, origin: Point, drop: number, stand = 1.3, hang = 0.42): Climb {
  const side = Math.sign(stand);
  return shaft(id, origin, [
    { at: [0, 0, stand], reach: 0.2, tip: 0.3 },
    { at: [0, 0, side * (Math.abs(stand) - 0.5)], tuck: 0.8, reach: 0, tip: 0.5 },
    { at: [0, -0.45, side * hang], tuck: 0.3, reach: 0.3, tip: 0.8 },
    { at: [0, -drop + 0.3, side * hang], reach: 1, tip: 0.9 },
    { at: [0, -drop, side * (hang + 0.5)], reach: 0.4, tip: 0.3 },
    { at: [0, -drop, stand], reach: 0.2, tip: 0.2 },
  ]);
}

/** Into the North Face Corridor: up the courses beside the chevrons from the ledge at the entrance. */
export const CORRIDOR_CLIMB = shaft('corridor', [AX, CORRIDOR, -51], [
  { at: [0, 0, 3.6], reach: 0.2, tip: 0.3 },
  { at: [0, 0, 2.7], tuck: 0.8, reach: 0, tip: 0.4 },
  { at: [0, -0.8, 1.9], tuck: 0.5, reach: 0.4, tip: 0.6 },
  { at: [0, -2, 1.0], tuck: 0.4, reach: 0.6, tip: 0.6 },
  { at: [0, -3.2, 0.15], tuck: 0.3, reach: 0.5, tip: 0.5 },
  { at: [0, -3.95, -0.5], reach: 0.3, tip: 0.3 },
  { at: [0, -4, -0.8], reach: 0.2, tip: 0.2 },
]);

/** Up the modern ladder from the Great Step to Davison's hole at the top of the gallery's south wall. */
export const DAVISON_CLIMB = shaft('davison', [AX + 0.9, RELIEVING[0], 1.5], [
  { at: [0, 0, 1.6], reach: 0.2, tip: 0.3 },
  { at: [0, 0, 1.05], tuck: 1, reach: 0, tip: 0.5 },
  { at: [0, -0.45, 0.42], tuck: 0.3, reach: 0.3, tip: 0.8 },
  { at: [0, -RELIEVING[0] + KINGS + 0.3, 0.42], reach: 1, tip: 0.9 },
  { at: [0, -RELIEVING[0] + KINGS, -0.2], reach: 0.4, tip: 0.3 },
  { at: [0, -RELIEVING[0] + KINGS, -0.6], reach: 0.2, tip: 0.2 },
]);

/** Vyse's ladders, from each relieving chamber to the one above. */
export const VYSE_CLIMBS = RELIEVING.slice(1).map((floor, index) =>
  ladder(`vyse-${index + 1}`, [(VYSE_SHAFT.x[0] + VYSE_SHAFT.x[1]) / 2, floor, 9.0], floor - RELIEVING[index]),
);

/** The upper well, from the foot of the gallery down to the grotto. */
export const WELL_UPPER = ladder('well-upper', [AX - 2.9, GALLERY_FOOT, -20.8], GALLERY_FOOT - 0, 1.4);

/** The lower well, from the grotto down to the Descending Passage. */
export const WELL_LOWER = shaft('well-lower', [AX - 1.7, 0, -7.8], [
  { at: [0, 0, -1.4], reach: 0.2, tip: 0.3 },
  { at: [0, 0, -0.9], tuck: 0.8, reach: 0, tip: 0.5 },
  { at: [0, -0.45, -0.42], tuck: 0.3, reach: 0.3, tip: 0.8 },
  { at: [0, -13.1, -0.42], reach: 1, tip: 0.9 },
  { at: [0.5, -13.5, 0], reach: 0.4, tip: 0.3 },
  { at: [0.9, -13.5, 0.2], reach: 0.2, tip: 0.2 },
]);

export const CLIMBS: readonly Climb[] = [CORRIDOR_CLIMB, DAVISON_CLIMB, ...VYSE_CLIMBS, WELL_UPPER, WELL_LOWER];

/* ------------------------------------------------------------------------------------------ */
/* Places to stand                                                                           */
/* ------------------------------------------------------------------------------------------ */

/**
 * A spot in every space, on its floor. The tests check each one has ground under
 * it and room to stand, and the plaques that explain the spaces stand near them.
 */
export const SPOTS: Record<string, Point> = {
  entrance: [AX, ENTRANCE, -52.5],
  descending: [AX, -16 + RISE * 60, -3 - TREAD * 59.5],
  subterranean: [3.5, UNDER, 3],
  'dead-end': [1.6, UNDER, 18],
  squeeze: [1.6, UNDER, 21],
  island: [3.8, ISLAND, 30],
  robbers: [0, ROBBERS, -50],
  cave: [-0.5, ROBBERS, -40],
  'cave-landing': [1.1, 8, -31.2],
  ascending: [AX, 4.5 + RISE * 20, -38.5 + TREAD * 19.5],
  'gallery-foot': [AX, GALLERY_FOOT, -21.9],
  'queens-passage': [AX, GALLERY_FOOT, -12],
  queens: [AX - 1, QUEENS, 0],
  hunters: [AX + 7, QUEENS, 0.6],
  'well-mouth': [AX - 2.6, GALLERY_FOOT, -19.5],
  grotto: [AX - 3, 0, -14],
  'well-foot': [AX - 1.6, -13.5, -7.6],
  gallery: [AX, GALLERY_FOOT + RISE * 30, -21.5 + TREAD * 29.5],
  'great-step': [AX, KINGS, 1.5],
  antechamber: [AX, KINGS, 5.4],
  kings: [AX - 4, KINGS, 11],
  davison: [AX + 0.9, RELIEVING[0], 5],
  ...Object.fromEntries(RELIEVING.map((floor, index) => [`relieving-${index + 1}`, [AX - 3, floor, 11] as Point])),
  'void-crawl': [AX - 2.7, RELIEVING[0], 4],
  'big-void': [AX, VOID_FLOOR, -12],
  corridor: [AX, CORRIDOR, -45],
  ledge: [AX, ENTRANCE, -52],
};

/** Each space's plaque: where it hangs, which way it faces, and on a wall or a post. */
export const PLAQUES: readonly { space: string; at: Point; yaw: number; mount?: 'post' }[] = [
  { space: 'approach', at: [AX + 2.2, 0, -66], yaw: Math.PI, mount: 'post' },
  { space: 'entrance', at: [AX - 0.8, ENTRANCE, -52.6], yaw: Math.PI / 2 },
  { space: 'corridor-gap', at: [AX + 0.9, ENTRANCE, -52.4], yaw: -Math.PI / 2 },
  { space: 'descending', at: [AX - 0.8, UNDER, -1.5], yaw: Math.PI / 2 },
  { space: 'subterranean', at: [4.4, UNDER, 1.5], yaw: 0 },
  { space: 'squeeze', at: [2.2, UNDER, 18.6], yaw: -Math.PI / 2 },
  { space: 'island', at: [1.1, ISLAND + 0.7, 28.6], yaw: Math.PI },
  { space: 'robbers', at: [-1, ROBBERS, -49], yaw: Math.PI / 2 },
  { space: 'cave', at: [-1.2, ROBBERS, -40], yaw: Math.PI / 2 },
  { space: 'plugs', at: [1.1, 8, -30.5], yaw: Math.PI },
  { space: 'ascending', at: [AX + 0.8, 12.5, -22.75], yaw: -Math.PI / 2 },
  { space: 'queens', at: [AX - 2.6, QUEENS, 0.4], yaw: Math.PI / 2 },
  { space: 'hunters', at: [AX + 9, QUEENS, 0.6], yaw: -Math.PI / 2 },
  { space: 'well', at: [AX - 5, 0, -16], yaw: Math.PI / 2 },
  { space: 'gallery', at: [AX - 1.25, KINGS, 2.5], yaw: Math.PI },
  { space: 'antechamber', at: [AX + 1.25, KINGS, 4.85], yaw: -Math.PI / 2 },
  { space: 'kings', at: [KINGS_ROOM.x[1], KINGS, 11], yaw: -Math.PI / 2 },
  { space: 'relieving', at: [AX - 2, RELIEVING[0], KINGS_ROOM.z[1]], yaw: Math.PI },
  { space: 'void-crawl', at: [AX - 3.3, RELIEVING[0], 4.6], yaw: Math.PI / 2 },
  { space: 'void', at: [AX - 1.8, VOID_FLOOR, -12], yaw: Math.PI / 2 },
  { space: 'corridor', at: [AX - 0.9, CORRIDOR, -45.2], yaw: Math.PI / 2 },
  { space: 'summit', at: [1.6, COURSES, 1.6], yaw: Math.PI, mount: 'post' },
];
