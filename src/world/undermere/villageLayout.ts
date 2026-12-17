import { VILLAGE } from './layout';

/** The house that stands open, relative to the village. Its door faces +X. */
export const HEARTH = {
  x: -3, z: 0,
  /** From the middle to the inside of a wall. */
  reach: 2.9, thick: 0.35, tall: 2.7, floor: 0.14,
  door: { width: 1.5, top: 2.35 },
} as const;

/** How far indoors a point in the world is. */
export function shelterAt(x: number, y: number, z: number): number {
  const reach = Math.hypot(x - VILLAGE.x - HEARTH.x, z - VILLAGE.z - HEARTH.z);
  return reach < HEARTH.reach && y < VILLAGE.height + HEARTH.tall ? 0.6 : 0;
}
