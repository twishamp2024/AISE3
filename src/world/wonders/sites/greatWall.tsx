import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect } from '@/lib/geometry2d';
import { lerp, smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { broadleafGeometry, bushGeometry, grassGeometry, pineGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { Discovery } from '../Discovery';
import { GREAT_WALL } from '../lore/modern';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * A Ming section of brick on a mountain ridge, like those north of Beijing:
 * a walkway between parapets, watchtowers along it, and steps up from the
 * slope. At a smaller scale.
 */

const BASE = YARD_HEIGHT;
/** The wall runs east to west along the ridge, south of the factory. */
const LINE = 30;
const HALF = 3;
const WALK = 6.5;
const SEGMENT = 2;
const SPAN = 74;
const TOWERS = [-38, 16, 58];
const STAIRS_TO = -6;

/** The crest of the ridge under the wall. */
const crest = (x: number) => BASE + 3.5 + Math.sin(x * 0.045 + 0.6) * 3.5 + Math.sin(x * 0.11) * 0.6;
/** The walkway's height: always the same distance above the crest. */
const walk = (x: number) => crest(x) + WALK;

const landscape = (x: number, z: number) => {
  if (z <= LINE) return lerp(BASE, crest(x), smoothstep(4, LINE - HALF, z));
  // Down into a valley beyond the wall, then up again into further mountains.
  return crest(x) - smoothstep(LINE + HALF, LINE + 26, z) * 12 + smoothstep(LINE + 40, LINE + 70, z) * 26;
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#5a96c6', middle: '#bcd7e2', horizon: '#f1dcc4' },
    haze: { color: '#d9dfdc', near: 30, far: 180 },
    sun: { color: '#ffecd0', intensity: 2.7 },
    ambient: { sky: '#dfe6e6', ground: '#8f9a76', intensity: 2.2 },
  },
  shelter: (x, y, z) => (TOWERS.some((tower) => Math.abs(x - tower) < 4 && Math.abs(z - LINE) < 4 && y < walk(tower) + 4.5 && y > walk(tower) - 1) ? 0.8 : 0),
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 37);
    if (upness < 0.74) return PALETTE.cliff;
    if (distanceToRect(x, z, LANDING) < 1) return PALETTE.path;
    if (patch > 0.55) return PALETTE.grassLight;
    return patch < -0.55 ? PALETTE.grassDeep : PALETTE.grass;
  },
  radius: 82,
  size: 210,
  peaks: { shape: 'peak', count: 30, distance: [100, 170], height: [24, 46], light: PALETTE.andes, shade: PALETTE.andesDeep, cap: PALETTE.cliff },
  clouds: { light: '#ffffff', shade: '#e6e8ea' },
};

const height = siteHeight(SITE);

const BRICK = PALETTE.wallBrick;
const SHADE = PALETTE.wallBrickShade;
const inTower = (x: number) => TOWERS.some((tower) => Math.abs(x - tower) < 4.5);

function wall(): Block[] {
  const blocks: Block[] = [];
  for (let x0 = -SPAN; x0 < SPAN; x0 += SEGMENT) {
    const x1 = x0 + SEGMENT;
    const mid = x0 + SEGMENT / 2;
    const top = walk(mid);
    const ground = Math.min(height(x0, LINE - HALF), height(x1, LINE - HALF), height(x0, LINE + HALF), height(x1, LINE + HALF)) - 1;
    const index = Math.round((x0 + SPAN) / SEGMENT);
    blocks.push(blockSpanning([x0, x1], [ground, top], [LINE - HALF, LINE + HALF], { color: index % 2 ? BRICK : SHADE, wear: 0.04 }));
    if (inTower(mid)) continue;
    // A low parapet facing home, crenellations facing the steppe, and a gap where the stairs come up.
    if (Math.abs(mid - STAIRS_TO) > 1.2) blocks.push(blockSpanning([x0, x1], [top, top + 1], [LINE - HALF, LINE - HALF + 0.5], { color: SHADE }));
    blocks.push(blockSpanning([x0, x1], [top, top + (index % 2 ? 1.6 : 0.9)], [LINE + HALF - 0.5, LINE + HALF], { color: SHADE }));
  }
  return blocks;
}

