import { PALETTE } from '@/art/palette';
import type { Block } from '@/world/shared/Blocks';
import { hollow, turn, type Rect, type Room } from '../../carve';
import type { Point, XZ } from './layout';

/*
 * The sandstone everything at Petra is cut from, in its bands of rose, cream
 * and deep red, and a frame for carving a monument in its own coordinates
 * (front at z = 0, facing -z, the rock behind) and setting it into a cliff.
 */

export const ROSE = PALETTE.roseRock;
export const ROSE_LIGHT = PALETTE.roseRockLight;
export const ROSE_DEEP = PALETTE.roseRockDeep;
export const SHADOW = '#5a3029';
export const OCHRE = '#d9a35f';
export const MAUVE = '#b06f7c';
export const CREAM = '#f1dcc4';
export const TERRACOTTA = '#b9653f';

/** The colour of the rock at a height: bands of rose, light and deep. */
export const band = (y: number) => {
  const layer = ((Math.floor(y * 0.45 + Math.sin(y * 0.3) * 1.5) % 3) + 3) % 3;
  return layer === 0 ? ROSE : layer === 1 ? ROSE_LIGHT : ROSE_DEEP;
};

/** Solid rock with rooms cut out, each slice coloured for its height so the bands show on the walls. */
export const rockWithRooms = (outline: Rect, rooms: readonly Room[], y: readonly [number, number]): Block[] =>
  hollow(outline, rooms, y, { color: ROSE }).map((block) => ({ ...block, color: band(block.at[1] + block.size[1] / 2) }));

/** A monument's own frame: where its front's middle stands and which way it faces, by quarter turns from facing -z. */
export interface Frame {
  at: Point;
  quarter: number;
}

export function framed({ at: [fx, fy, fz], quarter }: Frame) {
  const angle = (quarter * Math.PI) / 2;
  const [cos, sin] = [Math.round(Math.cos(angle)), Math.round(Math.sin(angle))];
  const xz = ([x, z]: XZ): [number, number] => [fx + x * cos + z * sin, fz - x * sin + z * cos];
  return {
    rect: (rect: Rect): Rect => {
      const { x, z } = turn(rect, quarter);
      return { x: [x[0] + fx, x[1] + fx], z: [z[0] + fz, z[1] + fz] };
    },
    room: (rect: Rect, y: readonly [number, number]): Room => {
      const { x, z } = turn(rect, quarter);
      return { rect: { x: [x[0] + fx, x[1] + fx], z: [z[0] + fz, z[1] + fz] }, y: [y[0] + fy, y[1] + fy] };
    },
    point: ([x, y, z]: Point): Point => {
      const [wx, wz] = xz([x, z]);
      return [wx, y + fy, wz];
    },
    block: (block: Block): Block => {
      const [wx, wz] = xz([block.at[0], block.at[2]]);
      return { ...block, at: [wx, block.at[1] + fy, wz], yaw: (block.yaw ?? 0) + angle };
    },
  };
}

/** A box between two corners in a frame's own coordinates. */
export const box = (x: readonly [number, number], y: readonly [number, number], z: readonly [number, number], look: Pick<Block, 'color' | 'solid' | 'wear'>): Block => ({
  at: [(x[0] + x[1]) / 2, y[0], (z[0] + z[1]) / 2],
  size: [x[1] - x[0], y[1] - y[0], z[1] - z[0]],
  ...look,
});

/** A Nabataean crow-step crown: two half-rows of steps rising towards the middle, carved along the top of a front. */
export function crowSteps(width: number, top: number, color: string): Block[] {
  const blocks: Block[] = [];
  const step = width / 10;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const from = side * (width / 2 - k * step * 2);
      const x: [number, number] = side < 0 ? [from, from + step * 1.6] : [from - step * 1.6, from];
      for (let rise = 0; rise < 3; rise++) {
        const inset = rise * step * 0.25;
        blocks.push(box([x[0] + inset, x[1] - inset], [top + rise * 0.5, top + rise * 0.5 + 0.5], [-0.3, 0.3], { color, solid: false }));
      }
    }
  }
  return blocks;
}

/** Flat pilasters, a cornice and a door frame on a front, all carved in low relief. */
export function front(width: number, height: number, door: { width: number; top: number }, color: string, shade: string): Block[] {
  const half = width / 2;
  return [
    ...[-1, 1].map((side) => box([side * (half - 0.2) - 0.35, side * (half - 0.2) + 0.35], [0, height - 1.2], [-0.25, 0], { color, solid: false })),
    box([-half - 0.2, half + 0.2], [height - 1.2, height - 0.7], [-0.4, 0], { color: shade, solid: false }),
    box([-half, half], [height - 0.7, height - 0.3], [-0.25, 0], { color, solid: false }),
    box([-door.width / 2 - 0.35, door.width / 2 + 0.35], [door.top, door.top + 0.45], [-0.25, 0], { color: shade, solid: false }),
    ...[-1, 1].map((side) => box([side * (door.width / 2) - 0.2, side * (door.width / 2) + 0.2], [0.3, door.top], [-0.15, 0], { color: shade, solid: false })),
  ];
}
