import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Flames } from '@/world/shared/Flames';
import { Grove } from '@/world/shared/Grove';
import { grassGeometry, palmGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { around, stairs } from '../build';
import { Discovery } from '../Discovery';
import { LIGHTHOUSE_OF_ALEXANDRIA } from '../lore/ancient';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * The Pharos as Arab writers describe it: a square tier, an octagonal tier
 * and a round lantern, on a walled platform at the tip of the island. Its
 * height, decoration and summit statue are guesses at a smaller scale.
 */

const BASE = YARD_HEIGHT;
const SEA = BASE - 1.4;
const AT = { x: 0, z: 42 };
const PLATFORM = { half: 18, top: BASE + 2.4 };
const SQUARE = { half: 8, height: 26 };
const OCTAGON = { width: 10, height: 13 };
const ROUND = { width: 6, height: 6 };
const ISLAND = { minX: -26, maxX: 26, minZ: -30, maxZ: 64 };

const STONE = PALETTE.limestone;
const SHADE = PALETTE.limestoneShade;

function pharos(): Block[] {
  const { x, z } = AT;
  const platform = PLATFORM.top;
  const square = platform + SQUARE.height;
  const octagon = square + 1 + OCTAGON.height;
  const round = octagon + 0.8 + ROUND.height;
  return [
    // The platform, its corner towers and its parapet
    blockSpanning([x - PLATFORM.half, x + PLATFORM.half], [BASE - 1, platform], [z - PLATFORM.half, z + PLATFORM.half], { color: SHADE }),
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz): Block => ({ at: [x + sx * PLATFORM.half, BASE - 1, z + sz * PLATFORM.half], size: [3.4, 6, 3.4], sides: 8, color: SHADE, wear: 0.03 }))),
    ...[-1, 1].flatMap((side) => [
      blockSpanning([x - PLATFORM.half, x + PLATFORM.half], [platform, platform + 0.9], [z + side * PLATFORM.half - 0.3, z + side * PLATFORM.half + 0.3], { color: STONE }),
      blockSpanning([x + side * PLATFORM.half - 0.3, x + side * PLATFORM.half + 0.3], [platform, platform + 0.9], [z - PLATFORM.half, z + PLATFORM.half], { color: STONE }),
    ]).filter((block) => !(block.at[2] < z - PLATFORM.half + 1 && Math.abs(block.at[0] - x) < 1)),
    // Square tier, slightly narrowing, with rows of small windows
    { at: [x, platform, z], size: [SQUARE.half * 2, SQUARE.height, SQUARE.half * 2], taper: 0.82, color: STONE, wear: 0.02 },
    ...[6, 12, 18, 23].flatMap((up) =>
      [-1, 1].map((side) => blockSpanning([x - 0.4, x + 0.4], [platform + up, platform + up + 1.2], [z + side * (SQUARE.half - up * 0.06) - 0.05, z + side * (SQUARE.half - up * 0.06) + 0.05], { color: PALETTE.ink, solid: false })),
    ),
    // A gallery, the octagonal tier and another gallery
    blockSpanning([x - SQUARE.half * 0.86, x + SQUARE.half * 0.86], [square, square + 1], [z - SQUARE.half * 0.86, z + SQUARE.half * 0.86], { color: SHADE, solid: false }),
    { at: [x, square + 1, z], size: [OCTAGON.width, OCTAGON.height, OCTAGON.width], sides: 8, taper: 0.88, color: STONE, solid: false },
    { at: [x, octagon, z], size: [OCTAGON.width * 0.95, 0.8, OCTAGON.width * 0.95], sides: 8, color: SHADE, solid: false },
    // Round lantern open between its columns, with a dome and a statue on top
    ...around(8, ROUND.width / 2 - 0.3, (_, dx, dz): Block => ({ at: [x + dx, octagon + 0.8, z + dz], size: [0.5, ROUND.height, 0.5], sides: 6, color: STONE, solid: false })),
    { at: [x, round, z], size: [ROUND.width + 0.4, 0.6, ROUND.width + 0.4], sides: 12, color: SHADE, solid: false },
    { at: [x, round + 0.6, z], size: [ROUND.width, 2.4, ROUND.width], sides: 12, taper: 0.3, color: STONE, solid: false },
    { at: [x, round + 3, z], size: [0.9, 3, 0.7], taper: 0.75, color: PALETTE.bronze, solid: false },
    { at: [x, round + 6, z], size: [0.7, 0.8, 0.7], sides: 6, color: PALETTE.bronze, solid: false },
    // Tritons blowing conch shells on the corners of the square tier, as Arab and Roman sources mention
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz): Block => ({ at: [x + sx * SQUARE.half * 0.78, square, z + sz * SQUARE.half * 0.78], size: [0.9, 2.2, 0.9], taper: 0.6, color: PALETTE.bronze, solid: false }))),
    // A ramp of steps up to the platform from the causeway
    ...stairs({ x, z: z - PLATFORM.half - 6, toward: '+z', y: BASE, steps: 6, rise: (platform - BASE) / 6, tread: 1, width: 4, color: SHADE }),
  ];
}

