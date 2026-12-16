import type { FacetInfo } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import type { Circle } from '@/world/shared/scatter';
import { stone } from './stone';
import { height } from './terrain';

const FACE = { x: 16.2, z: -3.4, yaw: -0.12 };

/** Ground to keep clear of trees. */
export const REMAINS: readonly Circle[] = [
  { x: 16, z: -1.5, radius: 4.6 },
  { x: 8.5, z: 4, radius: 2.4 },
  { x: 16, z: -9.5, radius: 2 },
  { x: 20.5, z: -11.5, radius: 2 },
  { x: 24.5, z: -13.5, radius: 2 },
];

/** Light where the carving faces out, darker where it turns away. */
const carved = ({ normal }: FacetInfo) =>
  normal.y > 0.85 ? PALETTE.moss : normal.z > 0.75 ? PALETTE.templeStone : PALETTE.templeShade;

const feature = (
  x: number, y: number, z: number, size: Block['size'], more: Partial<Block> = {},
): Block => ({ at: [x, y, z], size, color: carved, solid: false, ...more });

/** A calm, sleeping face, sunk to the chin and tipped slightly back. */
const FACE_BLOCKS: Block[] = [
  // Jaw widening to the cheeks, then the forehead
  { at: [0, -0.4, 0], size: [2.1, 1.6, 2], taper: 1.36, color: carved, wear: 0.05 },
  { at: [0, 1.2, 0], size: [2.86, 2, 2.72], taper: 0.92, color: carved, wear: 0.04 },
  // Headband and crown
  { at: [0, 2.9, 0], size: [3, 0.45, 2.95], color: stone, wear: 0.04 },
  { at: [0, 3.35, -0.1], size: [2.3, 0.7, 2.2], taper: 0.6, color: stone, wear: 0.06 },
  feature(0, 2.98, 1.46, [0.42, 0.3, 0.12], { color: PALETTE.moss }),
  // Brows, meeting the nose
  feature(-0.72, 2.28, 1.28, [1.08, 0.2, 0.34], { tilt: [0, 0.08] }),
  feature(0.72, 2.28, 1.28, [1.08, 0.2, 0.34], { tilt: [0, -0.08] }),
  feature(0, 1.22, 1.3, [0.66, 1.2, 0.8], { taper: 0.42 }),
  // Closed eyes: a rounded lid above a dark line
  ...[-0.74, 0.74].flatMap((x) => [
    feature(x, 1.83, 1.24, [0.84, 0.34, 0.34], { taper: 0.72 }),
    feature(x, 1.75, 1.26, [0.9, 0.09, 0.34], { color: PALETTE.templeDeep }),
  ]),
  // Lips, with the corners turned up a little
  feature(0, 0.86, 1.28, [0.9, 0.15, 0.36], { taper: 0.8 }),
  feature(0, 0.78, 1.28, [1.02, 0.07, 0.33], { color: PALETTE.templeDeep }),
  feature(0, 0.6, 1.24, [0.74, 0.18, 0.36]),
  feature(-0.56, 0.81, 1.25, [0.2, 0.07, 0.3], { color: PALETTE.templeDeep, tilt: [0, -0.5] }),
  feature(0.5, 0.81, 1.25, [0.2, 0.07, 0.3], { color: PALETTE.templeDeep, tilt: [0, 0.5] }),
  // Long ears
  { at: [-1.5, 0.7, -0.1], size: [0.32, 1.75, 0.72], color: carved, wear: 0.04 },
  { at: [1.5, 0.7, -0.1], size: [0.32, 1.75, 0.72], color: carved, wear: 0.04 },
];

/** Blocks here give their height above the ground, whatever the ground does. */
const grounded = (block: Block): Block => ({
  ...block,
  at: [block.at[0], height(block.at[0], block.at[2]) + block.at[1], block.at[2]],
});

const pier = (x: number, z: number, tall: number) =>
  grounded({ at: [x, -0.6, z], size: [1.6, tall + 0.6, 1.6], yaw: -0.46, taper: 0.82, color: stone, wear: 0.09 });

const SCATTERED: Block[] = [
  // A gateway over the eastern path that lost its top
  grounded({ at: [8.1, -0.5, 6.2], size: [0.95, 3.7, 0.95], taper: 0.9, color: stone, wear: 0.07 }),
  grounded({ at: [8.6, -0.5, 2], size: [0.95, 2.2, 0.95], taper: 0.9, color: stone, wear: 0.09 }),
  grounded({ at: [10.6, -0.15, 6.6], size: [2.9, 0.65, 0.9], yaw: 0.6, color: stone, wear: 0.07 }),
  // An aqueduct that once fed the courtyard
  pier(16, -9.5, 5),
  pier(20.5, -11.5, 4.6),
  pier(24.5, -13.5, 2.4),
  { at: [18.2, 5.35 + height(16, -9.5) - 0.4, -10.5], size: [6, 0.6, 1.5], yaw: 0.42, color: stone, wear: 0.06 },
  grounded({ at: [22.6, -0.2, -9.6], size: [2.2, 0.7, 1.3], yaw: 0.9, color: stone, wear: 0.08 }),
  // Drums of a fallen column
  grounded({ at: [13.6, 0.3, 4.6], size: [0.85, 1, 0.85], sides: 8, tilt: [Math.PI / 2, 0], yaw: 0.4, color: stone, wear: 0.04 }),
  grounded({ at: [14.9, 0.3, 5.1], size: [0.85, 0.9, 0.85], sides: 8, tilt: [Math.PI / 2, 0], yaw: 0.7, color: stone, wear: 0.04 }),
  grounded({ at: [15.8, -0.2, 6.1], size: [0.9, 0.6, 0.9], sides: 8, color: stone, wear: 0.05 }),
];

/** What is left of the settlement east of the temple. */
export function Remains() {
  const ground = height(FACE.x, FACE.z);
  return (
    <>
      <Blocks blocks={SCATTERED} />
      <Inspectable
        id="forgotten-ruins.stone-face"
        prompt="Look at the stone face"
        position={[FACE.x, ground - 0.3, FACE.z]}
        rotation={FACE.yaw}
        focusOffset={[0, 1.7, 1.4]}
        bodyRadius={0.6}
        reach={3.4}
        inspection={{
          title: 'The stone face',
          text: [
            'It is asleep, or listening. The rest of the statue may still be under the ground, or may never have been made.',
            'Birds have left seeds along the headband, and a few have taken.',
          ],
        }}
      >
        <group rotation-x={-0.12}>
          <Blocks blocks={FACE_BLOCKS} />
        </group>
      </Inspectable>
    </>
  );
}
