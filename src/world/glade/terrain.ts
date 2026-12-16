import { Color } from 'three';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToLine } from '@/lib/geometry2d';
import { lerp, smoothstep } from '@/lib/math';
import { levelGround, slopeAt, type GroundPoint, type TerrainSpec } from '@/world/shared/terrainMesh';
import { BOUNDARY_RADIUS, BRIDGE, CAMP, INLET, OVERLOOK, PATHS, RUINS } from './layout';

/** Depth of the wadeable shelf around the island, then of the sea beyond it. */
const SHELF = -1.1;
export const SEABED = -3;

/** Gentle rolling ground, without any noise library. */
const rolling = (x: number, z: number) =>
  Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.4) * 0.55 +
  Math.sin(x * 0.23 - z * 0.19) * 0.25;

/** The coast wanders in and out, so the island is not a perfect circle. */
function coastRadius(x: number, z: number): number {
  const angle = Math.atan2(z, x);
  return 45 + 3.2 * Math.sin(angle * 3 + 1) + 2 * Math.sin(angle * 5 - 0.6);
}

/** Height of the ground at any point. The single source of truth for placement. */
export function terrainHeight(x: number, z: number): number {
  let height = 1.7 + rolling(x, z);

  const toHill = Math.hypot(x - OVERLOOK.x, z - OVERLOOK.z);
  height += OVERLOOK.height * (1 - smoothstep(3.5, OVERLOOK.radius, toHill));

  height = levelGround(height, x, z, CAMP);
  height = levelGround(height, x, z, RUINS);
  for (const end of [-1, 1]) {
    height = levelGround(height, x, z, {
      x: BRIDGE.x,
      z: BRIDGE.z + end * (BRIDGE.length / 2 + 0.5),
      radius: 3,
      height: BRIDGE.height,
    });
  }

  height = lerp(SHELF, height, smoothstep(1, 6, distanceToLine(x, z, INLET)));

  const coast = coastRadius(x, z);
  const fromCenter = Math.hypot(x, z);
  height = lerp(height, SHELF, smoothstep(coast - 7, coast + 5, fromCenter));
  return lerp(height, SEABED, smoothstep(BOUNDARY_RADIUS + 1, BOUNDARY_RADIUS + 8, fromCenter));
}

export const terrainSlope = (x: number, z: number) => slopeAt(terrainHeight, x, z);

export const distanceToPath = (x: number, z: number) =>
  Math.min(...PATHS.map((path) => distanceToLine(x, z, path)));

function groundColor({ x, y, z, upness }: GroundPoint): Color {
  const patch = hashPoint(x, 0, z, 3);
  if (y < -0.9) return new Color(PALETTE.sand).lerp(new Color(PALETTE.seabed), smoothstep(-0.9, -2.6, y));
  if (y < 0.55 + patch * 0.15) return new Color(PALETTE.sand);
  if (upness < 0.74) return new Color(PALETTE.cliff);
  if (distanceToPath(x, z) < 1.15 + patch * 0.25) return new Color(PALETTE.path);
  const meadow = Math.sin(x * 0.16) + Math.cos(z * 0.13 + x * 0.05) + patch * 0.7;
  if (meadow > 0.95) return new Color(PALETTE.grassLight);
  if (meadow < -0.75) return new Color(PALETTE.grassDeep);
  return new Color(PALETTE.grass);
}

export const TERRAIN: TerrainSpec = { size: 126, height: terrainHeight, color: groundColor };
