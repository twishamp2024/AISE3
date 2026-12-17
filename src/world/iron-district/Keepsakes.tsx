import { PALETTE } from '@/art/palette';
import { Blocks, type Block } from '@/world/shared/Blocks';

const IRON_PIECES: Block[] = [
  { at: [-3.9, 0, 0.6], size: [1.5, 1.9, 1.5], sides: 10, color: PALETTE.rustedSteel },
  { at: [-3.9, 1.9, 0.6], size: [1.6, 0.16, 1.6], sides: 10, color: PALETTE.steelDark },
  { at: [3.8, 0, 0.9], size: [1, 1, 1], yaw: 0.3, color: PALETTE.steel },
  { at: [4.1, 0, 2.2], size: [0.7, 0.7, 0.7], yaw: -0.4, color: PALETTE.brick },
];

/** Stands either side of this world's portal in the Nexus. */
export function Keepsakes() {
  return <Blocks blocks={IRON_PIECES} />;
}
