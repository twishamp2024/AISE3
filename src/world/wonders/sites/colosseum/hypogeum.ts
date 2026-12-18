import type { FacetColor } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { blockSpanning, type Block } from '@/world/shared/Blocks';
import {
  CELL_WALL, CENTRAL, CROSSING_WIDTH, CROSSINGS, DECK_FROM, DECK_STAIRS, DECK_UNDERSIDE, HYPOGEUM, hypogeumReach, L0, LIFT_WALL,
  LUDUS, LUDUS_STAIRS, MIDDLE_WALL, PIT, SLAB, TUNNEL, WEST_STAIRS, type Point, type Span,
} from './layout';

/*
 * Below the arena: the hypogeum's corridors and the niches for its lifts,
 * open to the sky in the west and roofed by the restored floor in the east;
 * the tunnel east to the gladiators' school; and that school's small arena.
 */

const brick: FacetColor = ({ normal, center }) =>
  normal.y > 0.6 ? PALETTE.travertineShade : Math.round(center.y * 2) % 2 ? PALETTE.romanBrick : PALETTE.romanBrickShade;
const tufa: FacetColor = ({ normal }) => (normal.y > 0.6 ? PALETTE.travertineShade : PALETTE.limewash);
const plank: FacetColor = ({ normal, center }) => (normal.y > 0.6 ? (Math.round(center.x * 2) % 2 ? PALETTE.wood : PALETTE.woodDark) : PALETTE.woodDark);

/** Where the lifts stood along the walls beside the central corridor, between the crossings. */
export const LIFTS = [-19, -13, -7, -1, 5, 11, 17];
const NICHE = { width: 1.2, depth: 0.9 };
/** The modern working reconstruction of a lift, put back in 2015. */
export const REPLICA_LIFT = -7;
/** The cells beyond the outermost corridor, and the doorways into them. */
const CELL_EVERY = 3;
const cellWalls = () => Array.from({ length: 14 }, (_, k) => -21 + CELL_EVERY * k).filter((x) => Math.abs(x) < HYPOGEUM.x - 0.5);
/** The cell given over to a shrine. */
export const SHRINE = { x: [3, 6] as Span, side: -1 };

/** How high a wall stands: up to the restored floor in the east, broken off in the open west. */
const wallTop = (x0: number, x1: number, seed: number) =>
  x0 >= DECK_FROM - 0.01 ? DECK_UNDERSIDE : PIT + 1.6 + hashPoint(x0, x1, seed, 91) * 1.4;

/** Splits a wall's length at these points, keeping the pieces that pass. */
function pieces(from: number, to: number, cuts: number[], keep: (mid: number) => boolean): Span[] {
  const points = [from, to, ...cuts.filter((cut) => cut > from && cut < to)].sort((a, b) => a - b);
  const spans: Span[] = [];
  for (let k = 0; k < points.length - 1; k++) {
    const [p, q] = [points[k], points[k + 1]];
    if (q - p > 0.05 && keep((p + q) / 2)) spans.push([p, q]);
  }
  return spans;
}

const near = (x: number, centres: number[], half: number) => centres.some((c) => Math.abs(x - c) < half);

