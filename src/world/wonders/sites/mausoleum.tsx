import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { broadleafGeometry, bushGeometry, grassGeometry, pineGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { colonnade, stairs } from '../build';
import { Discovery } from '../Discovery';
import { MAUSOLEUM } from '../lore/ancient';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * Pliny's tomb: a high podium, a ring of 36 Ionic columns, a stepped pyramid
 * roof and a four-horse chariot on top. One proposed arrangement of many,
 * at about half the size.
 */

const BASE = YARD_HEIGHT;
const AT = { x: 0, z: 38 };
const PODIUM = { halfX: 12, halfZ: 10, top: 10 };
const COLONNADE = { halfX: 9.6, halfZ: 7.6, height: 6 };
const ROOF_STEPS = 12;
const FOOT = { minX: AT.x - 16, maxX: AT.x + 16, minZ: AT.z - 22, maxZ: AT.z + 14 };
const SEA = BASE - 6;

const MARBLE = PALETTE.marble;
const SHADE = PALETTE.marbleShade;

function tomb(): Block[] {
  const { halfX, halfZ, top } = PODIUM;
  const y = BASE;
  const blocks: Block[] = [
    // The podium, with a burial chamber inside and a stone door on the north
    blockSpanning([AT.x - halfX - 0.6, AT.x + halfX + 0.6], [y, y + 1], [AT.z - halfZ - 0.6, AT.z + halfZ + 0.6], { color: SHADE }),
    blockSpanning([AT.x - halfX, AT.x - 1.6], [y + 1, y + top], [AT.z - halfZ, AT.z + halfZ], { color: MARBLE, wear: 0.03 }),
    blockSpanning([AT.x + 1.6, AT.x + halfX], [y + 1, y + top], [AT.z - halfZ, AT.z + halfZ], { color: MARBLE, wear: 0.03 }),
    blockSpanning([AT.x - 1.6, AT.x + 1.6], [y + 4.2, y + top], [AT.z - halfZ, AT.z + halfZ], { color: MARBLE }),
    blockSpanning([AT.x - 1.6, AT.x + 1.6], [y + 1, y + 4.2], [AT.z - 2, AT.z + halfZ], { color: MARBLE }),
    // The sarcophagus at the end of the passage
    blockSpanning([AT.x - 1.1, AT.x + 1.1], [y + 1, y + 2], [AT.z - 3.8, AT.z - 2.2], { color: PALETTE.granite }),
    // A frieze of battling figures round the top of the podium
    ...[-1, 1].flatMap((side) => [
      blockSpanning([AT.x - halfX - 0.05, AT.x + halfX + 0.05], [y + top - 1.4, y + top - 0.4], [AT.z + side * halfZ - 0.05, AT.z + side * halfZ + 0.05], { color: ({ center }) => (Math.floor(center.x * 1.3) % 2 ? PALETTE.glazedBlue : PALETTE.terracotta), solid: false }),
      blockSpanning([AT.x + side * halfX - 0.05, AT.x + side * halfX + 0.05], [y + top - 1.4, y + top - 0.4], [AT.z - halfZ, AT.z + halfZ], { color: PALETTE.glazedBlue, solid: false }),
    ]),
  ];
  // Colonnade, with a cella wall inside it
  const deck = y + top;
  blocks.push(
    ...colonnade([AT.x, deck, AT.z], COLONNADE.halfX, COLONNADE.halfZ, 2.4, { height: COLONNADE.height, width: 0.7, color: MARBLE, order: 'ionic' }),
    blockSpanning([AT.x - 6.4, AT.x + 6.4], [deck, deck + COLONNADE.height], [AT.z - 4.6, AT.z + 4.6], { color: SHADE }),
    blockSpanning([AT.x - halfX + 1.2, AT.x + halfX - 1.2], [deck + COLONNADE.height, deck + COLONNADE.height + 0.8], [AT.z - halfZ + 1.2, AT.z + halfZ - 1.2], { color: MARBLE, solid: false }),
  );
  // Stepped pyramid roof
  const roof = deck + COLONNADE.height + 0.8;
  for (let step = 0; step < ROOF_STEPS; step++) {
    const inset = step * 0.6;
    blocks.push(blockSpanning([AT.x - 10.4 + inset, AT.x + 10.4 - inset], [roof + step * 0.5, roof + (step + 1) * 0.5], [AT.z - 8.4 + inset, AT.z + 8.4 - inset], { color: step % 2 ? MARBLE : SHADE, solid: false }));
  }
  // The chariot and its four horses
  const crown = roof + ROOF_STEPS * 0.5;
  blocks.push(
    blockSpanning([AT.x - 2.4, AT.x + 2.4], [crown, crown + 0.6], [AT.z - 2.8, AT.z + 2.8], { color: SHADE, solid: false }),
    blockSpanning([AT.x - 1, AT.x + 1], [crown + 0.6, crown + 1.6], [AT.z + 0.6, AT.z + 2], { color: MARBLE, solid: false }),
    ...[-0.9, 0.9].map((x): Block => ({ at: [AT.x + x, crown + 0.6, AT.z + 1.3], size: [0.15, 1.3, 1.3], sides: 10, tilt: [0, Math.PI / 2], color: MARBLE, solid: false })),
    ...[-1.2, -0.4, 0.4, 1.2].flatMap((x) => [
      blockSpanning([AT.x + x - 0.25, AT.x + x + 0.25], [crown + 1.3, crown + 2.1], [AT.z - 1.6, AT.z + 0.2], { color: MARBLE, solid: false }),
      blockSpanning([AT.x + x - 0.2, AT.x + x + 0.2], [crown + 1.8, crown + 2.9], [AT.z - 2.1, AT.z - 1.5], { color: MARBLE, solid: false }),
      ...[-1.4, 0].map((dz) => blockSpanning([AT.x + x - 0.08, AT.x + x + 0.08], [crown + 0.6, crown + 1.4], [AT.z + dz - 0.1, AT.z + dz + 0.1], { color: MARBLE, solid: false })),
    ]),
  );
  // Lions standing guard along the podium's edge
  for (let x = -10; x <= 10; x += 4) {
    blocks.push(
      blockSpanning([AT.x + x - 0.3, AT.x + x + 0.3], [deck, deck + 0.7], [AT.z - halfZ + 0.3, AT.z - halfZ + 1.4], { color: SHADE, solid: false }),
      blockSpanning([AT.x + x - 0.25, AT.x + x + 0.25], [deck + 0.5, deck + 1.1], [AT.z - halfZ + 0.2, AT.z - halfZ + 0.6], { color: SHADE, solid: false }),
    );
  }
  return blocks;
}

/** Stairs up the west side to the colonnade, so the explorer can walk round it. */
const STAIRS: Block[] = stairs({ x: AT.x - PODIUM.halfX - 0.8, z: AT.z + PODIUM.halfZ, toward: '-z', y: BASE, steps: 25, rise: 0.4, tread: 0.62, width: 1.6, color: SHADE });
const LANDING_TOP = blockSpanning([AT.x - PODIUM.halfX - 1.6, AT.x - PODIUM.halfX], [BASE, BASE + PODIUM.top], [AT.z + PODIUM.halfZ - 25 * 0.62 - 1.6, AT.z + PODIUM.halfZ - 25 * 0.62], { color: SHADE });

const landscape = (x: number, z: number) => {
  // A bowl of hills round a harbour, like a theatre, as Vitruvius described Halicarnassus.
  const harbour = -smoothstep(55, 75, z) * 9;
  const bowl = smoothstep(26, 66, Math.abs(x)) * 8 + smoothstep(-34, -70, z) * 5;
  const roll = Math.sin(x * 0.07) * Math.cos(z * 0.06) * 0.7;
  return BASE + (harbour + bowl + roll) * smoothstep(4, 16, distanceToRect(x, z, FOOT));
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#3f8fc8', middle: '#a9d6e6', horizon: '#f6e3c0' },
    haze: { color: '#dde7e6', near: 40, far: 200 },
    sun: { color: '#fff3d8', intensity: 2.9 },
    ambient: { sky: '#e1ecef', ground: '#b4ad86', intensity: 2.2 },
  },
  shelter: (x, y, z) => (Math.abs(x - AT.x) < 1.6 && z > AT.z - PODIUM.halfZ && z < AT.z && y < BASE + 4.2 ? 0.9 : 0),
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 19);
    if (y < SEA + 0.4) return PALETTE.sand;
    if (upness < 0.8) return PALETTE.cliff;
    if (distanceToRect(x, z, LANDING) < 1 || distanceToRect(x, z, FOOT) < 1.5) return PALETTE.path;
    return patch > 0.4 ? PALETTE.grassLight : patch < -0.5 ? PALETTE.sand : PALETTE.grass;
  },
  radius: 82,
  size: 210,
  water: { level: SEA, color: PALETTE.sea },
  peaks: { shape: 'peak', count: 14, distance: [120, 170], height: [12, 24], light: PALETTE.andes, shade: PALETTE.andesDeep, cap: PALETTE.stone },
};

