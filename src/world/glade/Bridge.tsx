import { CuboidCollider } from '@react-three/rapier';
import { ColliderGroup } from '@/config/collisionGroups';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { BRIDGE } from './layout';

const WIDTH = 2.2;
const PLANK = 0.5;
const DECK = 0.14;
const RAIL_HEIGHT = 0.95;

function bridgeBlocks(): Block[] {
  const half = BRIDGE.length / 2;
  const planks = Array.from({ length: BRIDGE.length / PLANK }, (_, index): Block => {
    const z = -half + PLANK * (index + 0.5);
    return {
      at: [0, hashPoint(0, index, 0) * 0.012, z],
      size: [WIDTH + hashPoint(index, 0, 0) * 0.12, DECK, PLANK - 0.05],
      yaw: hashPoint(0, 0, index) * 0.02,
      color: index % 3 === 0 ? PALETTE.woodDark : PALETTE.wood,
      solid: false,
    };
  });

  const sides = [-1, 1].flatMap((side): Block[] => {
    const x = side * (WIDTH / 2 - 0.02);
    const posts = [-half + 0.3, -half / 2, 0, half / 2, half - 0.3].map(
      (z): Block => ({
        at: [x, -2.6, z],
        size: [0.16, 2.6 + RAIL_HEIGHT + 0.12, 0.16],
        color: PALETTE.woodDark,
        taper: 0.85,
        solid: false,
      }),
    );
    return [
      ...posts,
      { at: [x, RAIL_HEIGHT - 0.08, 0], size: [0.1, 0.09, BRIDGE.length - 0.4], color: PALETTE.rope, solid: false },
      { at: [x, 0.42, 0], size: [0.07, 0.07, BRIDGE.length - 0.4], color: PALETTE.rope, solid: false },
      { at: [side * 0.75, -0.2, 0], size: [0.16, 0.2, BRIDGE.length], color: PALETTE.woodDark, solid: false },
    ];
  });
  return [...planks, ...sides];
}

const BLOCKS = bridgeBlocks();

/** Many visible planks, but only three simple colliders. */
export function Bridge() {
  const halfLength = BRIDGE.length / 2;
  return (
    <group position={[BRIDGE.x, BRIDGE.height, BRIDGE.z]}>
      <Blocks blocks={BLOCKS} />
      <CuboidCollider
        args={[WIDTH / 2, 0.2, halfLength]}
        position={[0, DECK - 0.2, 0]}
        collisionGroups={ColliderGroup.solid}
      />
      {[-1, 1].map((side) => (
        <CuboidCollider
          key={side}
          args={[0.07, RAIL_HEIGHT / 2, halfLength - 0.2]}
          position={[side * (WIDTH / 2 - 0.02), RAIL_HEIGHT / 2, 0]}
          collisionGroups={ColliderGroup.playerOnly}
        />
      ))}
    </group>
  );
}
