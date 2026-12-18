import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { broadleafGeometry, flowerGeometry, grassGeometry, pineGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { column } from '../build';
import { Discovery } from '../Discovery';
import { STATUE_OF_ZEUS } from '../lore/ancient';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';
import { placed, temple } from '../temple';

/*
 * The Temple of Zeus at Olympia, with Phidias's statue inside. The statue
 * follows the coins of Elis and Pausanias's description, much simplified.
 */

const BASE = YARD_HEIGHT;
const TEMPLE_AT = [0, BASE, 34] as const;
const TEMPLE = temple({
  halfX: 11, halfZ: 22, steps: 3, rise: 0.45, columnHeight: 8.5, columnWidth: 1.3, columnEvery: 4.4, order: 'doric',
  cella: { halfX: 6.6, halfZ: 15, door: 3.6, height: 8.5 },
  stone: PALETTE.limestone, shade: PALETTE.limestoneShade, roof: PALETTE.terracotta,
});
const FLOOR = BASE + TEMPLE.floor;
const FOOT = { minX: -14, maxX: 14, minZ: TEMPLE_AT[2] - 25, maxZ: TEMPLE_AT[2] + 25 };

/** Zeus enthroned at the back of the cella, nearly touching the ceiling. */
const SEAT_Z = TEMPLE_AT[2] + 9;
const GOLD = PALETTE.gold;
const IVORY = PALETTE.ivory;
const STATUE: Block[] = [
  // Base and pool of oil before it
  blockSpanning([-3.6, 3.6], [FLOOR, FLOOR + 1], [SEAT_Z - 2.4, SEAT_Z + 3.4], { color: PALETTE.stoneDark }),
  blockSpanning([-3.4, 3.4], [FLOOR, FLOOR + 0.06], [SEAT_Z - 7.6, SEAT_Z - 3.2], { color: PALETTE.ink, solid: false }),
  ...[-1, 1].map((side) => blockSpanning([side * 3.5 - 0.15, side * 3.5 + 0.15], [FLOOR, FLOOR + 0.3], [SEAT_Z - 7.8, SEAT_Z - 3], { color: PALETTE.marble })),
  blockSpanning([-3.5, 3.5], [FLOOR, FLOOR + 0.3], [SEAT_Z - 7.8, SEAT_Z - 7.5], { color: PALETTE.marble }),
  // Throne of cedar, ebony and gold
  blockSpanning([-2.6, 2.6], [FLOOR + 1, FLOOR + 3], [SEAT_Z - 1.4, SEAT_Z + 1.6], { color: PALETTE.woodDark, solid: false }),
  blockSpanning([-2.4, 2.4], [FLOOR + 3, FLOOR + 7.6], [SEAT_Z + 1.4, SEAT_Z + 2.2], { color: PALETTE.woodDark, solid: false }),
  ...[-1, 1].map((side) => blockSpanning([side * 2.6 - 0.3, side * 2.6 + 0.3], [FLOOR + 1, FLOOR + 4.2], [SEAT_Z - 1.6, SEAT_Z + 2], { color: GOLD, solid: false })),
  // Robe over the lap and legs, falling to the footstool
  blockSpanning([-1.9, 1.9], [FLOOR + 3, FLOOR + 3.9], [SEAT_Z - 1.9, SEAT_Z + 1.3], { color: GOLD, solid: false }),
  { at: [0, FLOOR + 1, SEAT_Z - 1.8], size: [3.4, 2.1, 1.2], taper: 0.85, color: GOLD, solid: false },
  blockSpanning([-1.6, 1.6], [FLOOR + 1, FLOOR + 1.5], [SEAT_Z - 3, SEAT_Z - 2], { color: PALETTE.goldShade, solid: false }),
  // Body: bare ivory chest, gold mantle over one shoulder
  { at: [0, FLOOR + 3.9, SEAT_Z + 0.3], size: [2.9, 3.1, 1.6], taper: 0.78, color: IVORY, solid: false },
  { at: [0.7, FLOOR + 3.9, SEAT_Z + 0.32], size: [1.6, 3.2, 1.7], taper: 0.7, color: GOLD, solid: false },
  { at: [0, FLOOR + 7, SEAT_Z + 0.3], size: [0.7, 0.5, 0.7], sides: 6, color: IVORY, solid: false },
  { at: [0, FLOOR + 7.4, SEAT_Z + 0.25], size: [1.25, 1.35, 1.3], taper: 0.85, color: IVORY, solid: false },
  { at: [0, FLOOR + 7.1, SEAT_Z - 0.35], size: [0.95, 0.9, 0.3], taper: 0.6, color: PALETTE.goldShade, solid: false },
  { at: [0, FLOOR + 8.6, SEAT_Z + 0.25], size: [1.45, 0.35, 1.45], sides: 8, color: PALETTE.leaf, solid: false },
  // Right arm forward, holding Nike; left arm raised on the sceptre
  blockSpanning([-2.1, -1.4], [FLOOR + 4.6, FLOOR + 5.2], [SEAT_Z - 2.2, SEAT_Z + 0.4], { color: IVORY, solid: false }),
  { at: [-1.75, FLOOR + 5.2, SEAT_Z - 2.3], size: [0.55, 1.3, 0.45], taper: 0.6, color: GOLD, solid: false },
  { at: [-1.75, FLOOR + 6.4, SEAT_Z - 2.3], size: [1.2, 0.18, 0.2], color: GOLD, solid: false },
  blockSpanning([1.4, 2.1], [FLOOR + 5.2, FLOOR + 6.8], [SEAT_Z - 0.3, SEAT_Z + 0.4], { color: IVORY, solid: false }),
  blockSpanning([2.2, 2.4], [FLOOR + 1, FLOOR + 9.2], [SEAT_Z - 0.6, SEAT_Z - 0.4], { color: GOLD, solid: false }),
  { at: [2.3, FLOOR + 9.2, SEAT_Z - 0.5], size: [0.6, 0.45, 0.4], taper: 0.5, color: PALETTE.goldShade, solid: false },
];

/** Fallen drums from the temple's columns, as an earthquake left them. One stands re-erected. */
const RUBBLE: Block[] = [
  ...[0, 1, 2, 3].map((index): Block => ({
    at: [-22 + index * 1.25, BASE + 0.65, 30 + index * 0.2], size: [1.3, 1.2, 1.3], sides: 10, tilt: [0, Math.PI / 2], yaw: 0.2, color: PALETTE.limestoneShade, wear: 0.05,
  })),
  ...column({ at: [-24, BASE, 46], height: 8.5, width: 1.3, color: PALETTE.limestone, order: 'doric' }),
  // The Philippeion, round and Ionic, to the north-west
  { at: [-26, BASE, 12], size: [9, 0.6, 9], sides: 18, color: PALETTE.limestoneShade },
  ...Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * Math.PI * 2;
    return column({ at: [-26 + Math.cos(angle) * 3.8, BASE + 0.6, 12 + Math.sin(angle) * 3.8], height: 4.4, width: 0.5, color: PALETTE.marble, order: 'ionic' });
  }).flat(),
  { at: [-26, BASE + 5, 12], size: [8.8, 0.5, 8.8], sides: 18, color: PALETTE.marble, solid: false },
  { at: [-26, BASE + 5.5, 12], size: [8.6, 1.6, 8.6], sides: 18, taper: 0.2, color: PALETTE.terracotta, solid: false },
];

