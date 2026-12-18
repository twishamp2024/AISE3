import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect, type Rect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { bushGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { around, column, holed } from '../build';
import { Discovery } from '../Discovery';
import { PETRA } from '../lore/modern';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * Al-Khazneh, the Treasury, carved into the cliff at the end of the Siq. The
 * canyon is widened here so the factory fits; the real square is narrower.
 */

const BASE = YARD_HEIGHT;
const CLIFF = 30;
/** The canyon floor, the Siq running off it to the north, and the notch the Treasury is cut into. */
const CANYON: Rect = { minX: -24, maxX: 24, minZ: -32, maxZ: 26 };
const SIQ: Rect = { minX: -3, maxX: 3, minZ: -90, maxZ: -30 };
const NOTCH: Rect = { minX: -15, maxX: 15, minZ: 25, maxZ: 46 };
const FACE = 30;
const ROCK_TOP = BASE + 27;

const band = (y: number) => {
  const layer = Math.floor(y * 0.9 + Math.sin(y * 0.3) * 2) % 3;
  return layer === 0 ? PALETTE.roseRock : layer === 1 ? PALETTE.roseRockLight : PALETTE.roseRockDeep;
};

const landscape = (x: number, z: number) => {
  const open = Math.min(distanceToRect(x, z, CANYON), distanceToRect(x, z, SIQ), distanceToRect(x, z, NOTCH));
  const rise = smoothstep(0, 6, open) * CLIFF;
  const ledges = Math.floor(rise / 3) * 3 * 0.4 + rise * 0.6;
  const crags = hashPoint(Math.round(x / 6), 0, Math.round(z / 6), 3) * 4 * smoothstep(2, 10, open);
  return BASE + ledges + crags;
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#4b8fc9', middle: '#b8d6e3', horizon: '#f7d9b4' },
    haze: { color: '#f0cfb4', near: 30, far: 170 },
    sun: { color: '#fff0d4', intensity: 3 },
    ambient: { sky: '#e6dccf', ground: '#d08c72', intensity: 2.3 },
  },
  shelter: (x, y, z) => (Math.abs(x) < 6 && z > FACE && z < 44 && y < BASE + 6 ? 0.9 : distanceToRect(x, z, SIQ) <= 0 ? 0.4 : 0),
  landscape,
  ground: ({ x, y, z, upness }) => {
    if (upness < 0.7) return band(y);
    if (distanceToRect(x, z, LANDING) < 1) return PALETTE.path;
    return hashPoint(x, y, z, 43) > 0.3 ? PALETTE.roseRockLight : PALETTE.sand;
  },
  radius: 70,
  size: 190,
  ridge: false,
  peaks: { shape: 'mesa', count: 18, distance: [100, 160], height: [30, 46], light: PALETTE.roseRockLight, shade: PALETTE.roseRockDeep, cap: PALETTE.roseRock },
  motes: { color: PALETTE.roseRockLight, count: 30 },
};

const height = siteHeight(SITE);

/** The rock the Treasury is cut from, with its doorway, a corridor and the plain chamber behind. */
function rock(): Block[] {
  const color = ({ center }: { center: { y: number } }) => band(center.y);
  const doorway = { x: [-1.5, 1.5] as const, z: [FACE, 34] as const };
  const chamber = { x: [-5.5, 5.5] as const, z: [34, 43] as const };
  return [
    ...holed([NOTCH.minX, NOTCH.maxX], [BASE - 1, BASE + 6], [FACE, NOTCH.maxZ + 1], [doorway, chamber], { color }),
    blockSpanning([NOTCH.minX, NOTCH.maxX], [BASE + 6, ROCK_TOP], [FACE, NOTCH.maxZ + 1], { color }),
    // A step up into the doorway, and the chamber's floor
    blockSpanning([-2.2, 2.2], [BASE, BASE + 0.35], [FACE - 0.8, FACE + 0.4], { color: PALETTE.roseRockDeep }),
    blockSpanning([chamber.x[0], chamber.x[1]], [BASE - 1, BASE + 0.35], [doorway.z[0], chamber.z[1]], { color: PALETTE.roseRockDeep }),
  ];
}

