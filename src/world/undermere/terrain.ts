import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToLine } from '@/lib/geometry2d';
import { lerp, smoothstep } from '@/lib/math';
import { enclosingRidge, levelGround, type TerrainSpec } from '@/world/shared/terrainMesh';
import { regularOutline } from '@/world/shared/terrainOpening';
import { SHAFT } from '@/world/well/passage';
import { ISLAND, LANDING, LANDING_CEILING, MERE, PATHS, RADIUS, SITES } from './layout';

/** The paving stands this far above the ground it is laid on. */
export const PAVING = 0.12;
/** Shallow enough to wade anywhere. */
const LAKE_BED = -0.85;

export function height(x: number, z: number): number {
  let y = 1.2 + Math.sin(x * 0.19 + 1) * 0.28 + Math.cos(z * 0.23 + x * 0.05) * 0.28 + enclosingRidge(x, z, RADIUS, 17);
  const wander = Math.sin(Math.atan2(z - MERE.z, x - MERE.x) * 4) * 0.9;
  y = lerp(LAKE_BED, y, smoothstep(MERE.radius * 0.66, MERE.radius + 1.5, Math.hypot(x - MERE.x, z - MERE.z) + wander));
  for (const site of SITES) {
    y = levelGround(y, x, z, site === LANDING ? { ...LANDING, height: LANDING.height - PAVING } : site);
  }
  return y;
}

/** The underside of the rock overhead. It is highest over the lake. */
export function ceiling(x: number, z: number): number {
  const away = Math.hypot(x - ISLAND.x, z - ISLAND.z);
  const folds = Math.sin(x * 0.31 + z * 0.12) * 0.9 + Math.cos(z * 0.36 - x * 0.09) * 0.9;
  const y = lerp(18.5, 8.5, smoothstep(5, 40, away)) + folds;
  // Flat around the mouth of the shaft, so that its edge meets the rock.
  return levelGround(y, x, z, { x: LANDING.x, z: LANDING.z, radius: 4.2, height: LANDING_CEILING });
}

export const distanceToPath = (x: number, z: number) =>
  Math.min(...PATHS.map((path) => distanceToLine(x, z, path)));

const SIZE = 118;

export const FLOOR: TerrainSpec = {
  size: SIZE,
  height,
  color: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 3);
    if (upness < 0.62) return patch > 0.1 ? PALETTE.mereRock : PALETTE.mereRockDeep;
    if (y < 0.12) return patch > 0.3 ? PALETTE.mereMoss : PALETTE.mereRock;
    if (distanceToPath(x, z) < 1.15 + patch * 0.3) return PALETTE.merePath;
    if (y < 0.7 + patch * 0.2) return PALETTE.mereMossLight;
    return patch > 0.45 ? PALETTE.mereMoss : patch > -0.5 ? PALETTE.mereRockLight : PALETTE.mereRock;
  },
};

export const ROOF: TerrainSpec = {
  size: SIZE,
  cell: 2.4,
  height: ceiling,
  overhead: true,
  openings: [regularOutline(LANDING.x, LANDING.z, SHAFT.radius - 0.04, SHAFT.sides)],
  color: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 5);
    // A ring of paler rock, washed by whatever comes down the well
    if (Math.hypot(x - LANDING.x, z - LANDING.z) < 4.4) return patch > 0 ? PALETTE.mereClayShade : PALETTE.mereRockLight;
    return upness > -0.8 || patch > 0.3 ? PALETTE.mereRock : PALETTE.mereRoof;
  },
};
