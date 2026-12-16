import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToLine, type Line } from '@/lib/geometry2d';
import type { PortalPlacement } from '@/systems/dimensions/place';
import { enclosingRidge, levelGround, type TerrainSpec } from '@/world/shared/terrainMesh';

export const RADIUS = 33;
export const TEMPLE = { x: 0, z: -13, radius: 12.5, height: 1 } as const;
const PORTAL_SITE = { x: 0, z: 22, radius: 7, height: 0.6 } as const;

export const PATH: Line = [
  [0, 18],
  [1.5, 10],
  [0, -3],
];

export const PORTAL: PortalPlacement = {
  position: [PORTAL_SITE.x, PORTAL_SITE.height, PORTAL_SITE.z],
  rotation: Math.PI,
};

export function height(x: number, z: number): number {
  const rolling = Math.sin(x * 0.17 + 0.5) * Math.cos(z * 0.14) * 0.6 + Math.sin(x * 0.3 + z * 0.22) * 0.2;
  let y = 0.9 + rolling + enclosingRidge(x, z, RADIUS, 13);
  y = levelGround(y, x, z, TEMPLE);
  return levelGround(y, x, z, PORTAL_SITE);
}

export const distanceToPath = (x: number, z: number) => distanceToLine(x, z, PATH);

export const TERRAIN: TerrainSpec = {
  size: 108,
  height,
  color: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 3);
    if (upness < 0.6) return patch > 0.3 ? PALETTE.jungleDeep : PALETTE.templeShade;
    if (distanceToPath(x, z) < 1.3 + patch * 0.3) return PALETTE.path;
    const tone = Math.sin(x * 0.2) + Math.cos(z * 0.17) + patch * 0.8;
    return tone > 0.9 ? PALETTE.jungleLight : tone < -0.6 ? PALETTE.jungleDeep : PALETTE.jungle;
  },
};
