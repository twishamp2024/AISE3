import type { FacetColor } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { blockSpanning, type Block } from '@/world/shared/Blocks';
import { holed } from '../../build';
import {
  ASCENDING, AX, BEDROCK, CAVE_STAIRS, cellsOf, COURSES, CRAWL_RAMP, DESCENDING, GALLERY, GALLERY_FOOT, GALLERY_GAP, GALLERY_TOP, HALF,
  holesBetween, KINGS, KINGS_CEILING, KINGS_ROOM, KINGS_WALL, PLUGGED, QUEENS, reachAt, RISE, ROBBERS, topOf, VOIDS, type Cell, type Span, type Void,
} from './layout';

/*
 * The masonry, in the pyramid's own coordinates: every course of the core and
 * the bedrock under it, with the voids left out, then what is built back into
 * them, such as stairs, floors made good and the King's Chamber's granite.
 */

const EPSILON = 1e-6;
const whole = (value: number) => Math.abs(value - Math.round(value)) < EPSILON;

/** Each course of the core, and of the bedrock, with the rooms and passages left open. */
export function courses(): Block[] {
  const blocks: Block[] = [];
  for (let course = BEDROCK; course < COURSES; course++) {
    const reach = course < 0 ? HALF : reachAt(course);
    const holes = holesBetween(course, course + 1);
    const under = course < 0;
    const color = under ? (course % 2 ? PALETTE.bedrock : PALETTE.bedrockShade) : course % 2 ? PALETTE.limestone : PALETTE.limestoneShade;
    // Hollowed courses are kept truer, so the walls of the rooms meet without cracks.
    const wear = under || holes.length ? 0.03 : 0.12;
    blocks.push(...holed([-reach, reach], [course, course + 1], [-reach, reach], holes, { color, wear }));
  }
  return blocks;
}

const fillColor = (v: Void, y: number): FacetColor =>
  v.granite ? PALETTE.granite : v.rough ? (y < 0 ? PALETTE.bedrockShade : PALETTE.limestoneShade) : PALETTE.limestone;

/**
 * Courses are a metre deep, so a floor or ceiling between two joints is made good with a slab.
 * Where rooms overlap, such as the antechamber and the slots for its portcullises, each stretch
 * is made good once: two slabs in one place would flicker.
 */
export function madeGood(): Block[] {
  const blocks: Block[] = [];
  const done: { y: Span; rect: { x: Span; z: Span } }[] = [];
  const slab = (x: Span, y: Span, z: Span, openings: readonly { x: Span; z: Span }[], color: FacetColor) => {
    const before = done.filter((made) => made.y[0] === y[0] && made.y[1] === y[1]).map((made) => made.rect);
    blocks.push(...holed(x, y, z, [...openings, ...before], { color }));
    done.push({ y, rect: { x, z } });
  };
  for (const v of VOIDS) {
    if (typeof v.floor !== 'number' || v.id === 'kings' || v.id.startsWith('vyse-')) continue;
    if (!whole(v.floor)) slab(v.x, [Math.floor(v.floor), v.floor], v.z, v.floorOpenings ?? [], fillColor(v, v.floor));
    const top = topOf(v);
    const ceiling = v.floor + top.height;
    if (!whole(ceiling)) slab(top.rect.x, [ceiling, Math.ceil(ceiling)], top.rect.z, v.ceilingOpenings ?? [], fillColor(v, ceiling));
  }
  return blocks;
}

interface Steps {
  x: Span;
  cells: readonly Cell[];
  color: FacetColor;
  /** How far below its top each step reaches. Enough to meet the course under it. */
  depth?: number;
  /** Nothing goes below this, so a passage underneath keeps its ceiling. */
  floor?: number;
  raise?: number;
}

const steps = ({ x, cells, color, depth = 1.05, floor = -Infinity, raise = 0 }: Steps): Block[] =>
  cells.map(({ z, top }) => blockSpanning(x, [Math.max(top + raise - depth, floor), top + raise], z, { color }));

const PASSAGE: Span = [AX - 0.8, AX + 0.8];
/** How many of the gallery's top steps the wooden treads cover. */
const UP_TO_STEP = 8;
const at = (from: number, to: number): Span => [AX + from, AX + to];

/** The inner edge of the east ramp, where the handrail stands. */
const RAMP_EDGE = 1.2;
const RAIL_HEIGHT = 1;
/** Where the floor of the passage beneath meets the wooden stair beside it. */
const STAIR_EDGE = PASSAGE[0] - AX;
/** The top of the made-good roof over the Queen's passage, which the gallery's steps stand on. */
const PASSAGE_ROOF = 16;
/** How many steps' length of landing the wooden stair starts with, one step up from the passage. */
const LANDING = 4;

