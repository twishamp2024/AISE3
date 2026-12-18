import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect, type Rect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { broadleafGeometry, bushGeometry, palmGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { stairs } from '../build';
import { Discovery } from '../Discovery';
import { CHRIST_THE_REDEEMER } from '../lore/modern';
import { siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * The summit of Corcovado, with the statue on its pedestal and the chapel in
 * its base, the forest falling away below and the bay beyond. Smaller than
 * the real statue and mountain.
 */

const BASE = YARD_HEIGHT;
const SUMMIT: Rect = { minX: -18, maxX: 18, minZ: -28, maxZ: 36 };
const SEA = BASE - 64;
const STATUE = { x: 0, z: 24 };
const TERRACE = { half: 7, top: BASE + 1.2 };
const PEDESTAL = { half: 3.2, height: 5 };

const SOAP = PALETTE.soapstone;
const SOAP_SHADE = PALETTE.soapstoneShade;

const landscape = (x: number, z: number) => {
  const away = distanceToRect(x, z, SUMMIT);
  // A steep fall, then the foothills and city along the shore to the north and west, the bay to the south-east.
  const fall = -smoothstep(1, 50, away) * 66;
  const angle = Math.atan2(z, x);
  const shore = Math.cos(angle + 2.2) > -0.1 ? smoothstep(60, 80, away) * 3 : -smoothstep(60, 90, away) * 6;
  const knobs = hashPoint(Math.round(x / 9), 0, Math.round(z / 9), 5) * 3 * smoothstep(8, 30, away);
  return BASE + fall + shore + knobs;
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#2f86cf', middle: '#9fd1ea', horizon: '#f3e7cf' },
    haze: { color: '#cfe1e6', near: 50, far: 260 },
    sun: { color: '#fff3dc', intensity: 3 },
    ambient: { sky: '#dbeaf2', ground: '#7c9c72', intensity: 2.2 },
  },
  shelter: (x, y, z) => (Math.abs(x - STATUE.x) < PEDESTAL.half && Math.abs(z - STATUE.z) < PEDESTAL.half && y < TERRACE.top + PEDESTAL.height ? 0.9 : 0),
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 47);
    if (y < SEA + 0.6) return PALETTE.sand;
    if (distanceToRect(x, z, SUMMIT) < 0.5) return PALETTE.path;
    if (upness < 0.62) return PALETTE.cliff;
    return patch > 0.3 ? PALETTE.jungle : patch < -0.4 ? PALETTE.jungleDeep : PALETTE.jungleLight;
  },
  radius: 44,
  size: 280,
  ridge: false,
  water: { level: SEA, color: PALETTE.sea },
  peaks: { shape: 'peak', count: 14, distance: [150, 200], height: [20, 45], light: PALETTE.jungle, shade: PALETTE.jungleDeep, cap: PALETTE.jungleLight },
  clouds: { light: '#ffffff', shade: '#e8eef2' },
};

const height = siteHeight(SITE);