/** The fire burning in the lantern. */
function Beacon() {
  const y = PLATFORM.top + SQUARE.height + 1 + OCTAGON.height + 0.8;
  return (
    <group position={[AT.x, y, AT.z]} scale={4}>
      <Flames lit intensity={30} reach={40} />
    </group>
  );
}

const landscape = (x: number, z: number) => {
  // A low rocky island in the sea, the city of Alexandria across the water to the south-east.
  const reach = distanceToRect(x, z, ISLAND);
  const island = -smoothstep(0, 10, reach) * 6;
  const rocks = Math.sin(x * 0.3) * Math.cos(z * 0.27) * 0.3;
  return BASE + island + rocks * smoothstep(3, 8, distanceToRect(x, z, LANDING));
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#3c8dc8', middle: '#a9d7e8', horizon: '#f7e5c0' },
    haze: { color: '#dde9ea', near: 45, far: 220 },
    sun: { color: '#fff3d6', intensity: 3 },
    ambient: { sky: '#e2eef2', ground: '#c4b48a', intensity: 2.2 },
  },
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 29);
    if (y < SEA + 0.5) return PALETTE.sand;
    if (upness < 0.8) return PALETTE.limestoneShade;
    if (distanceToRect(x, z, LANDING) < 1) return PALETTE.path;
    return patch > 0.5 ? PALETTE.grass : PALETTE.sand;
  },
  radius: 90,
  size: 230,
  ridge: false,
  water: { level: SEA, color: PALETTE.sea },
  peaks: { shape: 'mesa', count: 12, distance: [140, 180], height: [3, 7], light: PALETTE.limewash, shade: PALETTE.limestoneShade, cap: PALETTE.terracotta },
};

const height = siteHeight(SITE);

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 10, radius: 60 },
  floors: [LANDING, { minX: AT.x - PLATFORM.half - 3, maxX: AT.x + PLATFORM.half + 3, minZ: AT.z - PLATFORM.half - 9, maxZ: AT.z + PLATFORM.half + 3 }],
  clear: [],
  minHeight: SEA + 0.6,
};

function Pharos() {
  const growth = useMemo(
    () => ({
      palms: scatterIn(AREA, { seed: 91, count: 12, spacing: 6, scale: [0.9, 1.3] }),
      rocks: scatterIn({ ...AREA, minHeight: SEA - 2, within: { x: 0, z: 10, radius: 70 } }, { seed: 92, count: 40, spacing: 3, scale: [0.6, 1.6], sink: 0.3 }),
      grass: scatterIn(AREA, { seed: 93, count: 120, spacing: 1, scale: [0.8, 1.3] }),
    }),
    [],
  );
  const tower = useMemo(pharos, []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={tower} />
      <Beacon />
      <Grove geometry={() => palmGeometry(PALETTE.leaf, PALETTE.jungleLeaf)} items={growth.palms} solid="palm" />
      <Grove geometry={() => rockGeometry(PALETTE.limestone, PALETTE.limestoneShade, PALETTE.stoneDark)} items={growth.rocks} solid="rock" />
      <Grove geometry={() => grassGeometry(PALETTE.grass)} items={growth.grass} castShadow={false} />
      <Discovery lore={LIGHTHOUSE_OF_ALEXANDRIA} position={[5, BASE, AT.z - PLATFORM.half - 8]} yaw={Math.PI} stone={STONE} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.2,
  pitch: 1100,
  chords: [[50, 57, 62, 66], [52, 57, 61, 64], [47, 54, 59, 62], [45, 52, 57, 61]],
  calls: [{ voice: 'creak', every: [14, 30], level: 0.03, echo: 0.5, where: 'outdoors' }],
  outdoors: 'sand',
  surf: 0.12,
});

export default sitePlace(Pharos, height, SOUNDS, SEA);
