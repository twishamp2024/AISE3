import { PALETTE } from '@/art/palette';
import { blockSpanning, type Block } from '@/world/shared/Blocks';
import { stairs } from '../../build';
import { carve, rect, type Rect, type Span } from '../../carve';
import { RISE, TREAD, type XZ } from './layout';

/*
 * The shapes Chichén Itzá is built from: terraced pyramids with a stairway up
 * each side, serpent balustrades and columns, round walls for the Caracol, and
 * the reclining Chac Mool figures.
 */

export const STONE = PALETTE.mayaStone;
export const SHADE = PALETTE.mayaShade;
export const PALE = '#e6dec7';
export const RED = PALETTE.redSandstone;
export const BLUE = '#4f9fb3';
export const OCHRE = '#d4a64a';
export const BONE = '#ece2c6';
export const JADE = '#3f9f7a';
export const DARK = '#3b3428';

type Look = Pick<Block, 'color' | 'solid' | 'wear'>;

export const box = (x: Span, y: Span, z: Span, look: Look): Block => blockSpanning(x, y, z, look);
export const slab = (r: Rect, y: Span, look: Look): Block => blockSpanning(r.x, y, r.z, look);

interface Terraced {
  at: XZ;
  half: number;
  layers: number;
  layer: number;
  inset: number;
  /** What is cut out of each terrace, counted from the bottom. */
  holes?: (layer: number) => Rect[];
}

/** A stepped pyramid: each terrace a slab with a pale cornice round its top edge. */
export function terraces({ at: [cx, cz], half, layers, layer, inset, holes = () => [] }: Terraced): Block[] {
  const blocks: Block[] = [];
  for (let k = 0; k < layers; k++) {
    const reach = half - k * inset;
    const y: Span = [k * layer, (k + 1) * layer];
    blocks.push(...carve(rect([cx - reach, cx + reach], [cz - reach, cz + reach]), holes(k), y, { color: STONE, wear: 0.05 }));
    const band: Span = [y[1] - 0.45, y[1] - 0.03];
    const out = reach + 0.14;
    blocks.push(
      box([cx - out, cx + out], band, [cz - out, cz - reach + 0.3], { color: SHADE, solid: false }),
      box([cx - out, cx + out], band, [cz + reach - 0.3, cz + out], { color: SHADE, solid: false }),
      box([cx - out, cx - reach + 0.3], band, [cz - out, cz + out], { color: SHADE, solid: false }),
      box([cx + reach - 0.3, cx + out], band, [cz - out, cz + out], { color: SHADE, solid: false }),
    );
  }
  return blocks;
}

export type Side = '+x' | '-x' | '+z' | '-z';
/** The direction someone climbing a stairway on each side faces, and that side's outward direction. */
const OUT: Record<Side, XZ> = { '+z': [0, -1], '-z': [0, 1], '+x': [-1, 0], '-x': [1, 0] };

interface Stairway {
  at: XZ;
  /** Where the top step meets the platform, from the middle. */
  top: number;
  y: number;
  steps: number;
  width: number;
  /** Which way the climber faces. */
  toward: Side;
  rise?: number;
  tread?: number;
}

/** A stairway up one face, with a sloping balustrade down each edge. */
export function stairway({ at: [cx, cz], top, y, steps, width, toward, rise = RISE, tread = TREAD }: Stairway): Block[] {
  const [ox, oz] = OUT[toward];
  const reach = top + steps * tread;
  const foot: XZ = [cx + ox * reach, cz + oz * reach];
  const climb = steps * rise;
  const run = steps * tread;
  const blocks = stairs({
    x: foot[0], z: foot[1], toward, y, steps, rise, tread, width,
    color: ({ center }) => (Math.round((center.y - y) / rise) % 2 ? STONE : PALE),
  });
  const slope = Math.atan2(climb, run);
  for (const edge of [-1, 1]) {
    const mid = reach - run / 2;
    const [px, pz] = [cx + ox * mid, cz + oz * mid];
    const sideways = edge * (width / 2 + 0.4);
    blocks.push(
      ox === 0
        ? { at: [px + sideways, y + climb / 2 - 0.35, pz], size: [0.8, 0.7, Math.hypot(run, climb)], tilt: [oz * slope, 0], color: SHADE, solid: false }
        : { at: [px, y + climb / 2 - 0.35, pz + sideways], size: [Math.hypot(run, climb), 0.7, 0.8], tilt: [0, -ox * slope], color: SHADE, solid: false },
    );
  }
  return blocks;
}

/** A stairway up all four faces. */
export const fourStairways = (spec: Omit<Stairway, 'toward'>): Block[] =>
  (['+z', '-z', '+x', '-x'] as const).flatMap((toward) => stairway({ ...spec, toward }));

