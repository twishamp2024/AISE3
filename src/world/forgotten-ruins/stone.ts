import { PALETTE } from '@/art/palette';
import { weatheredStone } from '@/world/shared/weatheredStone';

/** Out in the open, where moss has had time to settle. */
export const stone = weatheredStone(PALETTE.templeStone, PALETTE.templeShade, PALETTE.moss);

/** Underground, away from sun and rain. */
export const deepStone = weatheredStone(PALETTE.templeStone, PALETTE.templeShade, PALETTE.templeShade);
