import { PALETTE } from '@/art/palette';
import type { Block } from './Blocks';

/** A clay jar: a round body, a narrow neck and a rim. `y` is the ground under it. */
export const jar = (x: number, z: number, size: number, color: string, y = 0): Block[] => [
  { at: [x, y - 0.02, z], size: [0.5 * size, 0.45 * size, 0], sides: 8, taper: 1.45, color },
  { at: [x, y + 0.43 * size, z], size: [0.725 * size, 0.28 * size, 0], sides: 8, taper: 0.5, color },
  { at: [x, y + 0.71 * size, z], size: [0.42 * size, 0.1 * size, 0], sides: 8, taper: 1.15, color: PALETTE.canvas, solid: false },
];
