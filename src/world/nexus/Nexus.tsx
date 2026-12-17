import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { RING_WORLDS } from '@/systems/dimensions/catalogue';
import { displays } from '@/systems/portals/displays';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Boundary } from '@/world/shared/Boundary';
import { Clouds } from '@/world/shared/Clouds';
import { Motes } from '@/world/shared/Motes';
import { DriftingRocks, Heart } from './Heart';
import { Keepsakes } from './Keepsakes';
import { EDGE_RADIUS, portalAngle } from './layout';
import { Platform } from './Platform';

const atmosphere = (): AtmosphereSpec => ({
  sky: { top: PALETTE.duskTop, middle: PALETTE.duskMiddle, horizon: PALETTE.duskHorizon },
  haze: { color: PALETTE.duskHaze, near: 45, far: 260 },
  sun: { color: '#ffe2c8', intensity: 2.5 },
  ambient: { sky: '#c9d3f5', ground: '#a58fa8', intensity: 2.3 },
  stars: 170,
  // Each world hangs in the sky behind its own portal.
  bodies: RING_WORLDS.flatMap((id, index) => {
    const sky = displays.has(id) && displays.get(id).nexus?.sky;
    if (!sky) return [];
    return { ...sky, at: [Math.sin(portalAngle(index)) * 360, 150, -Math.cos(portalAngle(index)) * 360] as const };
  }),
});

/** The crossroads: one drifting platform, with a portal to every world. */
export function Nexus() {
  const spec = useMemo(atmosphere, []);
  return (
    <>
      <Atmosphere spec={spec} />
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
