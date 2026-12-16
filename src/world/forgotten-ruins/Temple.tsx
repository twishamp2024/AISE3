import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { stone } from './stone';
import { TEMPLE } from './terrain';

const STEP = 0.36;
const TIERS = 4;
const FLOOR = STEP * TIERS;
const COLUMN = 4;
const ALTAR = { x: 1.9, z: -2.4 };

const tiers = Array.from({ length: TIERS }, (_, index): Block => ({
  at: [0, index * STEP, 0],
  size: [19 - index * 1.3, STEP, 15 - index * 1.3],
  color: stone,
  wear: 0.03,
}));

/** Some columns have fallen, so heights vary. Zero leaves a gap. */
const columns = [COLUMN, COLUMN, COLUMN, 1.3, COLUMN, 2.4].map((height, index): Block => ({
  at: [-6 + index * 2.4, FLOOR, 4.1],
  size: [0.95, height, 0.95],
  sides: 8,
  taper: 0.86,
  color: stone,
  wear: 0.04,
}));

const wall = (x: number, z: number, width: number, depth: number, height = 3.6): Block => ({
  at: [x, FLOOR, z],
  size: [width, height, depth],
  color: stone,
  wear: 0.06,
});

const TEMPLE_BLOCKS: Block[] = [
  ...tiers,
  ...columns,
  // What is left of the lintel
  { at: [-3.6, FLOOR + COLUMN, 4.1], size: [6.2, 0.65, 1.15], color: stone, wear: 0.07 },
  // Inner hall, with a doorway in front
  wall(0, -4.6, 11, 0.7),
  // The side door leads to the corridor
  wall(-5.15, -3.5, 0.7, 1.6),
  wall(-5.15, 0.2, 0.7, 1.8),
  { at: [-5.15, FLOOR + 2.5, -1.7], size: [0.72, 1.1, 2.1], color: stone, wear: 0.04 },
  wall(5.15, -1.6, 0.7, 5.4, 2.5),
  wall(-3.5, 1.2, 3.9, 0.7),
  wall(3.5, 1.2, 3.9, 0.7, 2.9),
  { at: [-2.7, FLOOR + 3.6, -1.7], size: [5.9, 0.42, 7], color: stone, wear: 0.07 },
  { at: [ALTAR.x, FLOOR, ALTAR.z], size: [1.7, 0.85, 1.1], color: stone, wear: 0.04, taper: 0.9 },
  // A toppled column and loose blocks beside the steps
  { at: [4.4, 0.5, 8.9], size: [0.9, 3.4, 0.9], sides: 8, tilt: [0, Math.PI / 2], color: stone, wear: 0.05 },
  { at: [6.4, -0.1, 9.6], size: [1.1, 0.8, 1], yaw: 0.6, color: stone, wear: 0.06 },
  { at: [-7.6, -0.1, 9.2], size: [1.3, 1, 1.1], yaw: -0.4, color: stone, wear: 0.06 },
];

export function Temple() {
  return (
    <group position={[TEMPLE.x, TEMPLE.height, TEMPLE.z]}>
      <Inspectable
        id="forgotten-ruins.altar"
        prompt="Look at the altar"
        focusOffset={[ALTAR.x, FLOOR + 0.9, ALTAR.z]}
        bodyRadius={0.95}
        inspection={{
          title: 'The altar',
          text: [
            'The top is worn into five shallow bowls. Rain has filled two of them, and a seed is sprouting in a third.',
            'There are no words and no names. Whatever people left here, it was small enough to carry in one hand.',
          ],
        }}
      >
        <Blocks blocks={TEMPLE_BLOCKS} />
      </Inspectable>
    </group>
  );
}
