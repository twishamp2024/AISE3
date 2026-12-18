import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { bushGeometry, flowerGeometry, grassGeometry, palmGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { Discovery } from '../Discovery';
import { TEMPLE_OF_ARTEMIS } from '../lore/ancient';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';
import { placed, temple } from '../temple';

/*
 * The rebuilt temple of the 4th century BC: marble, Ionic and dipteral, its
 * lowest column drums carved with figures. Ephesus lay by the sea, which has
 * since silted up; here the marsh still reaches the shore.
 */

const BASE = YARD_HEIGHT;
const TEMPLE_AT = [0, BASE, 40] as const;
const TEMPLE = temple({
  halfX: 15, halfZ: 27, steps: 6, rise: 0.38, columnHeight: 11, columnWidth: 1.2, columnEvery: 3.6, order: 'ionic', dipteral: true,
  cella: { halfX: 6, halfZ: 16, door: 3.4, height: 11 },
  stone: PALETTE.marble, shade: PALETTE.marbleShade, roof: PALETTE.terracotta,
});
const FLOOR = BASE + TEMPLE.floor;
const FOOT = { minX: -19, maxX: 19, minZ: TEMPLE_AT[2] - 31, maxZ: TEMPLE_AT[2] + 31 };
const SEA = BASE - 1.6;

/** Carved drums at the foot of the front columns, picked out in colour as they once were. */
const DRUMS: Block[] = [-11.4, -7.6, -3.8, 0, 3.8, 7.6, 11.4].flatMap((x) => [
  { at: [x, FLOOR, TEMPLE_AT[2] - 27 + 1.2], size: [1.45, 1.6, 1.45], sides: 10, color: PALETTE.marbleShade, solid: false },
  { at: [x, FLOOR + 0.4, TEMPLE_AT[2] - 27 + 1.2], size: [1.5, 0.6, 1.5], sides: 10, color: ({ center }) => (center.y % 0.4 > 0.2 ? PALETTE.terracotta : PALETTE.glazedBlue), solid: false },
]);

/** The goddess, standing, hung with rounded ornaments whose meaning is debated. */
const ARTEMIS_Z = TEMPLE_AT[2] + 10;
const ARTEMIS: Block[] = [
  blockSpanning([-1.4, 1.4], [FLOOR, FLOOR + 1.2], [ARTEMIS_Z - 1.2, ARTEMIS_Z + 1.2], { color: PALETTE.marbleShade }),
  { at: [0, FLOOR + 1.2, ARTEMIS_Z], size: [1.2, 4.2, 1], taper: 0.75, color: PALETTE.woodDark, solid: false },
  ...[0, 1, 2].flatMap((row) =>
    [-0.32, 0, 0.32].map((x): Block => ({ at: [x, FLOOR + 4.1 + row * 0.32, ARTEMIS_Z - 0.55], size: [0.25, 0.25, 0.22], sides: 6, color: PALETTE.gold, solid: false })),
  ),
  { at: [0, FLOOR + 5.4, ARTEMIS_Z], size: [0.7, 0.8, 0.7], taper: 0.85, color: PALETTE.woodDark, solid: false },
  { at: [0, FLOOR + 6.2, ARTEMIS_Z], size: [0.9, 1.1, 0.9], sides: 8, taper: 0.8, color: PALETTE.gold, solid: false },
  ...[-1, 1].map((side) => blockSpanning([side * 0.6 - 0.15, side * 0.6 + 0.15], [FLOOR + 3.9, FLOOR + 4.2], [ARTEMIS_Z - 1.1, ARTEMIS_Z], { color: PALETTE.woodDark, solid: false })),
];

/** The single column archaeologists re-erected from fragments, standing in a marsh pool. */
const LONE: Block[] = [
  { at: [-34, BASE - 0.8, 18], size: [1.3, 10, 1.3], sides: 10, taper: 0.9, color: PALETTE.marbleShade, wear: 0.06 },
  { at: [-34, BASE + 9.2, 18], size: [1.9, 0.6, 1.6], color: PALETTE.marbleShade, solid: false },
  { at: [-36, BASE - 0.4, 21], size: [1.2, 1, 1.2], sides: 10, tilt: [0, Math.PI / 2], color: PALETTE.marbleShade, wear: 0.06 },
];

const landscape = (x: number, z: number) => {
  // Marsh to the west, the sea to the south-west, the hills of Ayasoluk to the east.
  const marsh = -smoothstep(-24, -40, x) * 2.4;
  const shore = -smoothstep(60, 80, z - x * 0.3) * 4;
  const hills = smoothstep(40, 75, x) * 12 * (0.7 + Math.sin(z * 0.05) * 0.3);
  return BASE + (marsh + shore + hills) * smoothstep(3, 14, distanceToRect(x, z, FOOT));
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#4a95c6', middle: '#b6dbe2', horizon: '#f4e6c8' },
    haze: { color: '#dfe6dc', near: 35, far: 190 },
    sun: { color: '#fff3db', intensity: 2.8 },
    ambient: { sky: '#e2ebe4', ground: '#a8b48a', intensity: 2.2 },
  },
  shelter: (x, y, z) => (Math.abs(x) < 6 && Math.abs(z - TEMPLE_AT[2]) < 16 && y < FLOOR + 11 ? 0.85 : 0),
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 17);
    if (y < SEA - 0.3) return PALETTE.seabed;
    if (y < SEA + 0.4) return patch > 0 ? PALETTE.moss : PALETTE.sand;
    if (upness < 0.8) return PALETTE.cliff;
    if (distanceToRect(x, z, LANDING) < 1 || distanceToRect(x, z, FOOT) < 2) return PALETTE.path;
    return patch > 0.3 ? PALETTE.grassLight : PALETTE.grass;
  },
  radius: 84,
  size: 210,
  water: { level: SEA, color: PALETTE.sea },
  peaks: { shape: 'peak', count: 16, distance: [120, 170], height: [14, 26], light: PALETTE.andes, shade: PALETTE.andesDeep, cap: PALETTE.stone },
};

