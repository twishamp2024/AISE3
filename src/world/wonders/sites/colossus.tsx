import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { bushGeometry, grassGeometry, palmGeometry, pineGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { around } from '../build';
import { Discovery } from '../Discovery';
import { COLOSSUS_OF_RHODES } from '../lore/ancient';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * Helios in bronze on a white pedestal at the harbour, as many modern
 * reconstructions show him: feet together, one arm raised. Nobody knows his
 * pose or exactly where he stood. He did not straddle the harbour.
 */

const BASE = YARD_HEIGHT;
const SEA = BASE - 1.2;
/** The harbour is south of the factory; a mole runs out into it, and Helios stands at its end. */
const MOLE = { minX: -4, maxX: 4, minZ: 6, maxZ: 40 };
const STATUE = { x: 0, z: 46 };
const PEDESTAL = 6;
const BRONZE = PALETTE.bronze;
const DARK = PALETTE.bronzeShade;

function helios(): Block[] {
  const { x, z } = STATUE;
  const y = BASE + PEDESTAL;
  return [
    // The pedestal, white marble on a round platform at the end of the mole
    { at: [x, SEA - 2, z], size: [13, 2 + BASE - SEA + 0.4, 13], sides: 12, color: PALETTE.limestoneShade, wear: 0.04 },
    { at: [x, BASE + 0.4, z], size: [6.4, PEDESTAL - 1.6, 6.4], sides: 8, taper: 0.88, color: PALETTE.marble, wear: 0.02 },
    { at: [x, BASE + PEDESTAL - 1.2, z], size: [7, 1.2, 7], sides: 8, color: PALETTE.marbleShade },
    // Legs, feet together
    ...[-0.85, 0.85].flatMap((side): Block[] => [
      { at: [x + side, y, z + 0.4], size: [1.4, 0.7, 2.6], color: DARK, solid: false },
      { at: [x + side, y + 0.5, z], size: [1.2, 5.6, 1.3], taper: 1.35, color: BRONZE, solid: false },
    ]),
    // A short cloak behind, the body and chest
    { at: [x, y + 5.8, z + 0.1], size: [3.4, 1.4, 2], taper: 0.95, color: DARK, solid: false },
    { at: [x, y + 6.8, z], size: [3.3, 5, 1.9], taper: 1.12, color: BRONZE, solid: false },
    { at: [x, y + 11.7, z - 0.05], size: [3.8, 0.9, 2.1], taper: 0.75, color: BRONZE, solid: false },
    // Neck, head and the crown of sun rays
    { at: [x, y + 12.5, z], size: [0.9, 0.7, 0.9], sides: 6, color: BRONZE, solid: false },
    { at: [x, y + 13.1, z], size: [1.7, 2, 1.8], taper: 0.85, color: BRONZE, solid: false },
    { at: [x, y + 15, z], size: [1.6, 0.4, 1.6], sides: 8, color: DARK, solid: false },
    ...around(9, 0.75, (angle, dx, dz): Block => ({
      at: [x + dx, y + 15.2, z + dz], size: [0.22, 1.3, 0.12], tilt: [Math.sin(angle) * -0.35, Math.cos(angle) * 0.35], color: PALETTE.gold, solid: false,
    }), Math.PI),
    // Right arm raised, holding a torch; left arm down, a cloak over it
    { at: [x - 2.1, y + 10.6, z], size: [0.9, 5.2, 0.9], tilt: [0, 0.32], color: BRONZE, solid: false },
    { at: [x - 3.7, y + 15.4, z], size: [0.5, 1.4, 0.5], tilt: [0, 0.32], color: DARK, solid: false },
    { at: [x - 4.2, y + 16.8, z], size: [0.8, 0.8, 0.8], sides: 6, taper: 1.4, color: PALETTE.gold, solid: false },
    { at: [x + 2.1, y + 6.2, z], size: [0.9, 5.4, 0.9], tilt: [0, 0.1], color: BRONZE, solid: false },
    { at: [x + 2.4, y + 3.6, z + 0.2], size: [1.2, 3.2, 1], taper: 0.7, color: DARK, solid: false },
  ];
}

/** The mole, paved, with a low wall on each side. */
const MOLE_BLOCKS: Block[] = [
  blockSpanning([MOLE.minX, MOLE.maxX], [SEA - 2, BASE], [MOLE.minZ - 4, MOLE.maxZ], { color: PALETTE.limestoneShade }),
  ...[-1, 1].map((side) => blockSpanning([side * 4 - 0.3, side * 4 + 0.3], [BASE, BASE + 0.8], [MOLE.minZ, MOLE.maxZ], { color: PALETTE.limestone })),
];

/** Merchant ships riding in the harbour. */
const SHIPS: Block[] = [
  { x: -22, z: 40, yaw: 0.4 },
  { x: 24, z: 30, yaw: -0.8 },
  { x: 30, z: 62, yaw: 1.4 },
].flatMap(({ x, z, yaw }): Block[] => {
  const stern = { x: x - Math.sin(yaw) * 3.6, z: z - Math.cos(yaw) * 3.6 };
  return [
    { at: [x, SEA - 0.6, z], size: [3, 1.6, 9], taper: 1.25, yaw, color: PALETTE.woodDark, solid: false },
    { at: [stern.x, SEA + 0.8, stern.z], size: [2.2, 1.2, 1.6], yaw, color: PALETTE.wood, solid: false },
    { at: [x, SEA + 0.9, z], size: [0.25, 7, 0.25], sides: 6, color: PALETTE.wood, solid: false },
    { at: [x, SEA + 3.8, z], size: [4.4, 3.6, 0.12], yaw, color: PALETTE.canvas, solid: false },
  ];
});

const landscape = (x: number, z: number) => {
  // The town rises up the hill to the north and west; the harbour opens south.
  const sea = -smoothstep(0, 14, z - Math.abs(x) * 0.15) * 7;
  const hill = smoothstep(10, 60, -x) * 10 + smoothstep(-20, -60, z) * 5;
  return BASE + (sea + hill) * smoothstep(2, 10, Math.min(distanceToRect(x, z, LANDING), distanceToRect(x, z, MOLE)));
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#3a8cc9', middle: '#a6d5ea', horizon: '#f5e7c6' },
    haze: { color: '#d8e8ec', near: 40, far: 210 },
    sun: { color: '#fff4d9', intensity: 3 },
    ambient: { sky: '#e0edf2', ground: '#b9ac86', intensity: 2.2 },
  },
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 23);
    if (y < SEA + 0.5) return PALETTE.sand;
    if (upness < 0.8) return PALETTE.cliff;
    if (distanceToRect(x, z, LANDING) < 1) return PALETTE.path;
    return patch > 0.4 ? PALETTE.grassLight : patch < -0.5 ? PALETTE.path : PALETTE.grass;
  },
  radius: 84,
  size: 220,
  ridge: 8,
  water: { level: SEA, color: PALETTE.sea },
  peaks: { shape: 'peak', count: 10, distance: [130, 170], height: [10, 20], light: PALETTE.andes, shade: PALETTE.andesDeep, cap: PALETTE.stone },
};

