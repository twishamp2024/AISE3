import type { FacetColor } from '@/art/geometry';
import { blockSpanning, type Block } from '@/world/shared/Blocks';

/*
 * Small builders that every Wonder shares. Each returns blocks, so a whole
 * monument is still one merged mesh with simple colliders.
 */

type Span = readonly [from: number, to: number];
type Look = Pick<Block, 'color' | 'wear' | 'solid'>;

/**
 * A slab with rectangular holes cut right through it, split into as few boxes
 * as a grid allows. For floors with stairwells, or masonry with passages in it.
 */
export function holed(x: Span, y: Span, z: Span, holes: readonly { x: Span; z: Span }[], look: Look): Block[] {
  const cuts = (span: Span, pick: (hole: (typeof holes)[number]) => Span) =>
    [...new Set([span[0], span[1], ...holes.flatMap((hole) => pick(hole)).filter((value) => value > span[0] && value < span[1])])].sort((a, b) => a - b);
  const xs = cuts(x, (hole) => hole.x);
  const zs = cuts(z, (hole) => hole.z);
  const inHole = (cx: number, cz: number) =>
    holes.some((hole) => cx > hole.x[0] && cx < hole.x[1] && cz > hole.z[0] && cz < hole.z[1]);

  const blocks: Block[] = [];
  for (let row = 0; row < zs.length - 1; row++) {
    let start: number | null = null;
    for (let column = 0; column <= xs.length - 1; column++) {
      const solid = column < xs.length - 1 && !inHole((xs[column] + xs[column + 1]) / 2, (zs[row] + zs[row + 1]) / 2);
      if (solid && start === null) start = column;
      if (!solid && start !== null) {
        blocks.push(blockSpanning([xs[start], xs[column]], y, [zs[row], zs[row + 1]], look));
        start = null;
      }
    }
  }
  return blocks;
}

interface Stairs {
  /** Where the first step starts, at its middle. */
  x: number;
  z: number;
  /** Which way the stairs climb. */
  toward: '+x' | '-x' | '+z' | '-z';
  y: number;
  steps: number;
  rise: number;
  tread: number;
  width: number;
  color: FacetColor;
}

/** A flight of solid steps. Each step reaches down to the start, so nothing can be walked under. */
export function stairs({ x, z, toward, y, steps, rise, tread, width, color }: Stairs): Block[] {
  const sign = toward[0] === '+' ? 1 : -1;
  return Array.from({ length: steps }, (_, index) => {
    const near = index * tread * sign;
    const far = (index + 1) * tread * sign;
    const run: Span = [Math.min(near, far), Math.max(near, far)];
    const top = y + (index + 1) * rise;
    return toward[1] === 'x'
      ? blockSpanning([x + run[0], x + run[1]], [y, top], [z - width / 2, z + width / 2], { color })
      : blockSpanning([x - width / 2, x + width / 2], [y, top], [z + run[0], z + run[1]], { color });
  });
}

/** Something repeated around a circle: `place` gets the angle and the point. */
export const around = <T>(count: number, radius: number, place: (angle: number, x: number, z: number, index: number) => T, turn = 0): T[] =>
  Array.from({ length: count }, (_, index) => {
    const angle = turn + (index / count) * Math.PI * 2;
    return place(angle, Math.cos(angle) * radius, Math.sin(angle) * radius, index);
  });

/** Something repeated around a rectangle, `every` metres apart, corners included. */
export function alongRect(halfX: number, halfZ: number, every: number): [number, number][] {
  const points: [number, number][] = [];
  const countX = Math.max(1, Math.round((halfX * 2) / every));
  const countZ = Math.max(1, Math.round((halfZ * 2) / every));
  for (let i = 0; i <= countX; i++) {
    const x = -halfX + (i / countX) * halfX * 2;
    points.push([x, -halfZ], [x, halfZ]);
  }
  for (let i = 1; i < countZ; i++) {
    const z = -halfZ + (i / countZ) * halfZ * 2;
    points.push([-halfX, z], [halfX, z]);
  }
  return points;
}

interface ColumnSpec {
  at: readonly [number, number, number];
  height: number;
  /** Across the shaft. */
  width: number;
  color: FacetColor;
  /** A Doric capital is a plain slab, an Ionic one wider with scrolls suggested. */
  order?: 'doric' | 'ionic' | 'plain';
  solid?: boolean;
}

/** A column with a base and a capital, standing on `at`. */
export function column({ at: [x, y, z], height, width, color, order = 'plain', solid = true }: ColumnSpec): Block[] {
  const cap = order === 'ionic' ? 0.16 : 0.12;
  const base = order === 'doric' ? 0 : height * 0.04;
  return [
    ...(base ? [{ at: [x, y, z], size: [width * 1.3, base, width * 1.3], color, solid: false } as Block] : []),
    { at: [x, y + base, z], size: [width, height - base - height * cap, width], sides: 10, taper: 0.88, color, solid },
    {
      at: [x, y + height * (1 - cap), z],
      size: [width * (order === 'ionic' ? 1.6 : 1.35), height * cap, width * 1.35],
      color, solid: false,
    },
  ];
}

/** A rectangle of columns, such as the colonnade round a temple. */
export const colonnade = (
  center: readonly [number, number, number], halfX: number, halfZ: number, every: number, spec: Omit<ColumnSpec, 'at'>,
) => alongRect(halfX, halfZ, every).flatMap(([x, z]) => column({ ...spec, at: [center[0] + x, center[1], center[2] + z] }));

/** A gabled roof: two sloping slabs meeting at a ridge that runs along `along`. */
export function gable(
  center: readonly [number, number, number], length: number, span: number, rise: number, color: FacetColor, along: 'x' | 'z' = 'x',
): Block[] {
  const [x, y, z] = center;
  const slope = Math.atan2(rise, span / 2);
  const slant = Math.hypot(rise, span / 2) + 0.3;
  return [-1, 1].map((side): Block =>
    along === 'x'
      ? { at: [x, y + rise / 2 - 0.1, z + (side * span) / 4], size: [length, 0.3, slant], tilt: [side * slope, 0], color, solid: false }
      : { at: [x + (side * span) / 4, y + rise / 2 - 0.1, z], size: [slant, 0.3, length], tilt: [0, -side * slope], color, solid: false },
  );
}
