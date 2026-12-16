import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { Boundary } from '@/world/shared/Boundary';
import { Clouds } from '@/world/shared/Clouds';
import { DistantPeaks, type PeaksSpec } from '@/world/shared/DistantPeaks';
import { Ground } from '@/world/shared/Ground';
import { Grove } from '@/world/shared/Grove';
import { Motes } from '@/world/shared/Motes';
import { bushGeometry, grassGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { Factory } from './Factory';
import { HALL, HALL_GROUND, shelterAt } from './factoryLayout';
import { Railway } from './Railway';
import { Signal } from './Signal';
import { distanceToPath, height, PORTAL, RADIUS, RAILS_Z, TERRAIN, YARD_HEIGHT } from './terrain';

const ATMOSPHERE: AtmosphereSpec = {
  sky: { top: PALETTE.smogTop, middle: PALETTE.smogMiddle, horizon: PALETTE.smogHorizon },
  haze: { color: PALETTE.smogHorizon, near: 30, far: 200 },
  sun: { color: '#ffdfae', intensity: 2.7 },
  ambient: { sky: '#e8dccb', ground: '#a8968a', intensity: 2.2 },
  shelter: (x, y, z) => shelterAt(x - HALL.x, y - YARD_HEIGHT, z - HALL.z),
};

/** The rest of the district, as far as anyone can see. */
const CHIMNEYS: PeaksSpec = {
  shape: 'stack',
  count: 34,
  distance: [75, 150],
  height: [24, 52],
  light: PALETTE.steel,
  shade: PALETTE.steelDark,
  cap: PALETTE.rustedSteel,
};

const tank = (x: number, z: number, height: number): Block[] => [
  { at: [x, 0, z], size: [4.4, height, 4.4], sides: 12, color: PALETTE.rustedSteel },
  { at: [x, height * 0.45, z], size: [4.55, 0.22, 4.55], sides: 12, color: PALETTE.steelDark, solid: false },
  { at: [x, height, z], size: [4.5, 0.75, 4.5], sides: 12, taper: 0.25, color: PALETTE.steel },
];

const STORAGE: Block[] = [
  ...tank(19, -7, 4.2),
  ...tank(23.4, -3.4, 3.1),
  { at: [12, 0, 9], size: [1.5, 1.2, 1.5], yaw: 0.2, color: PALETTE.wood },
  { at: [13.6, 0, 9.4], size: [1.3, 1, 1.3], yaw: -0.3, color: PALETTE.woodDark },
  { at: [12.6, 1.2, 9.1], size: [1.1, 0.9, 1.1], yaw: 0.5, color: PALETTE.wood },
  { at: [-12, 0, 11], size: [0.8, 1.1, 0.8], sides: 9, color: PALETTE.scarf },
  { at: [-11, 0, 11.5], size: [0.8, 1.1, 0.8], sides: 9, color: PALETTE.podTrim },
  { at: [-11.7, 0, 12.3], size: [0.8, 1.1, 0.8], sides: 9, color: PALETTE.scarf },
];

const SIGNAL_X = 6.5;

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 0, radius: RADIUS },
  floors: [HALL_GROUND],
  distanceToPath: (x, z) => Math.min(Math.abs(z - RAILS_Z), distanceToPath(x, z)),
  clear: [
    { x: PORTAL.position[0], z: PORTAL.position[2] - 2, radius: 6 },
    // Chimneys
    { x: -14.4, z: -21, radius: 2 },
    { x: 14.6, z: -21, radius: 2 },
    { x: SIGNAL_X, z: RAILS_Z + 2.5, radius: 1.5 },
    { x: 21, z: -5, radius: 6 },
    { x: 12.7, z: 9.2, radius: 2 },
    { x: -11.6, z: 11.6, radius: 2 },
  ],
};

export function IronDistrict() {
  const growth = useMemo(
    () => ({
      slag: scatterIn(AREA, { seed: 51, count: 34, spacing: 2.5, scale: [0.25, 1.1], sink: 0.15 }),
      weeds: scatterIn(AREA, { seed: 52, count: 900, scale: [0.8, 1.7], pathClearance: 1.7 }),
      bushes: scatterIn(AREA, { seed: 53, count: 34, spacing: 2, scale: [0.6, 1.3], pathClearance: 2.4 }),
    }),
    [],
  );
  return (
    <>
      <Atmosphere spec={ATMOSPHERE} />
      <Clouds light={PALETTE.smogHorizon} shade={PALETTE.smogMiddle} />
      <DistantPeaks spec={CHIMNEYS} />
      <Motes color={PALETTE.lamp} count={40} drift={[0.5, 0.05, 0.1]} />
      <Ground spec={TERRAIN} />
      <Boundary radius={RADIUS + 4} />
      <Factory />
      <Railway />
      <Signal position={[SIGNAL_X, YARD_HEIGHT, RAILS_Z + 2.3]} />
      <group position-y={YARD_HEIGHT}>
        <Blocks blocks={STORAGE} />
      </group>
      <Grove
        geometry={() => rockGeometry(PALETTE.yardDark, PALETTE.slag, PALETTE.steelDark)}
        items={growth.slag}
        solid="rock"
      />
      <Grove geometry={() => grassGeometry(PALETTE.moss)} items={growth.weeds} castShadow={false} />
      <Grove geometry={() => bushGeometry(PALETTE.moss, PALETTE.packShade)} items={growth.bushes} />
    </>
  );
}
