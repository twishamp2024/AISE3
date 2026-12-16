import { PALETTE } from '@/art/palette';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Boundary } from '@/world/shared/Boundary';
import { Clouds } from '@/world/shared/Clouds';
import { DistantPeaks, type PeaksSpec } from '@/world/shared/DistantPeaks';
import { Motes } from '@/world/shared/Motes';
import { Ground } from '@/world/shared/Ground';
import { Seabed } from '@/world/shared/Seabed';
import { Water } from '@/world/shared/Water';
import { Bridge } from './Bridge';
import { Camp } from './Camp';
import { SEABED, TERRAIN } from './terrain';
import { BOUNDARY_RADIUS, WATER_LEVEL } from './layout';
import { Overlook } from './Overlook';
import { Plants } from './Plants';
import { Ruins } from './Ruins';

const ATMOSPHERE: AtmosphereSpec = {
  sky: { top: PALETTE.skyTop, middle: PALETTE.skyMiddle, horizon: PALETTE.skyHorizon },
  haze: { color: PALETTE.haze, near: 55, far: 330 },
  sun: { color: PALETTE.sunlight, intensity: 2.7 },
  ambient: { sky: PALETTE.skylight, ground: PALETTE.groundlight, intensity: 2.5 },
  bodies: [
    {
      at: [95, 128, -385],
      radius: 40,
      light: PALETTE.giant,
      shade: PALETTE.giantShade,
      ring: PALETTE.giantRing,
    },
    { at: [-210, 150, -320], radius: 11, light: PALETTE.moon, shade: PALETTE.moonShade, rough: 1.2 },
  ],
};

const PEAKS: PeaksSpec = {
  shape: 'peak',
  distance: [165, 210],
  height: [22, 58],
  light: PALETTE.mountain,
  shade: PALETTE.mountainShade,
  cap: PALETTE.snow,
};

/** The prototype world: one small island, with something at every corner. */
export function Glade() {
  return (
    <>
      <Atmosphere spec={ATMOSPHERE} />
      <Clouds />
      <DistantPeaks spec={PEAKS} />
      <Water level={WATER_LEVEL} />
      <Seabed depth={SEABED} />
      <Motes color={PALETTE.petalGold} />

      <Ground spec={TERRAIN} />
      <Boundary radius={BOUNDARY_RADIUS} />
      <Plants />
      <Camp />
      <Bridge />
      <Ruins />
      <Overlook />
    </>
  );
}
