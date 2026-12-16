import { PALETTE } from '@/art/palette';
import { DIMENSION_IDS, type DimensionId } from '@/systems/dimensions/catalogue';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Boundary } from '@/world/shared/Boundary';
import { Clouds } from '@/world/shared/Clouds';
import { Motes } from '@/world/shared/Motes';
import type { CelestialBody } from '@/world/shared/Sky';
import { DriftingRocks, Heart } from './Heart';
import { Keepsakes } from './Keepsakes';
import { EDGE_RADIUS, portalAngle } from './layout';
import { Platform } from './Platform';

const WORLDS: Record<DimensionId, Omit<CelestialBody, 'at'>> = {
  'forgotten-ruins': { radius: 34, light: PALETTE.jungleLight, shade: PALETTE.jungleDeep },
  'red-frontier': { radius: 30, light: PALETTE.rustLight, shade: PALETTE.rustDeep },
  'frozen-outpost': {
    radius: 33, light: PALETTE.snowField, shade: PALETTE.snowShade, ring: PALETTE.iceLight,
  },
  'iron-district': { radius: 26, light: PALETTE.smogHorizon, shade: PALETTE.brickDark },
  'unknown-planet': {
    radius: 36, light: PALETTE.alienCapLight, shade: PALETTE.alienSoil, ring: PALETTE.alienGlow,
  },
};

const ATMOSPHERE: AtmosphereSpec = {
  sky: { top: PALETTE.duskTop, middle: PALETTE.duskMiddle, horizon: PALETTE.duskHorizon },
  haze: { color: PALETTE.duskHaze, near: 45, far: 260 },
  sun: { color: '#ffe2c8', intensity: 2.5 },
  ambient: { sky: '#c9d3f5', ground: '#a58fa8', intensity: 2.3 },
  stars: 170,
  // Each world hangs in the sky behind its own portal.
  bodies: DIMENSION_IDS.map((id, index) => ({
    ...WORLDS[id],
    at: [Math.sin(portalAngle(index)) * 360, 150, -Math.cos(portalAngle(index)) * 360],
  })),
};

/** The crossroads: one drifting platform, with a portal to every world. */
export function Nexus() {
  return (
    <>
      <Atmosphere spec={ATMOSPHERE} />
      <Clouds light={PALETTE.duskHorizon} shade={PALETTE.duskMiddle} />
      <Motes color={PALETTE.rune} drift={[0.1, 0.12, 0]} />
      <Platform />
      <Heart />
      <DriftingRocks />
      <Keepsakes />
      <Boundary radius={EDGE_RADIUS} />
    </>
  );
}