const height = siteHeight(SITE);

/** Houses up the hill. */
const HOUSES: Block[] = Array.from({ length: 22 }, (_, index) => ({
  x: -20 - (index % 5) * 9 - (index % 2) * 3,
  z: -40 + Math.floor(index / 5) * 14 + (index % 3) * 2,
}))
  .filter(({ x, z }) => distanceToRect(x, z, LANDING) > 5 && height(x, z) > SEA + 1)
  .flatMap(({ x, z }, index) => {
    const y = height(x, z) - 0.4;
    const w = 3 + (index % 3);
    return [
      blockSpanning([x - w / 2, x + w / 2], [y, y + 3.2], [z - 2.2, z + 2.2], { color: PALETTE.limewash }),
      blockSpanning([x - w / 2 - 0.2, x + w / 2 + 0.2], [y + 3.2, y + 3.6], [z - 2.4, z + 2.4], { color: PALETTE.terracotta, solid: false }),
    ];
  });

const AREA: ScatterArea = {
  height,
  within: { x: -20, z: -10, radius: 70 },
  floors: [LANDING, MOLE],
  clear: [],
  minHeight: SEA + 1,
};

function Rhodes() {
  const growth = useMemo(
    () => ({
      pines: scatterIn(AREA, { seed: 51, count: 30, spacing: 5, scale: [0.9, 1.4] }),
      palms: scatterIn(AREA, { seed: 52, count: 14, spacing: 5, scale: [0.9, 1.2] }),
      bushes: scatterIn(AREA, { seed: 53, count: 40, spacing: 3, scale: [0.6, 1] }),
      grass: scatterIn(AREA, { seed: 54, count: 200, spacing: 0.9, scale: [0.8, 1.3] }),
    }),
    [],
  );
  const statue = useMemo(helios, []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={statue} />
      <Blocks blocks={[...MOLE_BLOCKS, ...SHIPS, ...HOUSES]} />
      <Grove geometry={() => pineGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.pines} solid="pine" />
      <Grove geometry={() => palmGeometry(PALETTE.leaf, PALETTE.jungleLeaf)} items={growth.palms} solid="palm" />
      <Grove geometry={() => bushGeometry(PALETTE.leafLight, PALETTE.grassDeep)} items={growth.bushes} />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Discovery lore={COLOSSUS_OF_RHODES} position={[2.2, BASE, MOLE.maxZ - 2]} yaw={Math.PI} stone={PALETTE.limestone} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.18,
  pitch: 1000,
  chords: [[50, 54, 57, 62], [52, 55, 59, 64], [47, 54, 59, 62], [49, 52, 57, 61]],
  calls: [{ voice: 'creak', every: [10, 26], level: 0.04, echo: 0.4, where: 'outdoors' }],
  outdoors: 'stone',
  surf: 0.09,
});

export default sitePlace(Rhodes, height, SOUNDS, SEA);