function walls(): Block[] {
  const blocks: Block[] = [];
  const crossingCuts = CROSSINGS.flatMap((c) => [c - CROSSING_WIDTH / 2, c + CROSSING_WIDTH / 2]);
  const nicheCuts = LIFTS.flatMap((c) => [c - NICHE.width / 2, c + NICHE.width / 2]);
  const doors = cellWalls().slice(0, -1).map((x) => x + CELL_EVERY / 2);
  const doorCuts = doors.flatMap((c) => [c - 0.5, c + 0.5]);
  for (const side of [-1, 1]) {
    const mirror = ([a, b]: Span): Span => (side > 0 ? [a, b] : [-b, -a]);
    const along = (band: Span) => HYPOGEUM.x * Math.sqrt(Math.max(0, 1 - (band[1] / HYPOGEUM.z) ** 2)) + 0.4;
    for (const [band, cuts, keep] of [
      [LIFT_WALL, [...crossingCuts, ...nicheCuts, DECK_FROM], (mid: number) => !near(mid, CROSSINGS, CROSSING_WIDTH / 2)],
      [MIDDLE_WALL, [...crossingCuts, DECK_FROM], (mid: number) => !near(mid, CROSSINGS, CROSSING_WIDTH / 2)],
      [CELL_WALL, [...doorCuts, DECK_FROM], (mid: number) => !near(mid, doors, 0.5)],
    ] as const) {
      const reach = along(band);
      for (const [x0, x1] of pieces(-reach, reach, [...cuts], keep)) {
        const top = wallTop(x0, x1, band[0] * side);
        // The lift niches open off the central corridor, leaving the wall only half as thick
        const niche = band === LIFT_WALL && near((x0 + x1) / 2, LIFTS, NICHE.width / 2);
        const z: Span = niche ? [LIFT_WALL[0] + NICHE.depth, LIFT_WALL[1]] : band;
        blocks.push(blockSpanning([x0, x1], [PIT - SLAB, top], mirror(z), { color: brick, wear: 0.04 }));
      }
    }
    // Cells beyond the outermost corridor, against the arena's edge
    for (const x of cellWalls()) {
      const reach = hypogeumReach(Math.abs(x) + 0.3) + 0.5;
      if (reach < CELL_WALL[1] + 0.3) continue;
      const top = wallTop(x - 0.3, x + 0.3, side * 7);
      blocks.push(blockSpanning([x - 0.3, x + 0.3], [PIT - SLAB, top], mirror([CELL_WALL[1], reach]), { color: brick, wear: 0.04 }));
    }
  }
  return blocks;
}

/** The lifts: wooden cages in their niches, with trapdoors above them in the restored floor. */
function lifts(): Block[] {
  const blocks: Block[] = [];
  for (const side of [-1, 1]) {
    for (const x of LIFTS) {
      const z = side * (LIFT_WALL[0] + NICHE.depth / 2);
      const replica = x === REPLICA_LIFT && side < 0;
      const height = replica ? -PIT + 0.9 : 2.6;
      for (const [dx, dz] of [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]]) {
        blocks.push({ at: [x + dx, PIT, z + dz], size: [0.1, height, 0.1], color: PALETTE.woodDark, solid: false });
      }
      blocks.push({ at: [x, PIT + height - 0.1, z], size: [1.0, 0.1, 0.8], color: PALETTE.wood, solid: false });
      if (replica) {
        // The replica's cage, its platform and the capstan that raised it
        blocks.push(
          { at: [x, PIT + 0.6, z], size: [0.9, 0.08, 0.7], color: PALETTE.wood, solid: false },
          { at: [x, PIT + 0.68, z], size: [0.8, 1.4, 0.6], color: PALETTE.woodDark, wear: 0.02, solid: false, taper: 0.98 },
          { at: [x + 1.3, PIT, z - side * 0], size: [0.5, 1.2, 0.5], sides: 8, color: PALETTE.wood, solid: false },
        );
      }
      if (x >= DECK_FROM) blocks.push(blockSpanning([x - 0.5, x + 0.5], [L0, L0 + 0.01], [z - 0.4, z + 0.4], { color: PALETTE.ink, solid: false }));
    }
  }
  return blocks;
}

/** The restored floor, its railing at the open edge, and the stairs at both ends of the open part. */
function floorAndStairs(): Block[] {
  const blocks: Block[] = [];
  for (let x = DECK_FROM; x < HYPOGEUM.x; x += 0.5) {
    const reach = hypogeumReach(x) + 0.6;
    blocks.push(blockSpanning([x, Math.min(x + 0.5, HYPOGEUM.x + 0.6)], [DECK_UNDERSIDE, L0], [-reach, reach], { color: plank }));
  }
  // The railing along the open edge, with a gap where the stairs come up
  const edge = hypogeumReach(DECK_FROM) + 0.6;
  for (const [z0, z1] of [[-edge, DECK_STAIRS.z[0]], [DECK_STAIRS.z[1], edge]] as const) {
    blocks.push(blockSpanning([DECK_FROM - 0.06, DECK_FROM + 0.04], [L0, L0 + 1.1], [z0, z1], { color: PALETTE.iron }));
  }
  // Modern stairs down from the western gate into the central corridor
  for (let k = 0; k < WEST_STAIRS.steps; k++) {
    const x0 = WEST_STAIRS.from + WEST_STAIRS.tread * k;
    blocks.push(blockSpanning([x0, x0 + WEST_STAIRS.tread], [PIT - SLAB, L0 - (k + 1) * ((L0 - PIT) / WEST_STAIRS.steps)], [CENTRAL[0] + 0.05, CENTRAL[1] - 0.05], { color: tufa }));
  }
  // And up from a side corridor onto the floor
  for (let k = 0; k < DECK_STAIRS.steps; k++) {
    const x1 = DECK_STAIRS.to - DECK_STAIRS.tread * k;
    blocks.push(blockSpanning([x1 - DECK_STAIRS.tread, x1], [PIT - SLAB, L0 - k * ((L0 - PIT) / DECK_STAIRS.steps)], [DECK_STAIRS.z[0] + 0.05, DECK_STAIRS.z[1] - 0.05], { color: tufa }));
  }
  return blocks;
}