function redeemer(): Block[] {
  const { x, z } = STATUE;
  const deck = TERRACE.top;
  const top = deck + PEDESTAL.height;
  const { half } = PEDESTAL;
  const blocks: Block[] = [
    // The terrace, with steps up from the summit path
    blockSpanning([x - TERRACE.half, x + TERRACE.half], [BASE - 1, deck], [z - TERRACE.half, z + TERRACE.half], { color: PALETTE.limestoneShade }),
    ...stairs({ x, z: z - TERRACE.half - 3 * 0.5, toward: '+z', y: BASE, steps: 3, rise: 0.4, tread: 0.5, width: 5, color: PALETTE.limestoneShade }),
    // The pedestal: hollow, with the chapel inside and its door facing the steps
    blockSpanning([x - half, x - 0.8], [deck, top], [z - half, z - half + 0.5], { color: SOAP_SHADE }),
    blockSpanning([x + 0.8, x + half], [deck, top], [z - half, z - half + 0.5], { color: SOAP_SHADE }),
    blockSpanning([x - 0.8, x + 0.8], [deck + 2.4, top], [z - half, z - half + 0.5], { color: SOAP_SHADE }),
    blockSpanning([x - half, x + half], [deck, top], [z + half - 0.5, z + half], { color: SOAP_SHADE }),
    blockSpanning([x - half, x - half + 0.5], [deck, top], [z - half, z + half], { color: SOAP_SHADE }),
    blockSpanning([x + half - 0.5, x + half], [deck, top], [z - half, z + half], { color: SOAP_SHADE }),
    blockSpanning([x - half - 0.3, x + half + 0.3], [top, top + 0.5], [z - half - 0.3, z + half + 0.3], { color: SOAP }),
    // In the chapel: an altar and a small cross
    blockSpanning([x - 0.9, x + 0.9], [deck, deck + 1], [z + half - 1.3, z + half - 0.6], { color: SOAP }),
    blockSpanning([x - 0.06, x + 0.06], [deck + 1.4, deck + 2.6], [z + half - 0.58, z + half - 0.52], { color: PALETTE.gold, solid: false }),
    blockSpanning([x - 0.4, x + 0.4], [deck + 2.1, deck + 2.22], [z + half - 0.58, z + half - 0.52], { color: PALETTE.gold, solid: false }),
  ];
  // The statue: robe, body, outstretched arms and head, in Art Deco planes
  const foot = top + 0.5;
  blocks.push(
    { at: [x, foot, z], size: [3.4, 1.4, 2.6], color: SOAP_SHADE, solid: false },
    { at: [x, foot + 1.4, z], size: [3, 6.4, 2.2], taper: 0.92, color: SOAP, solid: false },
    // Folds of the robe, straight lines falling from the waist
    ...[-0.9, 0, 0.9].map((dx): Block => ({ at: [x + dx, foot + 1.4, z - 1.15], size: [0.3, 5.2, 0.2], color: SOAP_SHADE, solid: false })),
    { at: [x, foot + 7.8, z], size: [2.8, 0.5, 2.1], color: SOAP_SHADE, solid: false },
    { at: [x, foot + 8.3, z], size: [2.9, 2.6, 2], taper: 1.08, color: SOAP, solid: false },
    // Arms and the sleeves hanging beneath them
    blockSpanning([x - 7, x + 7], [foot + 10, foot + 10.8], [z - 0.45, z + 0.45], { color: SOAP, solid: false }),
    ...[-1, 1].flatMap((side) => [
      blockSpanning(side < 0 ? [x - 4.6, x - 1.4] : [x + 1.4, x + 4.6], [foot + 8.6, foot + 10.05], [z - 0.35, z + 0.35], { color: SOAP_SHADE, solid: false }),
      blockSpanning(side < 0 ? [x - 7.6, x - 7] : [x + 7, x + 7.6], [foot + 9.9, foot + 10.9], [z - 0.25, z + 0.25], { color: SOAP, solid: false }),
    ]),
    { at: [x, foot + 10.9, z], size: [0.7, 0.5, 0.7], sides: 6, color: SOAP, solid: false },
    { at: [x, foot + 11.3, z], size: [1.25, 1.5, 1.35], taper: 0.85, color: SOAP, solid: false },
    { at: [x, foot + 11.6, z + 0.25], size: [1.45, 1.3, 1.1], taper: 0.8, color: SOAP_SHADE, solid: false },
  );
  return blocks;
}

/** A railing round the edge of the summit, so nobody steps off the mountain. */
const RAILING: Block[] = [
  blockSpanning([SUMMIT.minX, SUMMIT.maxX], [BASE - 0.5, BASE + 1], [SUMMIT.minZ - 0.3, SUMMIT.minZ], { color: PALETTE.limestone }),
  blockSpanning([SUMMIT.minX, SUMMIT.maxX], [BASE - 0.5, BASE + 1], [SUMMIT.maxZ, SUMMIT.maxZ + 0.3], { color: PALETTE.limestone }),
  blockSpanning([SUMMIT.minX - 0.3, SUMMIT.minX], [BASE - 0.5, BASE + 1], [SUMMIT.minZ, SUMMIT.maxZ], { color: PALETTE.limestone }),
  blockSpanning([SUMMIT.maxX, SUMMIT.maxX + 0.3], [BASE - 0.5, BASE + 1], [SUMMIT.minZ, SUMMIT.maxZ], { color: PALETTE.limestone }),
];