/** A feathered serpent's head resting on the ground, its jaws open towards `facing`. */
export function serpentHead([x, y, z]: [number, number, number], facing: XZ, size = 1): Block[] {
  const yaw = Math.atan2(facing[0], facing[1]);
  const ahead = (d: number): XZ => [x + facing[0] * d * size, z + facing[1] * d * size];
  const [jx, jz] = ahead(0.9);
  const [tx, tz] = ahead(1.1);
  const [ex, ez] = ahead(0.3);
  return [
    { at: [x, y, z], size: [1.4 * size, 1.2 * size, 1.8 * size], yaw, color: SHADE },
    { at: [jx, y + 0.1 * size, jz], size: [1.2 * size, 0.35 * size, 0.6 * size], yaw, color: DARK, solid: false },
    { at: [tx, y + 0.5 * size, tz], size: [1.3 * size, 0.45 * size, 0.5 * size], yaw, color: STONE, solid: false },
    { at: [ex, y + 1.2 * size, ez], size: [1.5 * size, 0.5 * size, 1.2 * size], yaw, taper: 0.8, color: STONE, solid: false },
    ...[-1, 1].map((side): Block => {
      const along = 0.45 * side * size;
      return { at: [ex + Math.cos(yaw) * along, y + 1.05 * size, ez - Math.sin(yaw) * along], size: [0.18 * size, 0.18 * size, 0.1 * size], yaw, color: JADE, solid: false };
    }),
  ];
}

/** A serpent column: the head on the floor, the body as the shaft and the rattle tail as the capital. */
export function serpentColumn([x, y, z]: [number, number, number], height: number, facing: XZ): Block[] {
  const yaw = Math.atan2(facing[0], facing[1]);
  return [
    { at: [x, y, z], size: [0.7, height, 0.7], yaw, color: STONE },
    { at: [x + facing[0] * 0.55, y, z + facing[1] * 0.55], size: [0.8, 0.45, 0.5], yaw, color: SHADE, solid: false },
    { at: [x + facing[0] * 0.75, y + 0.05, z + facing[1] * 0.75], size: [0.6, 0.15, 0.2], yaw, color: DARK, solid: false },
    { at: [x, y + height - 0.5, z], size: [0.9, 0.5, 0.9], yaw, color: SHADE, solid: false },
    ...[0.3, 0.55, 0.8].map((at): Block => ({ at: [x, y + height * at, z], size: [0.74, 0.12, 0.74], yaw, color: PALE, solid: false })),
  ];
}

/** A square pillar with a band of carved warriors on each face. */
export function pillar([x, y, z]: [number, number, number], height: number, look: Pick<Block, 'solid'> = {}): Block[] {
  return [
    { at: [x, y, z], size: [0.9, height, 0.9], color: STONE, ...look },
    { at: [x, y + height * 0.25, z], size: [0.94, height * 0.4, 0.94], color: PALE, solid: false },
    { at: [x, y + height - 0.3, z], size: [1.1, 0.3, 1.1], color: SHADE, solid: false },
  ];
}

/** One piece of a round wall: a wedge between two radii, turned to face the middle. */
export const wedge = ([cx, cz]: XZ, angle: number, r: Span, count: number, y: Span, look: Look): Block => {
  const mid = (r[0] + r[1]) / 2;
  return {
    at: [cx + Math.cos(angle) * mid, y[0], cz + Math.sin(angle) * mid],
    size: [r[1] - r[0], y[1] - y[0], 2 * r[1] * Math.tan(Math.PI / count) + 0.04],
    yaw: -angle,
    ...look,
  };
};

/** A round wall of `count` pieces, the gaps where `open` says between which heights the piece at that angle is cut away. */
export function roundWall(at: XZ, r: Span, count: number, y: Span, look: Look, open: (angle: number) => Span | null = () => null, turn = 0): Block[] {
  const blocks: Block[] = [];
  for (let i = 0; i < count; i++) {
    const angle = turn + (i / count) * Math.PI * 2;
    const gap = open(angle);
    if (!gap) {
      blocks.push(wedge(at, angle, r, count, y, look));
      continue;
    }
    if (gap[0] > y[0]) blocks.push(wedge(at, angle, r, count, [y[0], gap[0]], look));
    if (gap[1] < y[1]) blocks.push(wedge(at, angle, r, count, [gap[1], y[1]], look));
  }
  return blocks;
}

