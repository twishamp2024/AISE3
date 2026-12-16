import { PALETTE } from '@/art/palette';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { TOWER } from './terrain';

const DECK_HEIGHT = 5.4;
const DECK_WIDTH = 4.3;
const STEP = 0.36;
const STEPS = DECK_HEIGHT / STEP;
const STAIR_RADIUS = 2.75;

/** One turn of steps around the outside, ending level with the deck. */
const stairs = Array.from({ length: STEPS }, (_, index): Block => {
  const angle = ((index + 1) / STEPS) * Math.PI * 1.82;
  const top = (index + 1) * STEP;
  return {
    at: [Math.sin(angle) * STAIR_RADIUS, top - 0.16, Math.cos(angle) * STAIR_RADIUS],
    size: [1.15, 0.16, 1.35],
    yaw: angle,
    color: index % 2 ? PALETTE.wood : PALETTE.woodDark,
  };
});

const legs = [0, 1, 2, 3].map((index): Block => {
  const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
  return {
    at: [Math.sin(angle) * 1.35, -0.5, Math.cos(angle) * 1.35],
    size: [0.26, DECK_HEIGHT + 0.5, 0.26],
    color: PALETTE.woodDark,
  };
});

const posts = [0, 1, 2, 3].map((index): Block => {
  const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
  return {
    at: [Math.sin(angle) * 1.6, DECK_HEIGHT, Math.cos(angle) * 1.6],
    size: [0.18, 2.5, 0.18],
    color: PALETTE.woodDark,
  };
});

const WATCHTOWER: Block[] = [
  ...stairs,
  ...legs,
  ...posts,
  { at: [0, DECK_HEIGHT - 0.2, 0], size: [DECK_WIDTH, 0.2, DECK_WIDTH], sides: 8, color: PALETTE.wood },
  { at: [0, DECK_HEIGHT + 2.5, 0], size: [5.2, 1.3, 5.2], sides: 8, taper: 0.1, color: PALETTE.canvasShade },
  { at: [0, 2.4, 1.0], size: [2.1, 0.14, 0.14], color: PALETTE.wood, solid: false },
  { at: [0, 2.4, -1.0], size: [2.1, 0.14, 0.14], color: PALETTE.wood, solid: false },
  // Left behind at the bottom
  { at: [-3.4, -0.05, -3], size: [0.9, 0.8, 0.9], yaw: 0.4, color: PALETTE.wood },
  { at: [-4.3, -0.05, -2], size: [0.7, 1, 0.7], sides: 9, color: PALETTE.rustedSteel },
];

/** Empty now, but the stairs still hold. */
export function Watchtower() {
  return (
    <group position={[TOWER.x, TOWER.height, TOWER.z]}>
      <Blocks blocks={WATCHTOWER} />
    </group>
  );
}