const height = siteHeight(SITE);

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 10, radius: 76 },
  floors: [LANDING, FOOT],
  clear: [],
  minHeight: SEA + 0.8,
};

/** Houses of Halicarnassus on the slopes, white with red roofs. */
const HOUSES: Block[] = Array.from({ length: 18 }, (_, index) => {
  const angle = -0.4 + index * 0.22;
  const radius = 46 + (index % 3) * 7;
  const x = Math.sin(angle) * radius * (index % 2 ? 1 : -1);
  const z = 24 + Math.cos(angle) * radius * 0.35;
  return { x, z };
})
  // Up the slopes either side, clear of the way from the factory to the tomb.
  .filter(({ x, z }) => Math.abs(x) > 24 && distanceToRect(x, z, FOOT) > 6 && distanceToRect(x, z, LANDING) > 6)
  .flatMap(({ x, z }, index) => {
    const y = height(x, z) - 0.3;
    const w = 3 + (index % 3);
    return [
      blockSpanning([x - w / 2, x + w / 2], [y, y + 3], [z - 2, z + 2], { color: PALETTE.limewash }),
      blockSpanning([x - w / 2 - 0.2, x + w / 2 + 0.2], [y + 3, y + 3.4], [z - 2.2, z + 2.2], { color: PALETTE.terracotta, solid: false }),
    ];
  });

