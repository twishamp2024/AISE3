import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import type { PortalPlacement } from '@/systems/dimensions/place';
import { enclosingRidge, levelGround, type TerrainSpec } from '@/world/shared/terrainMesh';

export const RADIUS = 34;
/** Buildings and rails need flat ground, so most of the yard is level. */
export const YARD_HEIGHT = 0.6;
export const RAILS_Z = 2;

export const PORTAL: PortalPlacement = {
  position: [3, YARD_HEIGHT, 21],
  rotation: Math.PI,
};

export function height(x: number, z: number): number {
  const rubble = Math.sin(x * 0.4) * Math.cos(z * 0.35) * 0.25 + 0.3;
  const y = YARD_HEIGHT + rubble + enclosingRidge(x, z, RADIUS, 11);
  return levelGround(y, x, z, { x: 0, z: 0, radius: RADIUS - 5, height: YARD_HEIGHT });
}

export const TERRAIN: TerrainSpec = {
  size: 106,
  height,
  color: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 3);
    if (upness < 0.72) return patch > 0.2 ? PALETTE.slag : PALETTE.yardDark;
    if (Math.abs(z - RAILS_Z) < 2.2 + patch * 0.4) return PALETTE.yardDark;
    if (patch > 0.75) return PALETTE.moss;
    return Math.sin(x * 0.23) + Math.cos(z * 0.3) + patch > 0.5 ? PALETTE.yardLight : PALETTE.yard;
  },
};
