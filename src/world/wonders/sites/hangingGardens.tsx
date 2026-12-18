import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { CylinderGeometry, type Group } from 'three';
import { paint } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { hashPoint } from '@/art/random';
import { distanceToRect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import type { Instance } from '@/world/shared/Instances';
import { broadleafGeometry, bushGeometry, flowerGeometry, palmGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { stairs } from '../build';
import { Discovery } from '../Discovery';
import { HANGING_GARDENS } from '../lore/ancient';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * Imagined: terraces on vaults, planted with trees and watered from the river
 * by a chain of buckets, as Greek and Roman writers describe them. Nothing
 * here is known to have looked like this.
 */

const BASE = YARD_HEIGHT;
const GARDEN = { x: 0, z: 36 };
/** Each terrace: its half-width, half-depth and the height of its top. */
const TERRACES = [
  { halfX: 26, halfZ: 18, top: 4 },
  { halfX: 20, halfZ: 13.5, top: 8 },
  { halfX: 14, halfZ: 9, top: 12 },
  { halfX: 8, halfZ: 5, top: 16 },
] as const;
const RIVER_X = 58;
const STAIR_WIDTH = 3.4;
const RISE = 0.4;
const FOOT = { minX: -30, maxX: 30, minZ: GARDEN.z - 22, maxZ: GARDEN.z + 22 };

const landscape = (x: number, z: number) => {
  // Down to the Euphrates in the east.
  const bank = smoothstep(RIVER_X - 14, RIVER_X, x) * -3.2;
  const swell = Math.sin(x * 0.05) * Math.cos(z * 0.06) * 0.5 * smoothstep(4, 16, distanceToRect(x, z, FOOT));
  return BASE + bank + swell;
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#4d97c2', middle: '#b4d9da', horizon: '#f6deb2' },
    haze: { color: '#efd9b0', near: 40, far: 200 },
    sun: { color: '#fff1d2', intensity: 3 },
    ambient: { sky: '#e6e3cf', ground: '#c9a878', intensity: 2.1 },
  },
  shelter: (x, y, z) => (Math.abs(x - GARDEN.x) < 24 && Math.abs(z - GARDEN.z) < 16 && y < BASE + 3.6 ? 0.8 : 0),
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 9);
    if (y < BASE - 2.4) return PALETTE.seabed;
    if (x > RIVER_X - 16) return patch > 0 ? PALETTE.grass : PALETTE.grassDeep;
    if (upness < 0.8) return PALETTE.mudbrickShade;
    if (distanceToRect(x, z, LANDING) < 1) return PALETTE.path;
    return patch > 0.5 ? PALETTE.grass : patch < -0.4 ? PALETTE.sand : PALETTE.path;
  },
  radius: 80,
  size: 200,
  peaks: { shape: 'mesa', count: 12, distance: [120, 170], height: [4, 9], light: PALETTE.sand, shade: PALETTE.mudbrickShade, cap: PALETTE.path },
  water: { level: BASE - 2.2, color: PALETTE.water },
  motes: { color: PALETTE.petalGold, count: 26 },
};

const height = siteHeight(SITE);

/** Each terrace's retaining wall, with dark arches of the vaults below it. */
function terraces(): Block[] {
  const blocks: Block[] = [];
  let floor = BASE;
  TERRACES.forEach(({ halfX, halfZ, top }, index) => {
    const color = index % 2 ? PALETTE.mudbrick : PALETTE.mudbrickShade;
    // Leave a slot for the stairs up the north face.
    const front = GARDEN.z - halfZ;
    blocks.push(
      blockSpanning([GARDEN.x - halfX, GARDEN.x - STAIR_WIDTH / 2], [floor, BASE + top], [front, front + 1.2], { color, wear: 0.06 }),
      blockSpanning([GARDEN.x + STAIR_WIDTH / 2, GARDEN.x + halfX], [floor, BASE + top], [front, front + 1.2], { color, wear: 0.06 }),
      blockSpanning([GARDEN.x - halfX, GARDEN.x + halfX], [floor, BASE + top], [front + 1.2, GARDEN.z + halfZ], { color, wear: 0.06 }),
      // A parapet round the edge, and soil on top.
      blockSpanning([GARDEN.x - halfX, GARDEN.x + halfX], [BASE + top - 0.02, BASE + top + 0.05], [front + 1.2, GARDEN.z + halfZ - 0.2], { color: PALETTE.grassDeep, solid: false }),
      ...[-1, 1].map((side) =>
        blockSpanning([GARDEN.x + side * (halfX - 0.3) - 0.3, GARDEN.x + side * (halfX - 0.3) + 0.3], [BASE + top, BASE + top + 0.7], [front + 1.2, GARDEN.z + halfZ], { color: PALETTE.mudbrick }),
      ),
    );
    // Vault arches along the front, too low to walk into.
    for (let x = -halfX + 3; x <= halfX - 3; x += 4.5) {
      if (Math.abs(x) < STAIR_WIDTH) continue;
      blocks.push({ at: [GARDEN.x + x, floor, front - 0.02], size: [2.2, Math.min(2.6, top - (index ? TERRACES[index - 1].top : 0) - 0.8), 0.1], color: PALETTE.ink, solid: false });
    }
    floor = BASE + top;
  });
  return blocks;
}