const landscape = (x: number, z: number) => {
  // The Kronos hill rises to the north-east; the Alpheios valley opens to the south.
  const hill = 9 * Math.exp(-((x - 40) ** 2 + (z + 10) ** 2) / 900);
  const valley = -smoothstep(60, 80, z) * 2;
  const roll = Math.sin(x * 0.06) * Math.cos(z * 0.05) * 0.8;
  return BASE + (hill + valley + roll) * smoothstep(5, 18, distanceToRect(x, z, FOOT));
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#4f93c8', middle: '#b5d7e3', horizon: '#f4e5c4' },
    haze: { color: '#dfe2cf', near: 35, far: 190 },
    sun: { color: '#fff2d8', intensity: 2.8 },
    ambient: { sky: '#dfe7e0', ground: '#9fae7e', intensity: 2.2 },
  },
  shelter: (x, y, z) => (Math.abs(x) < 6.6 && Math.abs(z - TEMPLE_AT[2]) < 15 && y < FLOOR + 8.5 ? 0.85 : 0),
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 13);
    if (upness < 0.78) return PALETTE.cliff;
    if (distanceToRect(x, z, LANDING) < 1 || distanceToRect(x, z, FOOT) < 1.5) return PALETTE.path;
    return patch > 0.35 ? PALETTE.grassLight : patch < -0.5 ? PALETTE.grassDeep : PALETTE.grass;
  },
  radius: 80,
  size: 200,
  peaks: { shape: 'peak', count: 22, distance: [110, 170], height: [18, 34], light: PALETTE.andes, shade: PALETTE.andesDeep, cap: PALETTE.stone },
};