/**
 * The Grand Gallery. Its lowest stretch of floor is missing, leaving the passage beneath open,
 * so a modern wooden stair climbs past it on the west side, starting with a landing so that
 * whoever comes up the Ascending Passage has room to turn onto it. Above that, the modern walkway runs
 * from the west wall to the east ramp, covering the west ramp, so the stair carries straight on
 * with no edge between two heights to stumble along. A handrail keeps visitors off the east
 * ramp's edge for the same reason.
 */
function grandGallery(): Block[] {
  const gallery = cellsOf(GALLERY);
  const upper = gallery.slice(GALLERY_GAP);
  const lift = gallery[gallery.length - UP_TO_STEP - 1].top;
  const rise = (KINGS - lift) / (UP_TO_STEP + 1);
  /** What a visitor walks on at each step of the upper gallery: stone, then the wooden treads at the top. */
  const walkway = (index: number) => {
    const fromTop = upper.length - UP_TO_STEP;
    return index < fromTop ? upper[index].top : lift + rise * (index - fromTop + 1);
  };
  const across = at(-1.7, RAMP_EDGE);
  /** The wooden stair's steps: the landing, then even steps up to the stone. */
  const stairTop = (index: number) => {
    const [low, high] = [GALLERY_FOOT + RISE, upper[0].top];
    return low + ((high - low) * Math.max(0, index - LANDING + 1)) / (GALLERY_GAP - LANDING + 1);
  };

  return [
    // The wooden stair: a landing a step up from the end of the Ascending Passage, with room to turn
    // onto it, then even steps up to where the stone steps begin
    ...gallery.slice(0, GALLERY_GAP).map(({ z }, index) => blockSpanning(at(-1.7, STAIR_EDGE), [GALLERY_FOOT, stairTop(index)], z, { color: PALETTE.wood })),
    // What is left of the missing floor, a narrow ledge between the passage and the east ramp,
    // down only to the course under each step so that it never doubles the passage's wall
    ...gallery.slice(0, GALLERY_GAP).map(({ z, top }) =>
      blockSpanning([PASSAGE[1], AX + RAMP_EDGE], [Math.ceil(top) - 1, top], z, { color: PALETTE.limestoneShade }),
    ),
    ...upper.map(({ z, top }) => blockSpanning(across, [Math.max(top - 1.05, PASSAGE_ROOF), top], z, { color: PALETTE.limestoneShade })),
    // Modern wooden treads over the last steps, easing the climb onto the Great Step
    ...upper.slice(-UP_TO_STEP).map(({ z, top }, index) =>
      blockSpanning(across, [top, walkway(upper.length - UP_TO_STEP + index)], z, { color: PALETTE.wood }),
    ),
    // The east ramp, with the paired slots cut into it
    ...steps({ x: at(RAMP_EDGE, 1.7), cells: gallery, color: PALETTE.limestone, raise: 0.5, depth: 1.55 }),
    ...gallery.filter((_, index) => index % 3 === 1).map(({ z, top }) =>
      blockSpanning(at(1.35, 1.55), [top + 0.48, top + 0.52], [z[0] + 0.1, z[1] - 0.1], { color: PALETTE.ink, solid: false }),
    ),
    // The handrail along the east ramp's edge
    ...upper.map(({ z }, index) =>
      blockSpanning([AX + RAMP_EDGE - 0.06, AX + RAMP_EDGE], [walkway(index), walkway(index) + RAIL_HEIGHT], z, { color: PALETTE.woodDark }),
    ),
  ];
}