/** Imagined: a shrine to Nemesis in one cell, such as other amphitheatres had. */
function shrine(): Block[] {
  const [x0, x1] = SHRINE.x;
  const back = -hypogeumReach((x0 + x1) / 2) - 0.2;
  const mid = (x0 + x1) / 2;
  return [
    blockSpanning([mid - 0.5, mid + 0.5], [PIT, PIT + 0.9], [back + 0.3, back + 0.9], { color: PALETTE.marble }),
    blockSpanning([mid - 0.6, mid + 0.6], [PIT + 1.3, PIT + 2.9], [back + 0.2, back + 0.26], { color: PALETTE.marbleShade, solid: false }),
    { at: [mid, PIT + 1.6, back + 0.27], size: [0.35, 1.1, 0.05], color: PALETTE.terracotta, solid: false },
    { at: [mid, PIT + 0.9, back + 0.6], size: [0.14, 0.14, 0.14], color: PALETTE.lamp, solid: false },
  ];
}

/** The gladiators' tunnel, from the end of the central corridor under the eastern gate and out to the school. */
function tunnel(): Block[] {
  const start = HYPOGEUM.x - 0.4;
  const inside = 47.0;
  const blocks: Block[] = [];
  for (const side of [-1, 1]) {
    const z: Span = side > 0 ? [CENTRAL[1], CENTRAL[1] + TUNNEL.wall] : [CENTRAL[0] - TUNNEL.wall, CENTRAL[0]];
    blocks.push(
      blockSpanning([start, inside], [PIT - SLAB, -SLAB], z, { color: brick }),
      blockSpanning([inside, TUNNEL.to], [PIT - SLAB, -0.6], z, { color: brick }),
    );
  }
  // Outside the amphitheatre the tunnel runs under the street: its roof is the paving
  blocks.push(blockSpanning([inside - 0.4, TUNNEL.to - 0.2], [-0.6, 0.05], [-6, 6], { color: PALETTE.path }));
  return blocks;
}

/** A point on the Ludus Magnus's ellipse, `offset` out from its arena's edge. */
const ludusAt = (angle: number, offset: number): [number, number] => [
  LUDUS.x + Math.cos(angle) * (LUDUS.arena.x + offset),
  LUDUS.z + Math.sin(angle) * (LUDUS.arena.z + offset),
];

/** A piece of the school's ring between two angles and two offsets. */
function ludusArc(a0: number, a1: number, [o0, o1]: Span, y: Span, look: Pick<Block, 'color' | 'wear' | 'solid'>): Block {
  const om = (o0 + o1) / 2;
  const [x0, z0] = ludusAt(a0, om);
  const [x1, z1] = ludusAt(a1, om);
  const [ox0, oz0] = ludusAt(a0, o1);
  const [ox1, oz1] = ludusAt(a1, o1);
  return {
    at: [(x0 + x1) / 2, y[0], (z0 + z1) / 2],
    size: [Math.hypot(ox1 - ox0, oz1 - oz0) + 0.05, y[1] - y[0], o1 - o0],
    yaw: -Math.atan2(z1 - z0, x1 - x0),
    ...look,
  };
}

/**
 * The Ludus Magnus: the north half of its small arena excavated, with the
 * rooms round it; the south half lies under the modern street.
 */