/** Sugarloaf Mountain, out in the bay. */
const SUGARLOAF: Block[] = [
  { at: [96, SEA - 2, 74], size: [26, 54, 30], sides: 8, taper: 0.42, color: PALETTE.cliff, wear: 0.1, solid: false },
  { at: [96, SEA + 52, 74], size: [11, 6, 12.5], sides: 8, taper: 0.4, color: PALETTE.jungle, solid: false },
  { at: [74, SEA - 2, 80], size: [16, 24, 16], sides: 7, taper: 0.4, color: PALETTE.jungleDeep, solid: false },
];

/** The city along the shore far below. */
const CITY: Block[] = Array.from({ length: 140 }, (_, index) => {
  const angle = -2.4 + (index % 35) * 0.04 - 0.7;
  const radius = 92 + Math.floor(index / 35) * 7 + (index % 3) * 1.5;
  return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, index };
})
  .filter(({ x, z }) => height(x, z) > SEA + 0.4)
  .map(({ x, z, index }): Block => {
    const tall = 2 + (index % 5) * 1.6;
    return { at: [x, height(x, z) - 0.5, z], size: [3 + (index % 2), tall, 3], yaw: index * 0.3, color: index % 4 ? PALETTE.limewash : PALETTE.terracotta, solid: false };
  });

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 4, radius: 120 },
  floors: [SUMMIT],
  clear: [],
  minHeight: SEA + 2,
};

function Corcovado() {
  const growth = useMemo(
    () => ({
      forest: scatterIn(AREA, { seed: 101, count: 300, spacing: 3, scale: [0.9, 1.6], maxSlope: 0.9 }),
      palms: scatterIn(AREA, { seed: 102, count: 60, spacing: 4, scale: [1, 1.4], maxSlope: 0.9 }),
      bushes: scatterIn({ ...AREA, within: { x: 0, z: 4, radius: 46 } }, { seed: 103, count: 60, spacing: 2, scale: [0.6, 1.1], maxSlope: 0.9 }),
    }),
    [],
  );
  const statue = useMemo(redeemer, []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={statue} />
      <Blocks blocks={[...RAILING, ...SUGARLOAF, ...CITY]} />
      <pointLight color={PALETTE.lamp} intensity={7} distance={7} position={[STATUE.x, TERRACE.top + 3, STATUE.z]} />
      <Grove geometry={() => broadleafGeometry(PALETTE.jungleLeafLight, PALETTE.jungleLeaf)} items={growth.forest} solid="broadleaf" />
      <Grove geometry={() => palmGeometry(PALETTE.jungleLeafLight, PALETTE.jungleLeaf)} items={growth.palms} solid="palm" />
      <Grove geometry={() => bushGeometry(PALETTE.jungleLight, PALETTE.jungle)} items={growth.bushes} />
      <Discovery lore={CHRIST_THE_REDEEMER} position={[5.5, BASE, STATUE.z - TERRACE.half - 5]} yaw={Math.PI} stone={PALETTE.soapstoneShade} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.24,
  pitch: 900,
  chords: [[52, 56, 59, 64], [54, 57, 61, 66], [49, 56, 59, 64], [47, 54, 57, 62]],
  calls: [
    { voice: 'songbird', every: [7, 18], level: 0.05, echo: 0.6, where: 'outdoors' },
    { voice: 'insects', every: [8, 20], level: 0.04, echo: 0.3, where: 'outdoors' },
  ],
  outdoors: 'stone',
});

export default sitePlace(Corcovado, height, SOUNDS, SEA);