/** Whether two angles are within `within` of each other. */
export const near = (a: number, b: number, within: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < within;

/** Blocks built facing +x round the origin, set down at a point and turned by quarter turns (1 turns +x to -z). */
export function setDown(blocks: Block[], [px, y, pz]: [number, number, number], quarter: number): Block[] {
  const angle = (quarter * Math.PI) / 2;
  const [cos, sin] = [Math.round(Math.cos(angle)), Math.round(Math.sin(angle))];
  return blocks.map((block) => {
    const [x, by, z] = block.at;
    return { ...block, at: [px + x * cos + z * sin, by + y, pz - x * sin + z * cos], yaw: (block.yaw ?? 0) + angle };
  });
}

/**
 * A Chac Mool, built facing +x at the origin: on its back, propped on its
 * elbows, knees up, a dish on its stomach and its head turned to the side.
 * It lies on a base too high to step onto.
 */
export function chacMool(figure = SHADE): Block[] {
  return [
    { at: [0, 0, 0], size: [2.3, 0.5, 0.9], color: STONE },
    { at: [0.1, 0.5, 0], size: [0.7, 0.4, 0.62], color: figure, solid: false },
    { at: [-0.35, 0.65, 0], size: [0.95, 0.34, 0.6], tilt: [0, -0.5], color: figure, solid: false },
    ...[-1, 1].map((side): Block => ({ at: [-0.75, 0.5, side * 0.36], size: [0.5, 0.42, 0.16], color: figure, solid: false })),
    { at: [-0.95, 0.97, -0.04], size: [0.42, 0.44, 0.44], yaw: 0.25, color: figure, solid: false },
    { at: [-0.95, 1.41, -0.04], size: [0.5, 0.1, 0.5], yaw: 0.25, color: STONE, solid: false },
    { at: [-0.97, 1.11, -0.27], size: [0.26, 0.12, 0.04], yaw: 0.25, color: PALETTE.ink, solid: false },
    ...[-1, 1].flatMap((side): Block[] => [
      { at: [0.5, 0.7, side * 0.17], size: [0.6, 0.2, 0.22], tilt: [0, 0.75], color: figure, solid: false },
      { at: [0.78, 0.5, side * 0.17], size: [0.2, 0.62, 0.2], color: figure, solid: false },
      { at: [0.92, 0.5, side * 0.17], size: [0.3, 0.12, 0.22], color: figure, solid: false },
    ]),
    { at: [-0.15, 0.97, 0], size: [0.5, 0.1, 0.5], sides: 8, color: figure, solid: false },
    { at: [-0.15, 1.07, 0], size: [0.38, 0.02, 0.38], sides: 8, color: PALETTE.ink, solid: false },
  ];
}

/** The red jaguar throne, built facing -z at the origin, with jade eyes and spots. */
export function jaguarThrone(): Block[] {
  return [
    ...[-1, 1].flatMap((side) => [-0.45, 0.45].map((dz): Block => ({ at: [side * 0.28, 0, dz], size: [0.2, 0.55, 0.2], color: RED, solid: false }))),
    { at: [0, 0.5, 0.05], size: [0.76, 0.48, 1.3], color: RED },
    { at: [0, 0.72, -0.78], size: [0.6, 0.5, 0.5], color: RED, solid: false },
    { at: [0, 0.76, -1.08], size: [0.36, 0.26, 0.2], color: PALETTE.redSandstoneShade, solid: false },
    ...[-1, 1].map((side): Block => ({ at: [side * 0.2, 1.22, -0.74], size: [0.14, 0.16, 0.1], color: RED, solid: false })),
    ...[-1, 1].map((side): Block => ({ at: [side * 0.15, 1.04, -1.04], size: [0.11, 0.11, 0.04], color: PALETTE.turquoise, solid: false })),
    { at: [0, 0.62, 0.72], size: [0.12, 0.12, 0.6], tilt: [0.9, 0], color: RED, solid: false },
    ...[[-0.18, -0.3], [0.2, -0.05], [-0.12, 0.25], [0.18, 0.45], [0, 0.05]].map(([dx, dz]): Block => ({
      at: [dx, 0.98, dz], size: [0.16, 0.03, 0.16], sides: 6, color: PALETTE.turquoise, solid: false,
    })),
  ];
}

/** Painted figures along a wall: a strip of coloured panels just proud of it, along x or z. */
export function mural(from: XZ, to: XZ, y: Span, offset: XZ, colors: readonly string[]): Block[] {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const count = Math.max(1, Math.round(length / 0.9));
  const alongX = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]);
  return Array.from({ length: count }, (_, i): Block => {
    const t = (i + 0.5) / count;
    const x = from[0] + (to[0] - from[0]) * t + offset[0];
    const z = from[1] + (to[1] - from[1]) * t + offset[1];
    const tall = 0.5 + ((i * 37) % 5) * 0.08;
    return {
      at: [x, y[0] + ((i * 13) % 3) * 0.08, z],
      size: alongX ? [length / count - 0.12, (y[1] - y[0]) * tall, 0.04] : [0.04, (y[1] - y[0]) * tall, length / count - 0.12],
      color: colors[i % colors.length],
      solid: false,
    };
  });
}
