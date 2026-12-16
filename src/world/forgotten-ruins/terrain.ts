import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToLine, type Line } from '@/lib/geometry2d';
import type { PortalPlacement } from '@/systems/dimensions/place';
import { enclosingRidge, levelGround, levelRect, type TerrainSpec } from '@/world/shared/terrainMesh';
import { CHAMBER_DEPTH, CORRIDOR_FLOOR, COURT, COURT_FLOOR, GROUND_LEVEL, inPit, toWorld } from './courtyardLayout';

export const RADIUS = 33;
export const TEMPLE = { x: 0, z: -13, radius: 12.5, height: GROUND_LEVEL } as const;
const PORTAL_SITE = { x: 0, z: 22, radius: 7, height: 0.6 } as const;

/** Paved ground, where nothing grows. */
export const FLOORS = [toWorld(COURT_FLOOR), toWorld(CORRIDOR_FLOOR)] as const;

const PATHS: readonly Line[] = [
  // Portal to temple
  [[0, 18], [1.5, 10], [0, -3]],
  // To the courtyard arch
  [[1.3, 9], [-5, 4.6], [-10, 3]],
  // To the remains in the east
  [[1, 5], [8, 4.2], [15.6, 2]],
];

export const PORTAL: PortalPlacement = {
  position: [PORTAL_SITE.x, PORTAL_SITE.height, PORTAL_SITE.z],
  rotation: Math.PI,
};

/** The lie of the land, before the pit beneath the courtyard. */
function surface(x: number, z: number): number {
  const rolling = Math.sin(x * 0.17 + 0.5) * Math.cos(z * 0.14) * 0.6 + Math.sin(x * 0.3 + z * 0.22) * 0.2;
  let y = 0.9 + rolling + enclosingRidge(x, z, RADIUS, 13);
  y = levelGround(y, x, z, TEMPLE);
  for (const floor of FLOORS) y = levelRect(y, x, z, floor, GROUND_LEVEL, 3);
  return levelGround(y, x, z, PORTAL_SITE);
}

export const height = (x: number, z: number): number =>
  inPit(x - COURT.x, z - COURT.z) ? COURT.y - CHAMBER_DEPTH - 0.3 : surface(x, z);

export const distanceToPath = (x: number, z: number) =>
  Math.min(...PATHS.map((path) => distanceToLine(x, z, path)));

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