/** A watchtower, hollow, with arches where the walkway runs through and windows north and south. */
function tower(x: number): Block[] {
  const floor = walk(x);
  const roof = floor + 4.2;
  const half = 4.5;
  const wallT = 0.7;
  const blocks: Block[] = [
    blockSpanning([x - half, x + half], [floor - 0.05, floor], [LINE - half, LINE + half], { color: SHADE }),
    blockSpanning([x - half, x + half], [crest(x) - 1, floor - 0.05], [LINE - half, LINE + half], { color: BRICK }),
    blockSpanning([x - half, x + half], [roof, roof + 0.6], [LINE - half, LINE + half], { color: SHADE }),
  ];
  for (const side of [-1, 1]) {
    // North and south walls with a window each
    const z0 = LINE + side * half - (side > 0 ? wallT : 0);
    const z1 = z0 + wallT;
    blocks.push(
      blockSpanning([x - half, x - 0.7], [floor, roof], [z0, z1], { color: BRICK }),
      blockSpanning([x + 0.7, x + half], [floor, roof], [z0, z1], { color: BRICK }),
      blockSpanning([x - 0.7, x + 0.7], [floor, floor + 1.2], [z0, z1], { color: BRICK }),
      blockSpanning([x - 0.7, x + 0.7], [floor + 2.6, roof], [z0, z1], { color: BRICK }),
    );
    // East and west walls with an arch for the walkway
    const x0 = x + side * half - (side > 0 ? wallT : 0);
    const x1 = x0 + wallT;
    blocks.push(
      blockSpanning([x0, x1], [floor, roof], [LINE - half, LINE - 1.3], { color: BRICK }),
      blockSpanning([x0, x1], [floor, roof], [LINE + 1.3, LINE + half], { color: BRICK }),
      blockSpanning([x0, x1], [floor + 2.8, roof], [LINE - 1.3, LINE + 1.3], { color: BRICK }),
    );
  }
  // Crenellations round the roof
  for (let i = -2; i <= 2; i++) {
    for (const side of [-1, 1]) {
      blocks.push(
        blockSpanning([x + i * 1.8 - 0.45, x + i * 1.8 + 0.45], [roof + 0.6, roof + 1.4], [LINE + side * half - 0.3, LINE + side * half + 0.3], { color: SHADE, solid: false }),
        blockSpanning([x + side * half - 0.3, x + side * half + 0.3], [roof + 0.6, roof + 1.4], [LINE + i * 1.8 - 0.45, LINE + i * 1.8 + 0.45], { color: SHADE, solid: false }),
      );
    }
  }
  return blocks;
}

/** Steps up the north face of the wall, from the slope to the gap in the parapet. */
function climb(): Block[] {
  const top = walk(STAIRS_TO);
  const run = 0.5;
  const z = LINE - HALF - 1.1;
  let start = height(STAIRS_TO - 14, z);
  const steps = Math.ceil((top - start) / 0.36);
  const from = STAIRS_TO + 1 - steps * run;
  start = height(from, z);
  const rise = (top - start) / steps;
  return Array.from({ length: steps }, (_, index) => {
    const x0 = from + index * run;
    const below = Math.min(start, height(x0, z - 1.1), height(x0 + run, z - 1.1)) - 1;
    return blockSpanning([x0, x0 + run], [below, start + (index + 1) * rise], [z - 1.1, z + 1.1], { color: index % 2 ? BRICK : SHADE });
  }).concat([blockSpanning([STAIRS_TO + 1 - 0.01, STAIRS_TO + 1.6], [start, top], [z - 1.1, LINE - HALF], { color: SHADE })]);
}

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 10, radius: 78 },
  floors: [LANDING, { minX: -SPAN - 2, maxX: SPAN + 2, minZ: LINE - HALF - 3, maxZ: LINE + HALF + 1 }],
  clear: [],
};

function Badaling() {
  const growth = useMemo(
    () => ({
      pines: scatterIn(AREA, { seed: 11, count: 40, spacing: 5, scale: [0.8, 1.4] }),
      autumn: scatterIn(AREA, { seed: 12, count: 34, spacing: 4, scale: [0.6, 1] }),
      bushes: scatterIn(AREA, { seed: 13, count: 60, spacing: 2.5, scale: [0.5, 1] }),
      grass: scatterIn(AREA, { seed: 14, count: 240, spacing: 0.9, scale: [0.8, 1.4] }),
      rocks: scatterIn(AREA, { seed: 15, count: 24, spacing: 4, scale: [0.5, 1.2] }),
    }),
    [],
  );
  const blocks = useMemo(() => [...wall(), ...climb()], []);
  const towers = useMemo(() => TOWERS.flatMap(tower), []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={blocks} />
      <Blocks blocks={towers} />
      <Grove geometry={() => pineGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.pines} solid="pine" />
      <Grove geometry={() => broadleafGeometry('#e3a248', '#c0662f')} items={growth.autumn} solid="broadleaf" />
      <Grove geometry={() => bushGeometry(PALETTE.leafLight, PALETTE.grassDeep)} items={growth.bushes} />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Grove geometry={() => rockGeometry(PALETTE.moss, PALETTE.cliff, PALETTE.stoneDark)} items={growth.rocks} solid="rock" />
      <Discovery lore={GREAT_WALL} position={[STAIRS_TO - 20, height(STAIRS_TO - 20, 18), 18]} yaw={Math.PI} stone={BRICK} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.22,
  pitch: 650,
  chords: [[45, 52, 57, 64], [43, 50, 55, 62], [41, 48, 55, 60], [43, 50, 57, 59]],
  calls: [
    { voice: 'longCall', every: [20, 45], level: 0.035, echo: 0.9, where: 'outdoors' },
    { voice: 'songbird', every: [10, 24], level: 0.04, echo: 0.4, where: 'outdoors' },
  ],
  outdoors: 'grass',
});

export default sitePlace(Badaling, height, SOUNDS);
