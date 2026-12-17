import { facetMaterial } from '@/art/materials';
import { merge, place } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { blockGeometry, Blocks, type Block } from '@/world/shared/Blocks';
import { MURAL } from './layout';

/* Here y = 0 is the ground, and the painted faces look towards +Z before the whole is turned. */

const SLAB = { width: 2.3, tall: 2.9, deep: 0.5 };

const slabs: Block[] = [-1, 0, 1].map((index) => ({
  at: [index * 2.55, -0.4, Math.abs(index) * 0.5],
  size: [SLAB.width, SLAB.tall + 0.4 - Math.abs(index) * 0.25, SLAB.deep],
  yaw: -index * 0.36, taper: 0.97, wear: 0.015,
  color: PALETTE.merePath,
}));

type Mark = readonly [x: number, y: number, width: number, tall: number, color: string, sides?: number];

/** Flat coloured pieces, laid out facing +Z and then turned to lie on one slab. */
const painted = (slab: number, marks: readonly Mark[]) =>
  place(
    merge(marks.map(([x, y, width, tall, color, sides], index) =>
      // Each a hair in front of the last, so that they never flicker
      blockGeometry(sides
        ? { at: [x, y, index * 0.003], size: [width, 0.05, 0], sides, tilt: [Math.PI / 2, 0], color }
        : { at: [x, y, index * 0.003], size: [width, tall, 0.05], color }, index),
    )),
    { at: [0, 0, SLAB.deep / 2] },
  ).rotateY(-slab * 0.36).translate(slab * 2.55, 0, Math.abs(slab) * 0.5);

const paintings = () => merge([
  // The square overhead: a sun, two houses and a very dry well
  painted(-1, [
    [0.6, 2, 0.5, 0, PALETTE.petalGold, 9], [0, 0.6, 1.9, 0.1, PALETTE.rust],
    [-0.65, 0.7, 0.5, 0.5, PALETTE.rustDeep], [0.7, 0.7, 0.4, 0.35, PALETTE.rustDeep],
    [0.05, 0.7, 0.34, 0.2, PALETTE.mesa], [-0.3, 0.7, 0.07, 0.3, PALETTE.ink], [0.36, 0.7, 0.07, 0.3, PALETTE.ink],
  ]),
  // The well itself, with a rope, and something small going up it
  painted(0, [
    [0, 2.15, 1.9, 0.1, PALETTE.rust], [0, 0.45, 0.62, 1.72, PALETTE.mereRockDeep], [0, 0.45, 0.05, 1.9, PALETTE.rope],
    [0, 1.2, 0.24, 0.24, PALETTE.turquoise], [0, 0.35, 1.9, 0.1, PALETTE.mereWater],
  ]),
  // The lake, the low moon, and neighbours of both sizes
  painted(1, [
    [-0.35, 1.95, 0.56, 0, PALETTE.mereMoon, 9], [0, 0.5, 1.9, 0.12, PALETTE.mereWater],
    [-0.6, 0.62, 0.1, 0.24, PALETTE.turquoise], [-0.35, 0.62, 0.1, 0.28, PALETTE.turquoise],
    [0.2, 0.62, 0.14, 0.56, PALETTE.rustDeep], [0.5, 0.62, 0.14, 0.6, PALETTE.rustDeep], [0.76, 0.62, 0.1, 0.25, PALETTE.turquoise],
  ]),
]);

/** What happened here, for anyone who cannot read the language. */
export function Mural() {
  const paintwork = useDisposable(paintings);
  return (
    <group position={[MURAL.x, MURAL.height, MURAL.z]} rotation-y={-Math.PI * 0.72}>
      <Inspectable
        id="undermere.mural"
        prompt="Look at the painted stones"
        focusOffset={[0, 1.4, 0.3]}
        reach={3.6}
        bodyRadius={1}
        markerOffset={1.75}
        inspection={{
          title: 'The painted stones',
          text: [
            'Three pictures. In the first, small figures stand around a dry well under a hard sun. In the second, a blue jar goes up a rope. In the third, tall people and short people share a lake under one moon.',
            'There is a fourth stone, smoothed and blank, with the paints still beside it.',
          ],
        }}
      >
        <Blocks blocks={slabs} />
        <mesh geometry={paintwork} material={facetMaterial} />
      </Inspectable>
      <Blocks
        blocks={[
          { at: [5.1, -0.4, 1.6], size: [2, 2.3, 0.45], yaw: -0.75, taper: 0.94, wear: 0.06, color: PALETTE.merePath },
          { at: [4.3, -0.02, 2.5], size: [0.26, 0.2, 0], sides: 6, color: PALETTE.turquoise },
          { at: [4.7, -0.02, 2.8], size: [0.24, 0.17, 0], sides: 6, color: PALETTE.petalGold },
          { at: [4.2, -0.02, 2.95], size: [0.24, 0.18, 0], sides: 6, color: PALETTE.rust },
        ]}
      />
    </group>
  );
}
