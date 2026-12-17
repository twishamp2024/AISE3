import {
  BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, OctahedronGeometry, TorusGeometry, Vector3,
} from 'three';
import { merge, paint, place } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { lerp, smoothstep } from '@/lib/math';
import { WELL } from '@/world/red-frontier/settlementLayout';
import { DEPTH, SHAFT } from './passage';

/** Height of each course of stone. */
const COURSE = 0.78;
const KNOT_SPACING = 1.5;
const ROPE_RADIUS = 0.032;

const LIGHT_FROM = new Vector3(0.5, 0.35, 0.8).normalize();

/** From the rope to the wall, at a height in the well. */
export const widthAt = (y: number) =>
  lerp(SHAFT.radius, SHAFT.neck + 0.12, smoothstep(SHAFT.shoulder, -0.35, y));

/** Desert stone at the top, blue rock at the bottom, and hardly anything to see between. */
function stoneColor({ center, normal }: { center: Vector3; normal: Vector3 }): Color {
  const { x, y, z } = center;
  const patch = hashPoint(Math.round(x * 2), Math.round(y / COURSE), Math.round(z * 2), 8);
  const daylight = smoothstep(-8.5, 0, y);
  const glow = smoothstep(-10.5, SHAFT.bottom, y);
  const stone = daylight > 0
    ? new Color(patch > 0.25 ? PALETTE.mesaLight : patch > -0.4 ? PALETTE.adobeShade : PALETTE.mesa)
    : new Color(patch > 0.2 ? PALETTE.mereRockLight : PALETTE.mereRock);
  // Nothing in here is lit by the world outside, so both worlds see the same walls.
  const facing = 0.86 + 0.14 * normal.dot(LIGHT_FROM);
  return new Color(PALETTE.shaftDark).lerp(stone, Math.max(daylight * 0.85, glow * 0.75)).multiplyScalar(facing);
}

/** The inside of the shaft, seen only from within. Both worlds build exactly this. */
export function shaftGeometry(): BufferGeometry {
  const heights = [0.05, -0.35, -0.85];
  for (let y: number = SHAFT.shoulder; y > SHAFT.bottom + 0.2; y -= COURSE) heights.push(y);
  heights.push(SHAFT.bottom - 0.25);

  const corner = (row: number, index: number): number[] => {
    const column = index % SHAFT.sides;
    const y = heights[row];
    const angle = (column / SHAFT.sides) * Math.PI * 2;
    const rough = row === 0 || row === heights.length - 1 ? 0 : 0.05;
    const radius = widthAt(y) + hashPoint(column, row, 0, 15) * rough;
    return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
  };
  const positions: number[] = [];
  for (let row = 1; row < heights.length; row++) {
    for (let index = 0; index < SHAFT.sides; index++) {
      const [a, b] = [corner(row - 1, index), corner(row - 1, index + 1)];
      const [c, d] = [corner(row, index), corner(row, index + 1)];
      positions.push(...((row + index) % 2 ? [...a, ...b, ...c, ...b, ...d, ...c] : [...a, ...b, ...d, ...a, ...d, ...c]));
    }
  }
  const shell = new BufferGeometry();
  shell.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  return paint(shell, stoneColor, 0.02);
}

/** One rope all the way, so each world shows its own part of the same thing. */
export function ropeGeometry(): BufferGeometry {
  const length = WELL.beam + DEPTH;
  const knots = Math.floor((DEPTH - 0.6) / KNOT_SPACING);
  return merge([
    place(
      paint(new CylinderGeometry(ROPE_RADIUS, ROPE_RADIUS, length, 5, Math.round(length * 3)), ({ center }) =>
        Math.sin(center.y * 26 + Math.atan2(center.x, center.z)) > 0 ? PALETTE.rope : PALETTE.woodDark, 0.02),
      { at: [0, WELL.beam - length / 2, 0] },
    ),
    ...Array.from({ length: knots }, (_, index) =>
      place(paint(new OctahedronGeometry(0.075, 1), PALETTE.rope), { at: [0, 0.3 - index * KNOT_SPACING, 0], scale: [1, 1.3, 1] }),
    ),
    // What is left over lies coiled at the foot
    ...[0, 1].map((turn) =>
      place(paint(new TorusGeometry(0.24 - turn * 0.06, 0.035, 4, 10), PALETTE.rope), {
        at: [0.03 * turn, 0.04 + turn * 0.06 - DEPTH, 0], rotate: [Math.PI / 2, 0, turn],
      }),
    ),
  ]);
}

/** A glowing disc: what light from the far end of a shaft looks like. */
export const endOfShaft = (radius: number, edge: string, heart: string, facing: 'up' | 'down') =>
  merge([
    paint(new CircleGeometry(radius, SHAFT.sides), edge, 0.03),
    ...[0.72, 0.42].map((share, index) =>
      place(paint(new CircleGeometry(radius * share, SHAFT.sides - 2 - index), new Color(edge).lerp(new Color(heart), 0.5 + index * 0.5), 0.03), {
        at: [0, 0, 0.02 * (index + 1)],
      }),
    ),
  ]).rotateX(facing === 'up' ? -Math.PI / 2 : Math.PI / 2);