/** Steps from the ground to each terrace in turn, up the middle of the north face. */
const STAIRS: Block[] = TERRACES.flatMap(({ halfZ, top }, index) => {
  const from = index ? TERRACES[index - 1].top : 0;
  const steps = Math.round((top - from) / RISE);
  return stairs({ x: GARDEN.x, z: GARDEN.z - halfZ - steps * 0.42 + 1.2, toward: '+z', y: BASE + from, steps, rise: RISE, tread: 0.42, width: STAIR_WIDTH, color: PALETTE.mudbrick });
});

/** Trees planted along each terrace, palms on the lower ones and broadleaf higher up. */
function plantings(): { palms: Instance[]; trees: Instance[]; bushes: Instance[]; flowers: Instance[] } {
  const palms: Instance[] = [];
  const trees: Instance[] = [];
  const bushes: Instance[] = [];
  const flowers: Instance[] = [];
  TERRACES.forEach(({ halfX, halfZ, top }, index) => {
    const inner = TERRACES[index + 1];
    const y = BASE + top;
    for (let x = -halfX + 2; x <= halfX - 2; x += 3.2) {
      if (Math.abs(x) < STAIR_WIDTH) continue;
      const z = GARDEN.z - halfZ + 2.4;
      const seed = hashPoint(x, y, z, 3);
      if (inner && Math.abs(x) < inner.halfX + 1 && z > GARDEN.z - inner.halfZ - 1) continue;
      const item = { position: [GARDEN.x + x, y, z] as const, yaw: seed * 6, scale: 0.75 + Math.abs(seed) * 0.35, tint: 1 + seed * 0.1 };
      (index < 2 ? palms : trees).push(item);
      bushes.push({ ...item, position: [GARDEN.x + x + 1.4, y, z - 0.6], scale: 0.6 });
      flowers.push({ ...item, position: [GARDEN.x + x - 1.1, y, z - 0.8], scale: 1 });
    }
  });
  return { palms, trees, bushes, flowers };
}

/** The chain of buckets lifting water from a cistern, fed from the river, to the top terrace. */
const LIFT_AT = { x: GARDEN.x + 27, z: GARDEN.z - 4 };
const LIFT: Block[] = [
  ...[-1.1, 1.1].flatMap((dz) => [
    blockSpanning([LIFT_AT.x - 0.2, LIFT_AT.x + 0.2], [BASE, BASE + 17.5], [LIFT_AT.z + dz - 0.2, LIFT_AT.z + dz + 0.2], { color: PALETTE.woodDark }),
  ]),
  blockSpanning([LIFT_AT.x - 0.3, LIFT_AT.x + 0.3], [BASE + 17.5, BASE + 17.9], [LIFT_AT.z - 1.5, LIFT_AT.z + 1.5], { color: PALETTE.wood, solid: false }),
  // A channel carrying the water across the top terrace.
  blockSpanning([GARDEN.x + 8, LIFT_AT.x], [BASE + 16.6, BASE + 16.9], [LIFT_AT.z - 0.3, LIFT_AT.z + 0.3], { color: PALETTE.ink, solid: false }),
  blockSpanning([GARDEN.x + 8, LIFT_AT.x], [BASE + 16.9, BASE + 16.95], [LIFT_AT.z - 0.2, LIFT_AT.z + 0.2], { color: PALETTE.water, solid: false }),
  // The cistern at its foot
  ...[-1, 1].flatMap((side) => [
    blockSpanning([LIFT_AT.x - 2, LIFT_AT.x + 2], [BASE, BASE + 0.8], [LIFT_AT.z + side * 2 - 0.25, LIFT_AT.z + side * 2 + 0.25], { color: PALETTE.mudbrickShade }),
    blockSpanning([LIFT_AT.x + side * 2 - 0.25, LIFT_AT.x + side * 2 + 0.25], [BASE, BASE + 0.8], [LIFT_AT.z - 2, LIFT_AT.z + 2], { color: PALETTE.mudbrickShade }),
  ]),
  blockSpanning([LIFT_AT.x - 1.8, LIFT_AT.x + 1.8], [BASE, BASE + 0.55], [LIFT_AT.z - 1.8, LIFT_AT.z + 1.8], { color: PALETTE.water, solid: false }),
];

const CLIMB = 17;
const BUCKETS = Array.from({ length: 12 }, (_, index) => (index / 12) * CLIMB);

