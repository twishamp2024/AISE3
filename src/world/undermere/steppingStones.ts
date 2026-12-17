import { hashPoint } from '@/art/random';
import { CROSSINGS, STEPPING_STONE } from './layout';

type Point2 = readonly [x: number, z: number];

/** Evenly spaced along each crossing, and a little out of line. */
export function steppingStones(): Point2[] {
  return CROSSINGS.flatMap((line) => {
    const lengths = line.slice(1).map(([x, z], index) => Math.hypot(x - line[index][0], z - line[index][1]));
    const total = lengths.reduce((sum, length) => sum + length, 0);
    const count = Math.round(total / STEPPING_STONE.spacing);
    return Array.from({ length: count + 1 }, (_, step): Point2 => {
      let left = (step / count) * total;
      let leg = 0;
      while (leg < lengths.length - 1 && left > lengths[leg]) left -= lengths[leg++];
      const [[ax, az], [bx, bz]] = [line[leg], line[leg + 1]];
      const t = left / lengths[leg];
      return [ax + (bx - ax) * t + hashPoint(step, leg, ax) * 0.14, az + (bz - az) * t];
    });
  });
}
