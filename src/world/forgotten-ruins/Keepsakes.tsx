import { PALETTE } from '@/art/palette';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { beside } from '@/world/shared/keepsake';
import { palmGeometry } from '@/world/shared/plantGeometry';
import { weatheredStone } from '@/world/shared/weatheredStone';

const stone = weatheredStone(PALETTE.templeStone, PALETTE.templeShade, PALETTE.moss);

const RUIN_PIECES: Block[] = [
  { at: [-3.7, 0, 0.6], size: [0.8, 2.6, 0.8], sides: 8, color: stone, wear: 0.04 },
  { at: [3.8, 0, 0.9], size: [0.8, 1.1, 0.8], sides: 8, color: stone, wear: 0.06 },
  { at: [4.4, 0, 2.2], size: [0.9, 0.5, 0.7], yaw: 0.5, color: stone, wear: 0.06 },
];

/** Stands either side of this world's portal in the Nexus. */
export function Keepsakes() {
  return (
    <>
      <Blocks blocks={RUIN_PIECES} />
      <Grove
        geometry={() => palmGeometry(PALETTE.jungleLeafLight, PALETTE.jungleLeaf)}
        items={[beside(-4.6, -1, 0.85, 2)]}
        solid="palm"
      />
    </>
  );
}