const height = siteHeight(SITE);

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 10, radius: 78 },
  floors: [LANDING, FOOT],
  clear: [{ x: -34, z: 18, radius: 3.5 }],
};

function Ephesus() {
  const growth = useMemo(
    () => ({
      reeds: scatterIn({ ...AREA, within: { x: -42, z: 20, radius: 26 } }, { seed: 71, count: 120, spacing: 0.9, scale: [0.8, 1.5] }),
      palms: scatterIn(AREA, { seed: 72, count: 18, spacing: 5, scale: [0.9, 1.3], minHeight: SEA + 0.5 }),
      bushes: scatterIn(AREA, { seed: 73, count: 30, spacing: 3, scale: [0.6, 1.1], minHeight: SEA + 0.5 }),
      grass: scatterIn(AREA, { seed: 74, count: 220, spacing: 0.9, scale: [0.8, 1.4], minHeight: SEA + 0.3 }),
      flowers: scatterIn(AREA, { seed: 75, count: 60, spacing: 1, scale: [0.9, 1.2], minHeight: SEA + 0.5 }),
    }),
    [],
  );
  const blocks = useMemo(() => placed(TEMPLE.blocks, TEMPLE_AT), []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={blocks} />
      <Blocks blocks={[...DRUMS, ...ARTEMIS, ...LONE]} />
      <pointLight color={PALETTE.lamp} intensity={18} distance={15} position={[0, FLOOR + 6, ARTEMIS_Z - 5]} />
      <Grove geometry={() => grassGeometry(PALETTE.moss)} items={growth.reeds} castShadow={false} />
      <Grove geometry={() => palmGeometry(PALETTE.leaf, PALETTE.jungleLeaf)} items={growth.palms} solid="palm" />
      <Grove geometry={() => bushGeometry(PALETTE.leafLight, PALETTE.grassDeep)} items={growth.bushes} />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Grove geometry={() => flowerGeometry(PALETTE.petalViolet)} items={growth.flowers} castShadow={false} />
      <Discovery lore={TEMPLE_OF_ARTEMIS} position={[5, BASE, TEMPLE_AT[2] - 33]} yaw={Math.PI} stone={PALETTE.marbleShade} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.15,
  pitch: 820,
  chords: [[52, 56, 59, 64], [49, 56, 61, 64], [47, 54, 59, 63], [45, 52, 57, 61]],
  calls: [
    { voice: 'insects', every: [5, 14], level: 0.06, echo: 0.2, where: 'outdoors' },
    { voice: 'dove', every: [14, 30], level: 0.05, echo: 0.3, where: 'outdoors' },
  ],
  outdoors: 'grass',
  surf: 0.04,
});

export default sitePlace(Ephesus, height, SOUNDS, SEA);
