import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect, type Rect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { broadleafGeometry, bushGeometry, flowerGeometry, grassGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { around, gable, stairs } from '../build';
import { Discovery } from '../Discovery';
import { MACHU_PICCHU } from '../lore/modern';
import { siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * A small part of the estate on its ridge: houses round a plaza, the curved
 * Temple of the Sun, the Temple of the Three Windows, the Intihuatana on its
 * mound, and terraces stepping down both sides. Roofs of thatch are put back.
 */

const BASE = YARD_HEIGHT;
const RIDGE: Rect = { minX: -30, maxX: 30, minZ: -30, maxZ: 66 };
const TERRACE = { width: 4, drop: 2.4, count: 6 };
const RIVER = BASE - 58;

const STONE = PALETTE.incaStone;
const SHADE = PALETTE.incaShade;
const turf = (top: string) => ({ normal }: { normal: { y: number } }) => (normal.y > 0.6 ? top : STONE);

const landscape = (x: number, z: number) => {
  const away = Math.max(0, distanceToRect(x, z, RIDGE));
  // Terraced sides, then the gorge of the Urubamba far below.
  // Level steps, so each terrace wall stands on ground as flat as its top.
  const terraces = Math.min(Math.ceil(away / TERRACE.width), TERRACE.count) * TERRACE.drop;
  const gorge = smoothstep(TERRACE.count * TERRACE.width, TERRACE.count * TERRACE.width + 30, away) * 44;
  return BASE - terraces - gorge - 0.05;
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#5a93c4', middle: '#c0d8e2', horizon: '#eae6dc' },
    haze: { color: '#d7dfe0', near: 30, far: 170 },
    sun: { color: '#fff1da', intensity: 2.7 },
    ambient: { sky: '#e0e8ea', ground: '#7d9a6f', intensity: 2.3 },
  },
  landscape,
  ground: ({ x, y, z, upness }) => {
    if (y < RIVER + 0.5) return PALETTE.sand;
    if (upness < 0.7) return PALETTE.cliff;
    if (distanceToRect(x, z, { minX: -4, maxX: 4, minZ: 4, maxZ: 40 }) < 0.5) return PALETTE.grassLight;
    return hashPoint(x, y, z, 53) > 0.3 ? PALETTE.andes : PALETTE.grass;
  },
  radius: 64,
  size: 200,
  ridge: false,
  water: { level: RIVER, color: '#6fa59a' },
  peaks: { shape: 'spire', count: 26, distance: [90, 170], height: [40, 80], light: PALETTE.andes, shade: PALETTE.andesDeep, cap: PALETTE.cliff },
  clouds: { light: '#ffffff', shade: '#e4e9ea' },
};

const height = siteHeight(SITE);

/** Retaining walls along both sides of the ridge, each with steps down to the next. */
function terraces(): Block[] {
  const blocks: Block[] = [];
  for (let step = 1; step <= TERRACE.count; step++) {
    const top = BASE - step * TERRACE.drop;
    for (const side of [-1, 1]) {
      const inner = RIDGE.maxX + (step - 1) * TERRACE.width;
      const span: [number, number] = side > 0 ? [inner, inner + TERRACE.width] : [-inner - TERRACE.width, -inner];
      const length = RIDGE.maxZ - RIDGE.minZ - step * 6;
      blocks.push(blockSpanning(span, [top - 8, top], [RIDGE.minZ + step * 3, RIDGE.minZ + step * 3 + length], { color: turf(PALETTE.grass) }));
      // Steps up the face of the terrace above, towards the ridge
      blocks.push(...stairs({ x: side * (inner + 6 * 0.45), z: 18 + step * 1.5, toward: side > 0 ? '-x' : '+x', y: top, steps: 6, rise: TERRACE.drop / 6, tread: 0.45, width: 1.4, color: SHADE }));
    }
  }
  return blocks;
}

interface House {
  x: number;
  z: number;
  width: number;
  depth: number;
  /** Which way the door faces. */
  door: 'east' | 'west';
}

/** A stone house with a trapezoid doorway and a thatched roof. */
function house({ x, z, width, depth, door }: House): Block[] {
  const wall = 0.55;
  const tall = 2.6;
  const y = BASE;
  const doorSide = door === 'east' ? 1 : -1;
  const blocks: Block[] = [
    blockSpanning([x - width / 2, x + width / 2], [y, y + tall], [z - depth / 2, z - depth / 2 + wall], { color: STONE }),
    blockSpanning([x - width / 2, x + width / 2], [y, y + tall], [z + depth / 2 - wall, z + depth / 2], { color: STONE }),
  ];
  for (const side of [-1, 1]) {
    const x0 = x + side * width / 2 - (side > 0 ? wall : 0);
    if (side === doorSide) {
      blocks.push(
        blockSpanning([x0, x0 + wall], [y, y + tall], [z - depth / 2, z - 0.55], { color: STONE }),
        blockSpanning([x0, x0 + wall], [y, y + tall], [z + 0.55, z + depth / 2], { color: STONE }),
        blockSpanning([x0, x0 + wall], [y + 1.95, y + tall], [z - 0.55, z + 0.55], { color: STONE, solid: false }),
        // The doorway narrows towards the top
        ...[-1, 1].map((edge) => blockSpanning([x0, x0 + wall], [y + 1, y + 1.95], [z + edge * 0.55 - (edge > 0 ? 0.14 : 0), z + edge * 0.55 + (edge < 0 ? 0.14 : 0)], { color: STONE, solid: false })),
      );
    } else {
      blocks.push(blockSpanning([x0, x0 + wall], [y, y + tall], [z - depth / 2, z + depth / 2], { color: STONE }));
    }
  }
  // Gable ends in stone, then the thatch
  for (const end of [-1, 1]) {
    const z0 = z + end * depth / 2 - (end > 0 ? wall : 0);
    [0, 1, 2].forEach((tier) => blocks.push(blockSpanning([x - width / 2 + tier * (width / 6) + 0.2, x + width / 2 - tier * (width / 6) - 0.2], [y + tall + tier * 0.55, y + tall + (tier + 1) * 0.55], [z0, z0 + wall], { color: SHADE, solid: false })));
  }
  blocks.push(...gable([x, y + tall - 0.1, z], depth + 0.8, width + 1, 1.9, PALETTE.thatch, 'z'));
  return blocks;
}

const HOUSES: House[] = [
  { x: -14, z: 8, width: 6, depth: 5, door: 'east' },
  { x: -14, z: 16, width: 6, depth: 5, door: 'east' },
  { x: -14, z: 24, width: 6, depth: 5, door: 'east' },
  { x: 14, z: 10, width: 6, depth: 5, door: 'west' },
  { x: 14, z: 18, width: 6, depth: 5, door: 'west' },
  { x: 22, z: 26, width: 5, depth: 6, door: 'west' },
];

/** The Temple of the Sun: a curved wall on a rock, with windows. */
function templeOfTheSun(): Block[] {
  const at = { x: -16, z: 44 };
  return [
    { at: [at.x, BASE - 0.5, at.z], size: [10, 2.2, 10], sides: 9, color: PALETTE.cliff, wear: 0.2 },
    ...around(11, 4, (angle, dx, dz, index): Block => ({
      at: [at.x + dx, BASE + 1.7, at.z + dz], size: [2.4, index % 4 === 1 ? 1.4 : 3.4, 0.8], yaw: -angle + Math.PI / 2, color: STONE,
    }), -Math.PI * 0.1).slice(0, 8),
    // Above each window, the wall closes again
    ...around(11, 4, (angle, dx, dz): Block => ({
      at: [at.x + dx, BASE + 3.9, at.z + dz], size: [2.4, 1.2, 0.8], yaw: -angle + Math.PI / 2, color: STONE, solid: false,
    }), -Math.PI * 0.1).slice(0, 8).filter((_, index) => index % 4 === 1),
    // Stairs up onto the rock
    ...stairs({ x: at.x + 3, z: at.z - 7.4, toward: '+z', y: BASE, steps: 4, rise: 0.43, tread: 0.5, width: 1.6, color: SHADE }),
  ];
}

/** The Temple of the Three Windows: a wall of great fitted blocks, open on one side. */
function threeWindows(): Block[] {
  const at = { x: 12, z: 46 };
  const blocks: Block[] = [
    blockSpanning([at.x - 6, at.x + 6], [BASE, BASE + 1.2], [at.z + 2, at.z + 3], { color: SHADE }),
    blockSpanning([at.x - 6, at.x + 6], [BASE + 2.8, BASE + 3.6], [at.z + 2, at.z + 3], { color: SHADE }),
    ...[-6, -1.8, 0.6, 3.2, 5].map((x, index) => blockSpanning([at.x + x, at.x + x + [1.6, 0.8, 0.8, 0.8, 1][index]], [BASE + 1.2, BASE + 2.8], [at.z + 2, at.z + 3], { color: STONE })),
    ...[-1, 1].map((side) => blockSpanning([at.x + side * 6 - 0.5, at.x + side * 6 + 0.5], [BASE, BASE + 3.6], [at.z - 4, at.z + 3], { color: STONE })),
  ];
  return blocks;
}

/** The Intihuatana: a carved stone on top of a stepped mound. */
function intihuatana(): Block[] {
  const at = { x: 4, z: 58 };
  return [
    ...[0, 1, 2].map((tier) => blockSpanning([at.x - 5 + tier * 1.4, at.x + 5 - tier * 1.4], [BASE + tier * 0.8 - 0.4, BASE + (tier + 1) * 0.8], [at.z - 5 + tier * 1.4, at.z + 5 - tier * 1.4], { color: turf(PALETTE.grassLight) })),
    ...stairs({ x: at.x, z: at.z - 5.4, toward: '+z', y: BASE, steps: 6, rise: 0.4, tread: 0.7, width: 1.4, color: SHADE }),
    { at: [at.x, BASE + 2.4, at.z], size: [2, 0.6, 1.4], color: PALETTE.cliff, wear: 0.05 },
    { at: [at.x + 0.3, BASE + 3, at.z], size: [0.45, 0.8, 0.45], taper: 0.75, color: PALETTE.cliff, wear: 0.05 },
  ];
}

/** Huayna Picchu, the peak behind the ruins. */
const PEAK: Block[] = [
  { at: [4, RIVER - 4, 118], size: [64, 118, 54], sides: 7, taper: 0.1, color: ({ normal }) => (normal.y > 0.25 ? PALETTE.andes : PALETTE.andesDeep), wear: 0.06, solid: false },
];

/** Two llamas grazing on the plaza. */
const LLAMAS: Block[] = [
  { x: -2, z: 18, yaw: 0.8, wool: '#f2ead9' },
  { x: 2.5, z: 26, yaw: -2.4, wool: '#8a6346' },
].flatMap(({ x, z, yaw, wool }): Block[] => {
  const ahead = (d: number): [number, number] => [x + Math.sin(yaw) * d, z + Math.cos(yaw) * d];
  const [nx, nz] = ahead(0.6);
  const [hx, hz] = ahead(0.75);
  return [
    { at: [x, BASE + 0.6, z], size: [0.6, 0.6, 1.2], yaw, color: wool, solid: false },
    ...[-1, 1].flatMap((side) => [-0.45, 0.45].map((d): Block => {
      const [lx, lz] = ahead(d);
      return { at: [lx + Math.cos(yaw) * side * 0.2, BASE, lz - Math.sin(yaw) * side * 0.2], size: [0.14, 0.62, 0.14], yaw, color: wool, solid: false };
    })),
    { at: [nx, BASE + 1, nz], size: [0.25, 0.9, 0.25], yaw, color: wool, solid: false },
    { at: [hx, BASE + 1.85, hz], size: [0.3, 0.3, 0.5], yaw, color: wool, solid: false },
  ];
});

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 20, radius: 90 },
  floors: [RIDGE],
  clear: [],
  minHeight: RIVER + 1,
};

