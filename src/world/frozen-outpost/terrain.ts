import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToLine, type Line } from '@/lib/geometry2d';
import { lerp, smoothstep } from '@/lib/math';
import type { PortalPlacement } from '@/systems/dimensions/place';
import { enclosingRidge, levelGround, type TerrainSpec } from '@/world/shared/terrainMesh';

export const RADIUS = 34;
export const CABIN = { x: 13, z: -9, radius: 6.5, height: 1.6 } as const;
/** `height` is the surface of the ice. */
export const LAKE = { x: -9, z: -7, radius: 11, height: 0.7 } as const;
const PORTAL_SITE = { x: 4, z: 22, radius: 7, height: 1.2 } as const;

export const PATH: Line = [
  [4, 18],
  [6, 6],
  [12, -4],
];

export const PORTAL: PortalPlacement = {
  position: [PORTAL_SITE.x, PORTAL_SITE.height, PORTAL_SITE.z],
  rotation: Math.PI,
};

export function height(x: number, z: number): number {
  const drifts = Math.sin(x * 0.13 + 2) * Math.cos(z * 0.15 + 1) * 0.8 + Math.sin(x * 0.31 - z * 0.2) * 0.2;
  let y = 1.5 + drifts + enclosingRidge(x, z, RADIUS, 16);
  y = levelGround(y, x, z, CABIN);
  y = levelGround(y, x, z, PORTAL_SITE);
  const toLake = Math.hypot(x - LAKE.x, z - LAKE.z);
  return lerp(LAKE.height - 1.2, y, smoothstep(LAKE.radius - 3, LAKE.radius + 2.5, toLake));
}

export const distanceToPath = (x: number, z: number) => distanceToLine(x, z, PATH);

export const TERRAIN: TerrainSpec = {
  size: 112,
  height,
  color: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 3);
    if (upness < 0.5 && patch > -0.35) return PALETTE.frostRock;
    if (distanceToPath(x, z) < 1.2 + patch * 0.3) return PALETTE.snowShade;
    return Math.sin(x * 0.19) + Math.cos(z * 0.21) + patch > 0.7 ? PALETTE.snowBlue : PALETTE.snowField;
  },
};