/** Buckets go up full on one side of the frame and come down empty on the other. */
function Buckets() {
  const belt = useRef<Group>(null);
  const bucket = useDisposable(() => paint(new CylinderGeometry(0.3, 0.22, 0.45, 6), PALETTE.bronze));
  useFrame(({ clock }) => {
    belt.current?.children.forEach((child, index) => {
      const along = (BUCKETS[index % BUCKETS.length] + clock.elapsedTime * 0.5) % CLIMB;
      child.position.y = index < BUCKETS.length ? 0.6 + along : CLIMB + 0.6 - along;
    });
  });
  return (
    <group ref={belt} position={[LIFT_AT.x, BASE, LIFT_AT.z]}>
      {[-0.55, 0.55].flatMap((side) =>
        BUCKETS.map((y) => <mesh key={`${side}${y}`} geometry={bucket} material={facetMaterial} position={[0, y, side]} />),
      )}
    </group>
  );
}

/** A stretch of the city wall, faced with blue glazed brick and rows of beasts, as on the Ishtar Gate. */
const WALL_AT = { x: -48, z: 22 };
const CITY_WALL: Block[] = [
  blockSpanning([WALL_AT.x - 2, WALL_AT.x + 2], [BASE - 0.5, BASE + 12], [WALL_AT.z - 16, WALL_AT.z + 16], { color: PALETTE.glazedBlue, wear: 0.04 }),
  ...[-12, -4, 4, 12].map((dz) => blockSpanning([WALL_AT.x - 3, WALL_AT.x + 3], [BASE - 0.5, BASE + 14], [WALL_AT.z + dz - 2.2, WALL_AT.z + dz + 2.2], { color: PALETTE.glazedBlue, wear: 0.04 })),
  ...[3, 7.5].flatMap((y) =>
    [-14, -10, -6, -2, 2, 6, 10, 14].map((dz) => blockSpanning([WALL_AT.x + 2.02, WALL_AT.x + 2.1], [BASE + y, BASE + y + 1.4], [WALL_AT.z + dz - 0.9, WALL_AT.z + dz + 0.9], { color: PALETTE.gold, solid: false })),
  ),
  // Crenellations
  ...Array.from({ length: 9 }, (_, index) => blockSpanning([WALL_AT.x - 2, WALL_AT.x + 2], [BASE + 12, BASE + 13], [WALL_AT.z - 16 + index * 4, WALL_AT.z - 14.5 + index * 4], { color: PALETTE.glazedBlue, solid: false })),
];

const AREA: ScatterArea = {
  height,
  within: { x: 20, z: 10, radius: 72 },
  floors: [LANDING, FOOT, { minX: WALL_AT.x - 5, maxX: WALL_AT.x + 5, minZ: WALL_AT.z - 18, maxZ: WALL_AT.z + 18 }],
  clear: [],
  minHeight: BASE - 1.8,
};

function Babylon() {
  const groves = useMemo(
    () => ({
      planted: plantings(),
      bank: scatterIn({ ...AREA, within: { x: RIVER_X - 6, z: 10, radius: 30 } }, { seed: 61, count: 22, spacing: 3, scale: [0.9, 1.3] }),
      reeds: scatterIn(AREA, { seed: 62, count: 60, spacing: 1.4, scale: [0.6, 1.2] }),
    }),
    [],
  );
  const built = useMemo(terraces, []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={built} />
      <Blocks blocks={[...STAIRS, ...LIFT, ...CITY_WALL]} />
      <Buckets />
      <Grove geometry={() => palmGeometry(PALETTE.leaf, PALETTE.jungleLeaf)} items={groves.planted.palms} solid="palm" />
      <Grove geometry={() => broadleafGeometry(PALETTE.leafLight, PALETTE.leaf)} items={groves.planted.trees} solid="broadleaf" />
      <Grove geometry={() => bushGeometry(PALETTE.leafLight, PALETTE.grassDeep)} items={groves.planted.bushes} />
      <Grove geometry={() => flowerGeometry(PALETTE.petalGold)} items={groves.planted.flowers} castShadow={false} />
      <Grove geometry={() => palmGeometry(PALETTE.leaf, PALETTE.jungleLeaf)} items={groves.bank} solid="palm" />
      <Grove geometry={() => bushGeometry(PALETTE.grassLight, PALETTE.grass)} items={groves.reeds} castShadow={false} />
      <Discovery lore={HANGING_GARDENS} position={[5, BASE, GARDEN.z - TERRACES[0].halfZ - 7]} yaw={Math.PI} stone={PALETTE.mudbrick} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.16,
  chords: [[52, 55, 59, 64], [50, 53, 57, 62], [48, 52, 55, 60], [50, 55, 59, 62]],
  calls: [
    { voice: 'songbird', every: [5, 14], level: 0.07, echo: 0.3, where: 'outdoors' },
    { voice: 'dove', every: [12, 28], level: 0.05, echo: 0.3, where: 'outdoors' },
  ],
  outdoors: 'grass',
  raised: 'grass',
  surf: 0.05,
});

export default sitePlace(Babylon, height, SOUNDS, SITE.water?.level);
