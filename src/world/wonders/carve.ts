import { blockSpanning, type Block } from '@/world/shared/Blocks';

/*
 * Solid masonry with rooms cut out of it. A storey is a rectangle of solid
 * stone less the rectangles of its rooms, passages and doorways; this turns
 * that into as few blocks as it can, so each storey is a handful of colliders
 * rather than one per wall.
 */

export type Span = readonly [number, number];

export interface Rect {
  x: Span;
  z: Span;
}

type Look = Pick<Block, 'color' | 'wear' | 'solid'>;

const inside = ({ x, z }: Rect, px: number, pz: number) => px > x[0] && px < x[1] && pz > z[0] && pz < z[1];

/** The outline, less the holes, between two heights. */
export function carve(outline: Rect, holes: readonly Rect[], y: Span, look: Look): Block[] {
  const cuts = (axis: 'x' | 'z') =>
    [...new Set([outline, ...holes].flatMap((rect) => rect[axis]).map((v) => Math.min(Math.max(v, outline[axis][0]), outline[axis][1])))].sort((a, b) => a - b);
  const xs = cuts('x');
  const zs = cuts('z');
  // Runs of solid cells along x, row by row
  const rows: Span[][] = [];
  for (let j = 0; j < zs.length - 1; j++) {
    const mz = (zs[j] + zs[j + 1]) / 2;
    const runs: Span[] = [];
    let start: number | null = null;
    for (let i = 0; i < xs.length - 1; i++) {
      const mx = (xs[i] + xs[i + 1]) / 2;
      const solid = inside(outline, mx, mz) && !holes.some((hole) => inside(hole, mx, mz));
      if (solid && start === null) start = xs[i];
      if (!solid && start !== null) {
        runs.push([start, xs[i]]);
        start = null;
      }
    }
    if (start !== null) runs.push([start, xs[xs.length - 1]]);
    rows.push(runs);
  }
  // Rows with the same run carry on into one block
  const blocks: Block[] = [];
  const open = new Map<string, number>();
  const close = (key: string, from: number, to: number) => {
    const [x0, x1] = key.split(',').map(Number);
    blocks.push(blockSpanning([x0, x1], y, [zs[from], zs[to]], look));
  };
  for (let j = 0; j <= rows.length; j++) {
    const here = new Set((rows[j] ?? []).map(([a, b]) => `${a},${b}`));
    for (const [key, from] of [...open]) {
      if (!here.has(key)) {
        close(key, from, j);
        open.delete(key);
      }
    }
    for (const key of here) if (!open.has(key)) open.set(key, j);
  }
  return blocks;
}

/** A rectangle turned about the origin by quarter turns: 1 takes +z to +x, 2 to -z, 3 to -x. */
export function turn({ x, z }: Rect, quarter: number): Rect {
  const corners = [[x[0], z[0]], [x[1], z[1]]].map(([px, pz]) => {
    let [a, b] = [px, pz];
    for (let k = 0; k < ((quarter % 4) + 4) % 4; k++) [a, b] = [b, -a];
    return [a, b];
  });
  return {
    x: [Math.min(corners[0][0], corners[1][0]), Math.max(corners[0][0], corners[1][0])],
    z: [Math.min(corners[0][1], corners[1][1]), Math.max(corners[0][1], corners[1][1])],
  };
}

/** The same rectangle in all four quarters. */
export const allTurns = (rect: Rect): Rect[] => [0, 1, 2, 3].map((quarter) => turn(rect, quarter));

/** A rectangle and its mirror across x = 0. */
export const mirrored = (rect: Rect): Rect[] => [rect, { x: [-rect.x[1], -rect.x[0]], z: rect.z }];

export const rect = (x: Span, z: Span): Rect => ({ x, z });
export const span = (rect: Rect, y: Span, look: Look): Block => blockSpanning(rect.x, y, rect.z, look);

/** A room cut out of solid rock: where it is and between which heights. */
export interface Room {
  rect: Rect;
  y: Span;
}

/**
 * Solid rock between two heights with rooms of different heights cut out of it,
 * sliced wherever a room starts or stops so each slice is carved once.
 */
export function hollow(outline: Rect, rooms: readonly Room[], y: Span, look: Look): Block[] {
  const levels = [...new Set([y[0], y[1], ...rooms.flatMap((room) => room.y)])]
    .filter((level) => level >= y[0] && level <= y[1])
    .sort((a, b) => a - b);
  const blocks: Block[] = [];
  for (let i = 0; i < levels.length - 1; i++) {
    const [from, to] = [levels[i], levels[i + 1]];
    const holes = rooms.filter((room) => room.y[0] <= from && room.y[1] >= to).map((room) => room.rect);
    blocks.push(...carve(outline, holes, [from, to], look));
  }
  return blocks;
}
