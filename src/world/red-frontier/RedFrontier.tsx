import { useMemo } from 'react';
import { CylinderGeometry } from 'three';
import { merge, paint, place, roughen } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Boundary } from '@/world/shared/Boundary';
import { DistantPeaks, type PeaksSpec } from '@/world/shared/DistantPeaks';
import { Ground } from '@/world/shared/Ground';
import { Grove } from '@/world/shared/Grove';
import { Motes } from '@/world/shared/Motes';
import { cactusGeometry, grassGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { gloomIn, shelterIn } from '@/world/well/passage';
import { WellEnd } from '@/world/well/WellEnd';
import { Settlement } from './Settlement';
import { shelterAt, TOWN, TOWN_GROUND } from './settlementLayout';
import { distanceToPath, height, PORTAL, RADIUS, TERRAIN, TOWER } from './terrain';
import { Watchtower } from './Watchtower';

const ATMOSPHERE: AtmosphereSpec = {
  sky: { top: PALETTE.desertTop, middle: PALETTE.desertMiddle, horizon: PALETTE.desertHorizon },
  haze: { color: PALETTE.desertHorizon, near: 45, far: 270 },
  sun: { color: '#ffe3b8', intensity: 3 },
  ambient: { sky: '#ffe9d2', ground: '#cf9a7a', intensity: 2 },
  shelter: (x, y, z) => shelterAt(x - TOWN.x, y - TOWN.y, z - TOWN.z) || shelterIn('top', x, y, z),
  gloom: (x, y, z) => gloomIn('top', x, y, z),
  bodies: [{ at: [150, 190, -330], radius: 17, light: PALETTE.moon, shade: PALETTE.mesaLight, rough: 1 }],
};

const MESAS: PeaksSpec = {
  shape: 'mesa',
  count: 15,
  distance: [110, 190],
  height: [26, 52],
  light: PALETTE.mesa,
  shade: PALETTE.rustDeep,
  cap: PALETTE.mesaLight,
};

/** A stack of worn discs, wider at some heights than others. */
const hoodooGeometry = () =>
  merge(
    [1, 0.72, 0.86, 0.6, 0.95].map((width, index) =>
      place(
        paint(
          roughen(new CylinderGeometry(width * 0.92, width, 1.05, 8), 0.1, index + 60),
          index % 2 ? PALETTE.mesaLight : PALETTE.mesa,
        ),
        { at: [index * 0.06, 0.45 + index * 1.0, 0], rotate: [0, index * 0.8, 0] },
      ),
    ),
  );

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 0, radius: RADIUS },
  distanceToPath,
  clear: [TOWER, { x: PORTAL.position[0], z: PORTAL.position[2] - 2, radius: 7 }],
  floors: [TOWN_GROUND],
};

function layOutDesert() {
  const hoodoos = scatterIn(AREA, { seed: 31, count: 15, spacing: 6, scale: [0.8, 1.8], sink: 0.2 });
  const cacti = scatterIn(AREA, {
    seed: 32, count: 24, spacing: 4, scale: [0.6, 1.25], avoid: hoodoos, avoidDistance: 3,
  });
  return {
    hoodoos,
    cacti,
    rocks: scatterIn(AREA, {
      seed: 33, count: 48, spacing: 2, scale: [0.2, 1.1], maxSlope: 0.9, sink: 0.12,
      avoid: [...hoodoos, ...cacti], avoidDistance: 2.2,
    }),
    scrub: scatterIn(AREA, { seed: 34, count: 340, scale: [0.6, 1.4], pathClearance: 1.4 }),
  };
}

export function RedFrontier() {
  const desert = useMemo(layOutDesert, []);
  return (
    <>
      <Atmosphere spec={ATMOSPHERE} />
      <DistantPeaks spec={MESAS} />
      <Motes color={PALETTE.desertHorizon} count={60} drift={[1.5, 0, 0.5]} />
      <Ground spec={TERRAIN} />
      <Boundary radius={RADIUS + 4} />
      <Watchtower />
      <Settlement />
      <WellEnd end="top" />
      <Grove geometry={hoodooGeometry} items={desert.hoodoos} solid="rock" />
      <Grove
        geometry={() => cactusGeometry(PALETTE.cactusLight, PALETTE.cactus)}
        items={desert.cacti}
        solid="rock"
      />
      <Grove
        geometry={() => rockGeometry(PALETTE.rustLight, PALETTE.mesa, PALETTE.rustDeep)}
        items={desert.rocks}
        solid="rock"
      />
      <Grove geometry={() => grassGeometry(PALETTE.rope)} items={desert.scrub} castShadow={false} />
    </>
  );
}
