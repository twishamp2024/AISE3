import { PALETTE } from '@/art/palette';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { Telescope } from '@/world/shared/Telescope';
import { OVERLOOK } from './layout';
import { terrainHeight } from './terrain';

const BENCH: Block[] = [
  { at: [0, 0.42, 0], size: [1.7, 0.1, 0.5], color: PALETTE.wood, wear: 0.015 },
  { at: [-0.6, -0.2, 0], size: [0.24, 0.62, 0.4], color: PALETTE.stoneDark, wear: 0.04 },
  { at: [0.6, -0.2, 0], size: [0.24, 0.62, 0.4], color: PALETTE.stoneDark, wear: 0.04 },
];

/** The hilltop: a telescope aimed at the ringed giant, and somewhere to sit. */
export function Overlook() {
  const { x, z } = OVERLOOK;
  const benchAt = [x + 1.9, terrainHeight(x + 1.9, z + 1), z + 1] as const;

  return (
    <>
      <Telescope
        id="glade.telescope"
        position={[x, terrainHeight(x, z) - 0.03, z]}
        rotation={-0.24}
        text={[
          'The ringed giant fills the lens. Its rings are not dust. They are thousands of small islands, each with its own weather.',
          'On one of them, a point of light blinks slowly. It looks a lot like a campfire.',
        ]}
      />
      <group position={benchAt} rotation-y={0.3}>
        <Blocks blocks={BENCH} />
      </group>
    </>
  );
}