/** The passages' floors, as steps, and the granite plugs that still block the Ascending Passage. */
export function stairs(): Block[] {
  const ascending = cellsOf(ASCENDING);
  // Three plugs, end to end with a joint between each
  const plugs = [[0, 1], [2, 3], [4, PLUGGED - 1]].map(([first, last]) => {
    const z: Span = [ascending[first].z[0] + 0.02, ascending[last].z[1] - (last === PLUGGED - 1 ? 0 : 0.02)];
    return blockSpanning(PASSAGE, [ASCENDING.base, ascending[last].top + 2.75], z, { color: PALETTE.granite, wear: 0.02 });
  });

  return [
    // The Descending Passage, into the rock
    ...steps({ x: PASSAGE, cells: cellsOf(DESCENDING), color: ({ center }) => (center.y < 0 ? PALETTE.bedrockShade : PALETTE.limestoneShade) }),
    // The Ascending Passage, above its plugs
    ...steps({ x: PASSAGE, cells: ascending.slice(PLUGGED), color: PALETTE.limestoneShade }),
    ...plugs,

    ...grandGallery(),

    // The step down near the end of the Queen's Chamber passage, halved so it can be climbed back
    blockSpanning(PASSAGE, [QUEENS, QUEENS + 0.25], [-6, -5.6], { color: PALETTE.limestoneShade }),
    // The robbers' climb round the plugs, and the landing at the top
    ...Array.from({ length: CAVE_STAIRS.steps }, (_, index) =>
      blockSpanning(
        CAVE_STAIRS.x,
        [ROBBERS, ROBBERS + CAVE_STAIRS.rise * (index + 1)],
        [CAVE_STAIRS.start + CAVE_STAIRS.tread * index, CAVE_STAIRS.start + CAVE_STAIRS.tread * (index + 1)],
        { color: index % 2 ? PALETTE.limestoneShade : PALETTE.limestone, wear: 0.03 },
      ),
    ),
    blockSpanning(CAVE_STAIRS.x, [ROBBERS, 8], [CAVE_STAIRS.start + CAVE_STAIRS.tread * CAVE_STAIRS.steps, -30.5], { color: PALETTE.limestoneShade, wear: 0.03 }),

    // Imagined: the steps up from Davison's chamber to the Big Void
    ...steps({ x: at(-3.3, -2.1), cells: cellsOf(CRAWL_RAMP), color: PALETTE.limestoneShade }),
  ];
}

/** The King's Chamber: granite floor, walls and ceiling, with the door from the antechamber in the north wall. */
export function kingsChamber(): Block[] {
  const [x0, x1] = KINGS_ROOM.x;
  const [z0, z1] = KINGS_ROOM.z;
  const w = KINGS_WALL;
  const look = { color: PALETTE.granite, wear: 0.01 };
  const door = PASSAGE;
  const lintel = KINGS + 2.3;
  return [
    blockSpanning([x0 - w, x1 + w], [GALLERY_TOP, KINGS], [z0 - w, z1 + w], look),
    blockSpanning([x0 - w, x1 + w], [KINGS_CEILING, 31], [z0 - w, z1 + w], { color: PALETTE.graniteShade, wear: 0.01 }),
    // North wall, either side of the door and over it
    blockSpanning([x0 - w, door[0]], [KINGS, KINGS_CEILING], [z0 - w, z0], look),
    blockSpanning([door[1], x1 + w], [KINGS, KINGS_CEILING], [z0 - w, z0], look),
    blockSpanning(door, [lintel, KINGS_CEILING], [z0 - w, z0], look),
    // South, west and east walls
    blockSpanning([x0 - w, x1 + w], [KINGS, KINGS_CEILING], [z1, z1 + w], look),
    blockSpanning([x0 - w, x0], [KINGS, KINGS_CEILING], [z0, z1], look),
    blockSpanning([x1, x1 + w], [KINGS, KINGS_CEILING], [z0, z1], look),
    // The joints between the nine ceiling beams, which span north to south
    ...Array.from({ length: 8 }, (_, index) => {
      const x = x0 + ((index + 1) * (x1 - x0)) / 9;
      return blockSpanning([x - 0.03, x + 0.03], [KINGS_CEILING - 0.03, KINGS_CEILING], [z0, z1], { color: PALETTE.ink, solid: false });
    }),
    // Courses of the walls
    ...[1.9, 3.8].flatMap((up) => [
      blockSpanning([x0, x1], [KINGS + up, KINGS + up + 0.03], [z1 - 0.02, z1], { color: PALETTE.graniteShade, solid: false }),
      blockSpanning([x0, x0 + 0.02], [KINGS + up, KINGS + up + 0.03], [z0, z1 - 0.02], { color: PALETTE.graniteShade, solid: false }),
    ]),
    // The mouths of the two narrow shafts, north and south, which reach the outside
    blockSpanning([AX - 3.3, AX - 2.9], [KINGS + 0.9, KINGS + 1.3], [z0, z0 + 0.02], { color: PALETTE.ink, solid: false }),
    blockSpanning([AX - 3.3, AX - 2.9], [KINGS + 0.9, KINGS + 1.3], [z1 - 0.02, z1], { color: PALETTE.ink, solid: false }),
  ];
}
