import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { RAILS_Z, YARD_HEIGHT } from './terrain';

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

const BLOCKS: Block[] = [
  ...sleepers,
  ...rails,
  ...wagon(-13, PALETTE.brick),
  ...wagon(-18.8, PALETTE.scarf),
];

/** Rails across the whole yard, with two wagons still waiting. */
export function Railway() {
  return (
    <group position={[0, YARD_HEIGHT, RAILS_Z]}>
      <Blocks blocks={BLOCKS} />
    </group>
  );
}
