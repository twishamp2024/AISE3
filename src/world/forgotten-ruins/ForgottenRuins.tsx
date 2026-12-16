import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Boundary } from '@/world/shared/Boundary';
import { Clouds } from '@/world/shared/Clouds';
import { DistantPeaks, type PeaksSpec } from '@/world/shared/DistantPeaks';
import { Ground } from '@/world/shared/Ground';
import { Grove } from '@/world/shared/Grove';
import { Motes } from '@/world/shared/Motes';
import {
  broadleafGeometry,
  bushGeometry,
  grassGeometry,
  palmGeometry,
  rockGeometry,
} from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { Chamber } from './Chamber';
import { Corridor } from './Corridor';
import { Courtyard } from './Courtyard';
import { COURT, shelterAt } from './courtyardLayout';
import { Remains, REMAINS } from './Remains';
import { Temple } from './Temple';
import { distanceToPath, FLOORS, height, PORTAL, RADIUS, TEMPLE, TERRAIN } from './terrain';

const ATMOSPHERE: AtmosphereSpec = {
  sky: { top: PALETTE.jungleSky, middle: '#b5dcb9', horizon: PALETTE.jungleMist },
  haze: { color: PALETTE.jungleMist, near: 30, far: 190 },
  sun: { color: '#fff0c4', intensity: 2.8 },
  ambient: { sky: '#d3f0dc', ground: '#a3ab7c', intensity: 2.2 },
  shelter: (x, y, z) => shelterAt(x - COURT.x, y - COURT.y, z - COURT.z),
};

const HILLS: PeaksSpec = {
  shape: 'peak',
  count: 22,
  distance: [85, 130],
  height: [26, 48],
  light: PALETTE.jungle,
  shade: PALETTE.jungleDeep,
  cap: PALETTE.jungleLight,
};

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 0, radius: RADIUS + 2 },
  distanceToPath,
  clear: [TEMPLE, { x: PORTAL.position[0], z: PORTAL.position[2] - 2, radius: 7 }, ...REMAINS],
  floors: FLOORS,
};

function growJungle() {
  const palms = scatterIn(AREA, { seed: 21, count: 42, spacing: 3, scale: [0.9, 1.5], maxSlope: 0.9, landmarkMargin: 1 });
  const broadleaves = scatterIn(AREA, {
    seed: 22, count: 40, spacing: 3.8, scale: [1.1, 1.8], maxSlope: 0.9, landmarkMargin: 2, avoid: palms, avoidDistance: 2.6,
  });
  const trees = [...palms, ...broadleaves];
  return {
    palms,
    broadleaves,
    ferns: scatterIn(AREA, {
      seed: 23, count: 110, spacing: 1.2, scale: [0.7, 1.8], landmarkMargin: -1, avoid: trees, avoidDistance: 1,
    }),
    rocks: scatterIn(AREA, {
      seed: 24, count: 22, spacing: 3, scale: [0.4, 1.3], avoid: trees, avoidDistance: 2, sink: 0.15,
    }),
    grass: scatterIn(AREA, {
      seed: 25, count: 1800, scale: [0.9, 2.1], pathClearance: 1.4, landmarkMargin: -2.2,
    }),
  };
}

export function ForgottenRuins() {
  const jungle = useMemo(growJungle, []);
  return (
    <>
      <Atmosphere spec={ATMOSPHERE} />
      <Clouds />
      <DistantPeaks spec={HILLS} />
      <Motes color={PALETTE.petalGold} count={70} />
      <Ground spec={TERRAIN} />
      <Boundary radius={RADIUS + 4} />
      <Temple />
      <group position={[COURT.x, COURT.y, COURT.z]}>
        <Courtyard />
        <Corridor />
        <Chamber />
      </group>
      <Remains />
      <Grove
        geometry={() => palmGeometry(PALETTE.jungleLeafLight, PALETTE.jungleLeaf)}
        items={jungle.palms}
        solid="palm"
      />
      <Grove
        geometry={() => broadleafGeometry(PALETTE.jungleLeafLight, PALETTE.jungleLeaf)}
        items={jungle.broadleaves}
        solid="broadleaf"
      />
      <Grove
        geometry={() => bushGeometry(PALETTE.jungleLeafLight, PALETTE.jungleDeep)}
        items={jungle.ferns}
      />
      <Grove
        geometry={() => rockGeometry(PALETTE.moss, PALETTE.templeStone, PALETTE.templeShade)}
        items={jungle.rocks}
        solid="rock"
      />
      <Grove
        geometry={() => grassGeometry(PALETTE.jungleLight)}
        items={jungle.grass}
        castShadow={false}
      />
    </>
  );
}