/** The carved front: two orders of columns, pediments, and a round tholos with an urn on top. */
function facade(): Block[] {
  const stone = PALETTE.roseRockLight;
  const shade = PALETTE.roseRock;
  const blocks: Block[] = [];
  const front = FACE - 1.2;
  // Lower order: six columns, the middle four a portico
  [-8.4, -5, -1.8, 1.8, 5, 8.4].forEach((x) => blocks.push(...column({ at: [x, BASE + 0.35, front + 0.4], height: 10, width: 1, color: stone, order: 'plain' })));
  blocks.push(
    blockSpanning([-10, 10], [BASE, BASE + 0.35], [front - 0.6, FACE], { color: shade }),
    blockSpanning([-9.4, 9.4], [BASE + 10.35, BASE + 11.6], [front - 0.2, FACE], { color: shade, solid: false }),
    // Pediment over the portico, stepped
    ...[0, 1, 2, 3].map((step) => blockSpanning([-4.2 + step * 1.05, 4.2 - step * 1.05], [BASE + 11.6 + step * 0.55, BASE + 12.15 + step * 0.55], [front, FACE], { color: step % 2 ? stone : shade, solid: false })),
    // Figures on horseback carved between the outer columns, worn smooth
    ...[-1, 1].map((side) => blockSpanning([side * 6.7 - 0.8, side * 6.7 + 0.8], [BASE + 2, BASE + 6], [FACE - 0.4, FACE], { color: shade, solid: false })),
    // The doorway's frame
    blockSpanning([-2, 2], [BASE + 6, BASE + 6.6], [FACE - 0.3, FACE], { color: stone, solid: false }),
  );
  // Upper order: half-pediments either side and the tholos in the middle
  const upper = BASE + 14.2;
  blocks.push(blockSpanning([-10, 10], [upper - 0.3, upper], [front - 0.2, FACE], { color: shade, solid: false }));
  for (const side of [-1, 1]) {
    [7.2, 9.4].forEach((x) => blocks.push(...column({ at: [side * x, upper, front + 0.6], height: 7, width: 0.8, color: stone, solid: false })));
    blocks.push(
      blockSpanning([side * 6.4 - 1.6, side * 6.4 + 1.6], [upper + 7, upper + 7.6], [front + 0.2, FACE], { color: shade, solid: false }),
      ...[0, 1].map((step) => blockSpanning(side < 0 ? [-10 + step, -6.4] : [6.4, 10 - step], [upper + 7.6 + step * 0.5, upper + 8.1 + step * 0.5], [front + 0.3, FACE], { color: stone, solid: false })),
    );
  }
  blocks.push(
    { at: [0, upper, front + 2.2], size: [5, 0.4, 5], sides: 12, color: shade, solid: false },
    ...around(6, 2.1, (_, dx, dz): Block => ({ at: [dx, upper + 0.4, front + 2.2 + dz], size: [0.6, 6.4, 0.6], sides: 8, color: stone, solid: false })),
    { at: [0, upper + 0.4, front + 2.2], size: [3.4, 6.4, 3.4], sides: 10, color: shade, solid: false },
    { at: [0, upper + 6.8, front + 2.2], size: [5, 0.6, 5], sides: 12, color: shade, solid: false },
    { at: [0, upper + 7.4, front + 2.2], size: [4.6, 1.8, 4.6], sides: 12, taper: 0.2, color: stone, solid: false },
    // The urn of the treasure stories, scarred by gunfire
    { at: [0, upper + 9.2, front + 2.2], size: [1, 1.6, 1], sides: 8, taper: 0.6, color: stone, solid: false },
    { at: [0, upper + 10.8, front + 2.2], size: [0.5, 0.5, 0.5], sides: 6, color: PALETTE.roseRockDeep, solid: false },
  );
  return blocks;
}

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: -4, radius: 34 },
  floors: [LANDING, { minX: -12, maxX: 12, minZ: FACE - 4, maxZ: FACE + 2 }],
  clear: [],
};

/** Camels resting in the square, as they do for visitors today. */
const CAMELS: Block[] = [
  { x: -14, z: 14, yaw: 0.6 },
  { x: 15, z: 8, yaw: -2.2 },
].flatMap(({ x, z, yaw }): Block[] => {
  const ahead = (d: number): [number, number] => [x + Math.sin(yaw) * d, z + Math.cos(yaw) * d];
  const [hx, hz] = ahead(1.5);
  const [fx, fz] = ahead(2.3);
  return [
    { at: [x, BASE, z], size: [1.2, 0.8, 2.4], yaw, color: '#c79a62', solid: false },
    { at: [x, BASE + 0.8, z], size: [0.9, 0.6, 1.2], yaw, taper: 0.5, color: '#b5874f', solid: false },
    { at: [hx, BASE + 0.4, hz], size: [0.35, 1.4, 0.35], yaw, tilt: [0.5, 0], color: '#c79a62', solid: false },
    { at: [fx, BASE + 1.6, fz], size: [0.4, 0.4, 0.8], yaw, color: '#b5874f', solid: false },
  ];
});

function Treasury() {
  const growth = useMemo(
    () => ({
      rocks: scatterIn(AREA, { seed: 21, count: 26, spacing: 3, scale: [0.4, 1.2] }),
      bushes: scatterIn(AREA, { seed: 22, count: 14, spacing: 4, scale: [0.4, 0.8] }),
    }),
    [],
  );
  const carved = useMemo(() => [...rock(), ...facade()], []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={carved} />
      <Blocks blocks={CAMELS} />
      <pointLight color={PALETTE.lamp} intensity={10} distance={12} position={[0, BASE + 4, 39]} />
      <Grove geometry={() => rockGeometry(PALETTE.roseRockLight, PALETTE.roseRock, PALETTE.roseRockDeep)} items={growth.rocks} solid="rock" />
      <Grove geometry={() => bushGeometry('#8fa36a', '#6d7f52')} items={growth.bushes} />
      <Discovery lore={PETRA} position={[6, BASE, 20]} yaw={Math.PI} stone={PALETTE.roseRockLight} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.14,
  pitch: 520,
  chords: [[50, 53, 57, 62], [49, 52, 56, 61], [47, 50, 55, 59], [45, 49, 52, 57]],
  calls: [{ voice: 'longCall', every: [22, 48], level: 0.03, echo: 1, where: 'outdoors' }],
  outdoors: 'sand',
});

export default sitePlace(Treasury, height, SOUNDS);