const height = siteHeight(SITE);

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 10, radius: 74 },
  floors: [LANDING, FOOT],
  clear: [{ x: -26, z: 12, radius: 7 }, { x: -24, z: 46, radius: 2 }, { x: -20, z: 30, radius: 4 }],
};

function Olympia() {
  const growth = useMemo(
    () => ({
      pines: scatterIn(AREA, { seed: 31, count: 34, spacing: 5, scale: [0.9, 1.5] }),
      olives: scatterIn(AREA, { seed: 32, count: 28, spacing: 4, scale: [0.6, 0.9] }),
      grass: scatterIn(AREA, { seed: 33, count: 260, spacing: 0.8, scale: [0.8, 1.4] }),
      flowers: scatterIn(AREA, { seed: 34, count: 70, spacing: 1, scale: [0.9, 1.2] }),
      stones: scatterIn(AREA, { seed: 35, count: 16, spacing: 4, scale: [0.4, 0.9] }),
    }),
    [],
  );
  const blocks = useMemo(() => placed(TEMPLE.blocks, TEMPLE_AT), []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={blocks} />
      <Blocks blocks={[...STATUE, ...RUBBLE]} />
      <pointLight color={PALETTE.lamp} intensity={22} distance={16} position={[0, FLOOR + 5.5, SEAT_Z - 6]} />
      <Grove geometry={() => pineGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.pines} solid="pine" />
      <Grove geometry={() => broadleafGeometry('#9fb38a', '#6f8a64')} items={growth.olives} solid="broadleaf" />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Grove geometry={() => flowerGeometry(PALETTE.petalWhite)} items={growth.flowers} castShadow={false} />
      <Grove geometry={() => rockGeometry(PALETTE.moss, PALETTE.limestone, PALETTE.limestoneShade)} items={growth.stones} solid="rock" />
      <Discovery lore={STATUE_OF_ZEUS} position={[4.5, BASE, TEMPLE_AT[2] - 26]} yaw={Math.PI} stone={PALETTE.limestone} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.14,
  pitch: 900,
  chords: [[50, 57, 62, 65], [48, 55, 60, 64], [46, 53, 58, 62], [45, 52, 57, 60]],
  calls: [
    { voice: 'insects', every: [6, 16], level: 0.06, echo: 0.2, where: 'outdoors' },
    { voice: 'songbird', every: [9, 22], level: 0.05, echo: 0.3, where: 'outdoors' },
  ],
  outdoors: 'grass',
});

export default sitePlace(Olympia, height, SOUNDS);
