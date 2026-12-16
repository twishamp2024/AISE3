import { BoxGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { YARD_HEIGHT } from './terrain';

const HALL = { width: 24, height: 6, depth: 10 };
const BAYS = 6;
const BAY = HALL.width / BAYS;

const pillars = Array.from({ length: BAYS + 1 }, (_, index): Block => ({
  at: [-HALL.width / 2 + index * BAY, 0, HALL.depth / 2],
  size: [0.6, HALL.height + 0.3, 0.6],
  color: PALETTE.brickDark,
}));

/** The saw-toothed roof of every old factory. */
const roof = Array.from({ length: BAYS }, (_, index): Block => ({
  at: [-HALL.width / 2 + (index + 0.5) * BAY, HALL.height + 0.55, 0],
  size: [BAY * 1.12, 0.25, HALL.depth + 0.6],
  tilt: [0, 0.42],
  color: ({ normal }) => (normal.y > 0.5 ? PALETTE.steel : PALETTE.steelDark),
}));

const chimney = (x: number, height: number): Block[] => [
  { at: [x, 0, -3], size: [2.2, height, 2.2], sides: 9, taper: 0.62, color: PALETTE.brick },
  { at: [x, height, -3], size: [1.65, 0.5, 1.65], sides: 9, color: PALETTE.steelDark },
  { at: [x, height * 0.72, -3], size: [1.85, 0.4, 1.85], sides: 9, color: PALETTE.canvas, solid: false },
];

const FACTORY: Block[] = [
  {
    at: [0, -0.3, 0],
    size: [HALL.width, HALL.height + 0.3, HALL.depth],
    color: ({ center }) => (center.y < 2 ? PALETTE.brickDark : PALETTE.brick),
  },
  ...pillars,
  ...roof,
  ...chimney(-14.4, 14),
  ...chimney(14.6, 11),
  // Loading doors, shut for good
  { at: [0, 0, HALL.depth / 2], size: [3.4, 4, 0.24], color: PALETTE.steel, solid: false },
  { at: [0, 4, HALL.depth / 2 + 0.3], size: [4.2, 0.3, 1.4], color: PALETTE.rustedSteel, solid: false },
];

/** A silent hall at the north end of the yard. */
export function Factory() {
  const windows = useDisposable(() =>
    merge(
      [-2.5, -1.5, 1.5, 2.5].flatMap((bay) =>
        [-0.75, 0.75].map((side) =>
          place(
            paint(new BoxGeometry(1.15, 1.9, 0.1), bay === 1.5 && side > 0 ? PALETTE.steelDark : PALETTE.lamp, 0.03),
            { at: [bay * BAY + side, 3.9, HALL.depth / 2 + 0.03] },
          ),
        ),
      ),
    ),
  );
  return (
    <group position={[0, YARD_HEIGHT, -19]}>
      <Blocks blocks={FACTORY} />
      <mesh geometry={windows} material={radiantMaterial} />
    </group>
  );
}
