import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import type { PortalPlacement } from '@/systems/dimensions/place';
import { enclosingRidge, levelGround, type TerrainSpec } from '@/world/shared/terrainMesh';

export const RADIUS = 34;
export const POD = { x: 9, z: -9, radius: 6, height: 0.5 } as const;
const PORTAL_SITE = { x: -3, z: 22, radius: 7, height: 1.3 } as const;

export const PORTAL: PortalPlacement = {
  position: [PORTAL_SITE.x, PORTAL_SITE.height, PORTAL_SITE.z],
  rotation: Math.PI,
};

export function height(x: number, z: number): number {
  // Ripples spread out from one point, as if the ground had once been liquid.
  const fromImpact = Math.hypot(x - POD.x, z - POD.z);
  const ripples = Math.cos(fromImpact * 0.42) * 1.1;
  let y = 1.5 + ripples + Math.sin(x * 0.2 - z * 0.12) * 0.3 + enclosingRidge(x, z, RADIUS, 15);
  y = levelGround(y, x, z, POD);
  return levelGround(y, x, z, PORTAL_SITE);
}

export const TERRAIN: TerrainSpec = {
  size: 110,
  height,
  color: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 3);
    if (upness < 0.62) return patch > 0 ? PALETTE.alienRock : PALETTE.alienSoilDeep;
    if (y > 2.2 + patch * 0.3) return PALETTE.alienSoilLight;
    if (y < 0.75 + patch * 0.2) return PALETTE.alienRockLight;
    return patch > 0.6 ? PALETTE.alienSoilDeep : PALETTE.alienSoil;
  },
};
