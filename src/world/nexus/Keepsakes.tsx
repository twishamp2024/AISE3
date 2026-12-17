import type { ReactNode } from 'react';
import { PALETTE } from '@/art/palette';
import { RING_WORLDS, type RingWorld } from '@/systems/dimensions/catalogue';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import type { Instance } from '@/world/shared/Instances';
import {
  cactusGeometry,
  giantCapGeometry,
  palmGeometry,
  pineGeometry,
  rockGeometry,
} from '@/world/shared/plantGeometry';
import { weatheredStone } from '@/world/shared/weatheredStone';
import { NEXUS_PORTALS } from './layout';

/*
 * A few things from each world, standing either side of its portal. Positions
 * are relative to the portal: x is across, z is towards the middle.
 */

const stone = weatheredStone(PALETTE.templeStone, PALETTE.templeShade, PALETTE.moss);

const at = (x: number, z: number, scale: number, yaw = 0, sink = 0.05): Instance => ({
  position: [x, -sink, z],
  yaw,
  scale,
  tint: 1,
});

const RUIN_PIECES: Block[] = [
  { at: [-3.7, 0, 0.6], size: [0.8, 2.6, 0.8], sides: 8, color: stone, wear: 0.04 },
  { at: [3.8, 0, 0.9], size: [0.8, 1.1, 0.8], sides: 8, color: stone, wear: 0.06 },
  { at: [4.4, 0, 2.2], size: [0.9, 0.5, 0.7], yaw: 0.5, color: stone, wear: 0.06 },
];

const IRON_PIECES: Block[] = [
  { at: [-3.9, 0, 0.6], size: [1.5, 1.9, 1.5], sides: 10, color: PALETTE.rustedSteel },
  { at: [-3.9, 1.9, 0.6], size: [1.6, 0.16, 1.6], sides: 10, color: PALETTE.steelDark },
  { at: [3.8, 0, 0.9], size: [1, 1, 1], yaw: 0.3, color: PALETTE.steel },
  { at: [4.1, 0, 2.2], size: [0.7, 0.7, 0.7], yaw: -0.4, color: PALETTE.brick },
];

const PIECES: Record<RingWorld, () => ReactNode> = {
  'forgotten-ruins': () => (
    <>
      <Blocks blocks={RUIN_PIECES} />
      <Grove
        geometry={() => palmGeometry(PALETTE.jungleLeafLight, PALETTE.jungleLeaf)}
        items={[at(-4.6, -1, 0.85, 2)]}
        solid="palm"
      />
    </>
  ),
  'red-frontier': () => (
    <>
      <Grove
        geometry={() => cactusGeometry(PALETTE.cactusLight, PALETTE.cactus)}
        items={[at(-3.8, 0.8, 0.95, 0.5), at(4.5, 2, 0.6, 2)]}
      />
      <Grove
        geometry={() => rockGeometry(PALETTE.rustLight, PALETTE.mesa, PALETTE.rustDeep)}
        items={[at(4, 0.3, 0.95, 1), at(-4.9, 2.1, 0.5, 2)]}
        solid="rock"
      />
    </>
  ),
  'frozen-outpost': () => (
    <>
      <Grove
        geometry={() => pineGeometry(PALETTE.snowField, PALETTE.pine)}
        items={[at(-4.2, 0.3, 0.8, 1), at(4.4, 0.2, 0.62, 2)]}
        solid="pine"
      />
      <Grove
        geometry={() => rockGeometry(PALETTE.snowField, PALETTE.frostRock, PALETTE.snowShade)}
        items={[at(3.6, 2.2, 0.5, 1)]}
        solid="rock"
      />
    </>
  ),
  'iron-district': () => <Blocks blocks={IRON_PIECES} />,
  'unknown-planet': () => (
    <>
      <Grove
        geometry={() =>
          giantCapGeometry(
            { light: PALETTE.alienCapLight, dark: PALETTE.alienCap, under: PALETTE.alienSoilLight },
            PALETTE.alienStem,
          )
        }
        items={[at(-4, 0.4, 0.62, 1), at(4.2, 1.3, 0.4, 2)]}
        solid="giantCap"
      />
      <Grove
        geometry={() => rockGeometry(PALETTE.alienRockLight, PALETTE.alienRock, PALETTE.alienSoilDeep)}
        items={[at(4.6, -0.4, 0.8, 0.4)]}
        solid="rock"
      />
    </>
  ),
};

export function Keepsakes() {
  return RING_WORLDS.map((id, index) => {
    const { position, rotation } = NEXUS_PORTALS[index];
    return (
      <group key={id} position={position as [number, number, number]} rotation-y={rotation}>
        {PIECES[id]()}
      </group>
    );
  });
}
