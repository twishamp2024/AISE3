import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToLine, distanceToRect, type Line } from '@/lib/geometry2d';
import type { PortalPlacement } from '@/systems/dimensions/place';
import { enclosingRidge, levelGround, levelRect, type TerrainSpec } from '@/world/shared/terrainMesh';
import { regularOutline } from '@/world/shared/terrainOpening';
import { MOUTH_RADIUS } from '@/world/well/passage';
import { TOWN, TOWN_GROUND, WELL } from './settlementLayout';

export const RADIUS = 34;
export const TOWER = { x: 10, z: -11, radius: 6, height: 2.2 } as const;
const PORTAL_SITE = { x: -5, z: 22, radius: 7, height: 1 } as const;

const PATHS: readonly Line[] = [
  // Portal to watchtower
  [[-5, 18], [-3, 8], [5, -1], [10, -7]],
  // To the settlement
  [[-3.4, 10], [-7.5, 4], [-11, -1.5]],
  // From the settlement to the watchtower
  [[-9, -8], [-3.5, -9], [6, -9.5]],
];

export const PORTAL: PortalPlacement = {
  position: [PORTAL_SITE.x, PORTAL_SITE.height, PORTAL_SITE.z],
  rotation: Math.PI,
};

export function height(x: number, z: number): number {
  // Long dunes lying across the wind.
  const dunes = (Math.sin(x * 0.16 + z * 0.1) * 0.5 + 0.5) ** 1.6 * 2.1;
  let y = 0.4 + dunes + Math.sin(z * 0.27) * 0.15 + enclosingRidge(x, z, RADIUS, 17);
  y = levelRect(y, x, z, TOWN_GROUND, TOWN.y, 3.5);
  y = levelGround(y, x, z, TOWER);
  return levelGround(y, x, z, PORTAL_SITE);
}

export const distanceToPath = (x: number, z: number) =>
  Math.min(...PATHS.map((path) => distanceToLine(x, z, path)));

export const TERRAIN: TerrainSpec = {
  size: 114,
  height,
  // Its corners fall where two stones of the well meet.
  openings: [regularOutline(TOWN.x + WELL.x, TOWN.z + WELL.z, MOUTH_RADIUS, WELL.sides, Math.PI / WELL.sides)],
  color: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 3);
    // Layers of rock show wherever the ground is steep.
    if (upness < 0.62) {
      const layer = Math.floor((y + patch * 0.5) / 2.3) % 3;
      return [PALETTE.mesa, PALETTE.mesaLight, PALETTE.rustDeep][Math.abs(layer)];
    }
    if (distanceToPath(x, z) < 1.2 + patch * 0.3) return PALETTE.desertHorizon;
    // Ground trodden hard around the square
    if (distanceToRect(x, z, TOWN_GROUND) < -2 + patch) {
      return patch > 0.35 ? PALETTE.rustLight : PALETTE.desertHorizon;
    }
    return y > 1.9 + patch * 0.4 ? PALETTE.rustLight : PALETTE.rust;
  },
};
