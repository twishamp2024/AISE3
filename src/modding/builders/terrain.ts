import { hashPoint } from '@/art/random';
import { distanceToLine } from '@/lib/geometry2d';
import { lerp, smoothstep } from '@/lib/math';
import type { PortalPlacement } from '@/systems/dimensions/place';
import { enclosingRidge, levelGround, type HeightAt, type TerrainSpec } from '@/world/shared/terrainMesh';
import type { WorldData } from '../formats/world';
import { radians } from '../formats/shared';

/** Flat ground around the portal, so nobody steps out into a hillside. */
export const PORTAL_CLEARING = 5;
/** How far below the water the sea floor lies, beyond the shore. */
const SEA_DEPTH = 3;

export interface Landscape {
  height: HeightAt;
  distanceToPath: (x: number, z: number) => number;
  terrain: TerrainSpec;
  portal: PortalPlacement;
  /** Null when cliffs surround the world. */
  seabed: number | null;
}

/** Works out the shape and colours of the ground. The heights are the only source for placing things. */
export function landscape({ radius, ground, water, paths, portal }: WorldData): Landscape {
  const { rolling, hills, flats, ridge, colors } = ground;
  const wave = (Math.PI * 2) / rolling.width;
  const seabed = ridge === undefined && water ? water.level - SEA_DEPTH : null;

  const open: HeightAt = (x, z) => {
    let y = ground.height
      + Math.sin(x * wave + 1.3) * Math.cos(z * wave * 0.83 - 0.4) * rolling.height * 0.7
      + Math.sin(x * wave * 2.1 - z * wave * 1.7) * rolling.height * 0.3;
    for (const hill of hills) {
      y += hill.height * (1 - smoothstep(hill.radius * 0.2, hill.radius, Math.hypot(x - hill.at[0], z - hill.at[1])));
    }
    for (const { at, radius: size, height } of flats) y = levelGround(y, x, z, { x: at[0], z: at[1], radius: size, height });
    return y;
  };

  const [px, pz] = portal.at;
  const portalHeight = portal.height ?? open(px, pz);
  const height: HeightAt = (x, z) => {
    let y = levelGround(open(x, z), x, z, { x: px, z: pz, radius: PORTAL_CLEARING, height: portalHeight });
    if (ridge !== undefined) y += enclosingRidge(x, z, radius, ridge);
    // The coast wanders, so an island is not a perfect circle.
    const coast = radius + Math.sin(Math.atan2(z, x) * 3 + 1) * 1.5;
    return seabed === null ? y : lerp(y, seabed, smoothstep(coast - 5, coast + 8, Math.hypot(x, z)));
  };

  const distanceToPath = (x: number, z: number) =>
    paths.reduce((nearest, path) => Math.min(nearest, distanceToLine(x, z, path)), Infinity);

  return {
    height, distanceToPath, seabed,
    portal: { position: [px, portalHeight, pz], rotation: radians(portal.facing) },
    terrain: {
      // Wide enough to carry the cliffs or the shore out of sight.
      size: Math.ceil((radius + (ridge === undefined ? 14 : 8 + ridge * 0.8)) * 2),
      height,
      color: ({ x, y, z, upness }) => {
        const patch = hashPoint(x, y, z, 3);
        if (water && y < water.level + 0.35 + patch * 0.15) return colors.shore ?? colors.main;
        if (upness < 0.66) return colors.cliff;
        if (colors.path && distanceToPath(x, z) < 1.2 + patch * 0.3) return colors.path;
        if (colors.top && y > colors.top.above + patch * 0.6) return colors.top.color;
        const drift = Math.sin(x * 0.16) + Math.cos(z * 0.13 + x * 0.05) + patch * 0.7;
        return colors.patches && drift > 0.8 ? colors.patches : colors.main;
      },
    },
  };
}
