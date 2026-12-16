import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToLine, type Line } from '@/lib/geometry2d';
import { lerp, smoothstep } from '@/lib/math';
import type { PortalPlacement } from '@/systems/dimensions/place';
import {
  enclosingRidge, levelGround, levelTrail, type TerrainSpec, type Trail,
} from '@/world/shared/terrainMesh';
import { CABIN } from './cabinLayout';

export const RADIUS = 34;
/** A ledge on the eastern mountain. */
export const VIEWPOINT = { x: 27.5, z: 2.5, radius: 4.6, height: 9 } as const;
/** `height` is the surface of the ice. */
export const LAKE = { x: -9, z: -7, radius: 11, height: 0.7 } as const;
const PORTAL_SITE = { x: 4, z: 22, radius: 7, height: 1.2 } as const;

/** Climbs from the main path to the viewpoint. */
export const TRAIL: Trail = [
  [6, 7, 1.7],
  [13, 7, 2.3],
  [19, 11, 4],
  [24, 14, 5.6],
  [28.5, 11.5, 7.2],
  [29, 6, 8.8],
  [VIEWPOINT.x, VIEWPOINT.z, VIEWPOINT.height],
];

const PATHS: readonly Line[] = [
  // Portal to cabin
  [[4, 18], [6, 6], [12, -4]],
  TRAIL.map(([x, z]) => [x, z] as const),
];

export const PORTAL: PortalPlacement = {
  position: [PORTAL_SITE.x, PORTAL_SITE.height, PORTAL_SITE.z],
  rotation: Math.PI,
};

export function height(x: number, z: number): number {
  const drifts = Math.sin(x * 0.13 + 2) * Math.cos(z * 0.15 + 1) * 0.8 + Math.sin(x * 0.31 - z * 0.2) * 0.2;
  // The mountain starts further in behind the trail and viewpoint, so there is
  // no gully to drop into between the ledge and the ridge.
  const behindLedge = 1 - smoothstep(9, 17, Math.hypot(x - 34, z - 6));
  let y = 1.5 + drifts + enclosingRidge(x, z, RADIUS - behindLedge * 8, 16);
  y = levelGround(y, x, z, CABIN);
  y = levelTrail(y, x, z, TRAIL, 1.5, 3.2);
  y = levelGround(y, x, z, VIEWPOINT);
  y = levelGround(y, x, z, PORTAL_SITE);
  const toLake = Math.hypot(x - LAKE.x, z - LAKE.z);
  return lerp(LAKE.height - 1.2, y, smoothstep(LAKE.radius - 3, LAKE.radius + 2.5, toLake));
}

export const distanceToPath = (x: number, z: number) =>
  Math.min(...PATHS.map((path) => distanceToLine(x, z, path)));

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
