import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Boundary } from '@/world/shared/Boundary';
import { Clouds } from '@/world/shared/Clouds';
import { DistantPeaks, type PeaksSpec } from '@/world/shared/DistantPeaks';
import { Ground } from '@/world/shared/Ground';
import { Grove } from '@/world/shared/Grove';
import { Motes } from '@/world/shared/Motes';
import { bushGeometry, pineGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { Cabin } from './Cabin';
import { FrozenLake } from './FrozenLake';
import { CABIN, distanceToPath, height, LAKE, PORTAL, RADIUS, TERRAIN } from './terrain';

const ATMOSPHERE: AtmosphereSpec = {
  sky: { top: PALETTE.frostTop, middle: PALETTE.frostMiddle, horizon: PALETTE.frostHorizon },
  haze: { color: PALETTE.frostHorizon, near: 35, far: 230 },
  sun: { color: '#ffeadb', intensity: 2 },
  ambient: { sky: '#d6e8f8', ground: '#bccbe0', intensity: 2.1 },
  bodies: [{ at: [-120, 170, -360], radius: 24, light: PALETTE.snowField, shade: PALETTE.frostMiddle }],
};

const PEAKS: PeaksSpec = {
  shape: 'peak',
  distance: [100, 170],
  height: [34, 70],
  light: PALETTE.snowBlue,
  shade: PALETTE.frostRock,
  cap: PALETTE.snowField,
};

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 0, radius: RADIUS + 1 },
  distanceToPath,
  clear: [
    CABIN,
    { ...LAKE, radius: LAKE.radius + 1 },
    { x: PORTAL.position[0], z: PORTAL.position[2] - 2, radius: 7 },
  ],
};

function growForest() {
  const pines = scatterIn(AREA, { seed: 41, count: 78, spacing: 2.9, scale: [0.75, 1.6], maxSlope: 0.8 });
  return {
    pines,
    rocks: scatterIn(AREA, {
      seed: 42, count: 30, spacing: 2.6, scale: [0.3, 1.3], avoid: pines, avoidDistance: 1.9, sink: 0.15,
    }),
    mounds: scatterIn(AREA, {
      seed: 43, count: 50, spacing: 2, scale: [0.6, 1.6], avoid: pines, avoidDistance: 1.2, sink: 0.15,
    }),
  };
}

export function FrozenOutpost() {
  const forest = useMemo(growForest, []);
  return (
    <>
      <Atmosphere spec={ATMOSPHERE} />
      <Clouds />
      <DistantPeaks spec={PEAKS} />
      <Motes color="#ffffff" count={150} size={0.035} drift={[0.35, -0.7, 0.1]} />
      <Ground spec={TERRAIN} />
      <Boundary radius={RADIUS + 4} />
      <FrozenLake />
      <Cabin />
      <Grove
        geometry={() => pineGeometry(PALETTE.snowField, PALETTE.pine)}
        items={forest.pines}
        solid="pine"
      />
      <Grove
        geometry={() => rockGeometry(PALETTE.snowField, PALETTE.frostRock, PALETTE.snowShade)}
        items={forest.rocks}
        solid="rock"
      />
      <Grove
        geometry={() => bushGeometry(PALETTE.snowField, PALETTE.snowShade)}
        items={forest.mounds}
      />
    </>
  );
}
