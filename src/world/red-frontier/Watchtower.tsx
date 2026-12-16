import { PALETTE } from '@/art/palette';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { Lantern } from '@/world/shared/Lantern';
import { TOWER } from './terrain';

const DECK_HEIGHT = 5.4;
const DECK_WIDTH = 4.3;
const STEP = 0.36;
const STEPS = DECK_HEIGHT / STEP;
const STAIR_RADIUS = 2.75;
const SLATE = { x: -1.35, z: -0.1 };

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
  // A slate on a stand, facing west towards the settlement
  { at: [SLATE.x, DECK_HEIGHT, SLATE.z], size: [0.12, 0.95, 0.12], color: PALETTE.woodDark },
  { at: [SLATE.x, DECK_HEIGHT + 0.95, SLATE.z], size: [0.5, 0.06, 0.75], tilt: [0, -0.35], color: PALETTE.ink },
  { at: [SLATE.x - 0.03, DECK_HEIGHT + 1.01, SLATE.z], size: [0.04, 0.012, 0.5], tilt: [0, -0.35], color: PALETTE.canvas, solid: false },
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
      <Inspectable
        id="red-frontier.slate"
        prompt="Read the slate"
        focusOffset={[SLATE.x, DECK_HEIGHT + 1.05, SLATE.z]}
        bodyRadius={0.5}
        markerOffset={0.4}
        inspection={{
          title: 'The lookout’s slate',
          text: [
            'A chalk tally of everything seen from up here: dust, dust, two birds, a very good sunset, dust.',
            'Nobody seems to have been watching for trouble. At the bottom someone has added: “Lamp on means supper is ready.”',
          ],
        }}
      >
        <Blocks blocks={WATCHTOWER} />
      </Inspectable>
      <Lantern id="red-frontier.tower-lamp" position={[0.5, DECK_HEIGHT + 1.95, -0.9]} intensity={5} />
    </group>
  );
}