function Halicarnassus() {
  const growth = useMemo(
    () => ({
      pines: scatterIn(AREA, { seed: 41, count: 26, spacing: 5, scale: [0.9, 1.4] }),
      olives: scatterIn(AREA, { seed: 42, count: 24, spacing: 4, scale: [0.6, 0.9] }),
      bushes: scatterIn(AREA, { seed: 43, count: 40, spacing: 3, scale: [0.6, 1] }),
      grass: scatterIn(AREA, { seed: 44, count: 200, spacing: 0.9, scale: [0.8, 1.3] }),
    }),
    [],
  );
  const built = useMemo(tomb, []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={built} />
      <Blocks blocks={[...STAIRS, LANDING_TOP, ...HOUSES]} />
      <pointLight color={PALETTE.lamp} intensity={8} distance={9} position={[AT.x, BASE + 3, AT.z - 4]} />
      <Grove geometry={() => pineGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.pines} solid="pine" />
      <Grove geometry={() => broadleafGeometry('#9fb38a', '#6f8a64')} items={growth.olives} solid="broadleaf" />
      <Grove geometry={() => bushGeometry(PALETTE.leafLight, PALETTE.grassDeep)} items={growth.bushes} />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Discovery lore={MAUSOLEUM} position={[4.5, BASE, AT.z - PODIUM.halfZ - 5]} yaw={Math.PI} stone={SHADE} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.17,
  pitch: 860,
  chords: [[50, 57, 60, 65], [48, 55, 60, 64], [46, 53, 58, 65], [48, 52, 57, 62]],
  calls: [
    { voice: 'insects', every: [6, 16], level: 0.05, echo: 0.2, where: 'outdoors' },
    { voice: 'longCall', every: [24, 50], level: 0.03, echo: 0.8, where: 'outdoors' },
  ],
  outdoors: 'grass',
  surf: 0.04,
});

export default sitePlace(Halicarnassus, height, SOUNDS, SEA);