function ludus(): Block[] {
  const blocks: Block[] = [];
  const segments = 32;
  for (let k = 0; k < segments; k++) {
    const a0 = (k / segments) * Math.PI * 2;
    const a1 = ((k + 1) / segments) * Math.PI * 2;
    const mid = (a0 + a1) / 2;
    const atTunnel = Math.abs(mid - Math.PI) < 0.15;
    const atStairs = Math.abs(mid - Math.PI * 1.5) < 0.12;
    const north = Math.sin(mid) < 0;
    if (north) {
      if (!atTunnel && !atStairs) {
        blocks.push(
          ludusArc(a0, a1, [0, 0.6], [PIT - SLAB, PIT + 1.8], { color: brick, wear: 0.05 }),
          ludusArc(a0, a1, [LUDUS.cells, LUDUS.cells + 0.6], [PIT - SLAB, 0.3], { color: tufa }),
        );
        // Walls between the rooms round the arena, broken low
        if (k % 2 === 0) {
          const [x, z] = ludusAt(a0, LUDUS.cells / 2 + 0.3);
          blocks.push({ at: [x, PIT, z], size: [0.5, 1.6 + hashPoint(k, 0, 0, 93) * 0.8, LUDUS.cells - 0.6], yaw: -a0 + Math.PI / 2 - Math.PI / 2, color: brick, wear: 0.05 });
        }
      }
      if (!atStairs) blocks.push(ludusArc(a0, a1, [LUDUS.cells + 0.6, LUDUS.cells + 4.6], [-0.6, 0.05], { color: PALETTE.path }));
    } else if (!atTunnel) {
      blocks.push(
        ludusArc(a0, a1, [0, 0.6], [PIT - SLAB, 0.3], { color: tufa }),
        ludusArc(a0, a1, [0.6, 4.6], [-0.6, 0.05], { color: PALETTE.path }),
      );
    }
  }
  // Modern stairs up out of it on the north side, with walls either side where they cut through the street
  const [x0, x1] = LUDUS_STAIRS.x;
  for (let k = 0; k < LUDUS_STAIRS.steps; k++) {
    const z1 = LUDUS_STAIRS.from - LUDUS_STAIRS.tread * k;
    blocks.push(blockSpanning([x0, x1], [PIT - SLAB, PIT + (k + 1) * (-PIT / LUDUS_STAIRS.steps)], [z1 - LUDUS_STAIRS.tread, z1], { color: tufa }));
  }
  const end = LUDUS_STAIRS.from - LUDUS_STAIRS.steps * LUDUS_STAIRS.tread;
  const outer = -(LUDUS.arena.z + LUDUS.cells);
  blocks.push(
    blockSpanning([x0 - 0.6, x0], [PIT - SLAB, 0.3], [end, outer + 0.5], { color: tufa }),
    blockSpanning([x1, x1 + 0.6], [PIT - SLAB, 0.3], [end, outer + 0.5], { color: tufa }),
    blockSpanning([x0 - 2.6, x0 - 0.6], [-0.6, 0.05], [end - 2.4, outer + 0.5], { color: PALETTE.path }),
    blockSpanning([x1 + 0.6, x1 + 2.6], [-0.6, 0.05], [end - 2.4, outer + 0.5], { color: PALETTE.path }),
    blockSpanning([x0 - 0.6, x1 + 0.6], [-0.6, 0.05], [end - 2.4, end], { color: PALETTE.path }),
  );
  return blocks;
}

export function hypogeum(): Block[] {
  return [...walls(), ...lifts(), ...floorAndStairs(), ...shrine(), ...tunnel(), ...ludus()];
}

/** Lamps below ground, and the few lights that matter there. */
export const LAMPS: readonly Point[] = [
  [6, -0.6, 1.0], [14, -0.6, -1.0], [-1, -0.6, 4.1], [4.5, PIT + 2.2, -11.5], [30, -0.9, 1.0], [42, -0.9, -1.0], [53, -0.9, 1.0],
];

export interface Glow {
  at: Point;
  color: string;
  intensity: number;
  distance: number;
}

export const GLOWS: readonly Glow[] = [
  { at: [6, -1.2, 0], color: PALETTE.lamp, intensity: 7, distance: 14 },
  { at: [15, -1.2, 4], color: PALETTE.lamp, intensity: 6, distance: 12 },
  { at: [4.5, PIT + 2.2, -11], color: PALETTE.lamp, intensity: 4, distance: 6 },
  { at: [36, -1.4, 0], color: PALETTE.lamp, intensity: 6, distance: 16 },
];