function Picchu() {
  const growth = useMemo(
    () => ({
      trees: scatterIn({ ...AREA, minHeight: RIVER + 1 }, { seed: 111, count: 160, spacing: 3, scale: [0.8, 1.4], maxSlope: 1.2 }),
      grass: scatterIn({ ...AREA, floors: [], within: { x: 0, z: 18, radius: 50 } }, { seed: 112, count: 260, spacing: 0.8, scale: [0.8, 1.3], pathClearance: 0 }),
      flowers: scatterIn({ ...AREA, floors: [], within: { x: 0, z: 18, radius: 50 } }, { seed: 113, count: 50, spacing: 1, scale: [0.8, 1.2] }),
      bushes: scatterIn(AREA, { seed: 114, count: 60, spacing: 2.5, scale: [0.6, 1.1], maxSlope: 1.2 }),
    }),
    [],
  );
  const built = useMemo(() => [...terraces(), ...HOUSES.flatMap(house)], []);
  const temples = useMemo(() => [...templeOfTheSun(), ...threeWindows(), ...intihuatana()], []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={built} />
      <Blocks blocks={[...temples, ...PEAK, ...LLAMAS]} />
      <Grove geometry={() => broadleafGeometry(PALETTE.jungleLeafLight, PALETTE.jungleLeaf)} items={growth.trees} solid="broadleaf" />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Grove geometry={() => flowerGeometry(PALETTE.petalGold)} items={growth.flowers} castShadow={false} />
      <Grove geometry={() => bushGeometry(PALETTE.jungleLight, PALETTE.jungle)} items={growth.bushes} />
      <Discovery lore={MACHU_PICCHU} position={[5, BASE, 2]} yaw={Math.PI} stone={STONE} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.2,
  pitch: 760,
  chords: [[45, 52, 57, 60], [43, 50, 55, 59], [41, 48, 53, 57], [43, 50, 55, 62]],
  calls: [
    { voice: 'longCall', every: [18, 40], level: 0.04, echo: 1, where: 'outdoors' },
    { voice: 'songbird', every: [9, 20], level: 0.04, echo: 0.6, where: 'outdoors' },
  ],
  outdoors: 'grass',
  surf: 0.03,
});

export default sitePlace(Picchu, height, SOUNDS, RIVER);
