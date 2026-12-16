import { BoxGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { CROSSING_X, RAILS_Z, YARD_HEIGHT } from './terrain';

const HALF_LENGTH = 33;
const GAUGE = 1.5;
const SLEEPER_GAP = 1.15;

const sleepers = Array.from({ length: Math.floor((HALF_LENGTH * 2) / SLEEPER_GAP) }, (_, index): Block => ({
  at: [-HALF_LENGTH + index * SLEEPER_GAP, -0.04, hashPoint(index, 0, 0) * 0.08],
  size: [0.34, 0.14, 2.5],
  yaw: hashPoint(0, index, 0) * 0.05,
  color: PALETTE.woodDark,
  solid: false,
}));

const rails = [-1, 1].map((side): Block => ({
  at: [0, 0.08, (side * GAUGE) / 2],
  size: [HALF_LENGTH * 2, 0.15, 0.12],
  color: ({ normal }) => (normal.y > 0.5 ? PALETTE.steel : PALETTE.rustedSteel),
  solid: false,
}));

function wagon(x: number, body: string): Block[] {
  const wheels = [-1.7, -0.8, 0.8, 1.7].flatMap((along) =>
    [-1, 1].map((side): Block => ({
      at: [x + along, 0.6, (side * GAUGE) / 2 - 0.08],
      size: [0.78, 0.16, 0.78],
      sides: 9,
      tilt: [Math.PI / 2, 0],
      color: PALETTE.steelDark,
      solid: false,
    })),
  );
  return [
    ...wheels,
    { at: [x, 0.75, 0], size: [5.2, 0.24, 1.9], color: PALETTE.steelDark },
    { at: [x, 0.99, 0], size: [4.9, 1.55, 2], color: body },
    { at: [x, 2.54, 0], size: [5.1, 0.14, 2.2], color: PALETTE.rustedSteel },
    ...[-1.6, 0, 1.6].flatMap((along) =>
      [-1, 1].map((side): Block => ({
        at: [x + along, 0.99, side * 1.02],
        size: [0.16, 1.55, 0.1],
        color: PALETTE.steelDark,
        solid: false,
      })),
    ),
  ];
}

/** Planks laid level with the rails, so the path can cross. */
const crossing = [-1.15, -0.38, 0, 0.38, 1.15].map((z): Block => ({
  at: [CROSSING_X, 0.04, z], size: [2.8, 0.12, Math.abs(z) > 1 ? 0.5 : 0.34], color: PALETTE.wood, wear: 0.015, solid: false,
}));

/** Destinations chalked on the wagon's side, each one ticked off below. */
const chalk = () =>
  merge(
    [0.62, 0.5, 0.56, 0.4, 0.7].flatMap((length, index) => {
      const y = 2.15 - index * 0.2;
      return [
        place(paint(new BoxGeometry(length, 0.05, 0.015), PALETTE.petalWhite), { at: [length / 2, y, 0] }),
        place(paint(new BoxGeometry(0.05, 0.09, 0.015), PALETTE.petalWhite), { at: [0.95, y, 0], rotate: [0, 0, -0.5] }),
      ];
    }),
  );

const BLOCKS: Block[] = [
  ...crossing,
  ...sleepers,
  ...rails,
  ...wagon(-13, PALETTE.brick),
  ...wagon(-18.8, PALETTE.scarf),
];

/** Rails across the whole yard, with two wagons still waiting. */
export function Railway() {
  const marks = useDisposable(chalk);
  return (
    <group position={[0, YARD_HEIGHT, RAILS_Z]}>
      <Blocks blocks={BLOCKS} />
      <Inspectable
        id="iron-district.wagon"
        prompt="Read the chalk marks"
        position={[-12.7, 0, 1.01]}
        focusOffset={[0.5, 1.7, 0]}
        bodyRadius={0.7}
        markerOffset={0.65}
        inspection={{
          title: 'Chalk on the wagon',
          text: [
            'A delivery list, with every line ticked: the temple, the desert, the lake, the yard, and “the place with the glowing plants”.',
            'Underneath, in smaller letters: “Handle gently. It is somebody’s way home.”',
          ],
        }}
      >
        <mesh geometry={marks} material={facetMaterial} />
      </Inspectable>
    </group>
  );
}
