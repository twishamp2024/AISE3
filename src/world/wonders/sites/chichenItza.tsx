import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { broadleafGeometry, bushGeometry, grassGeometry, palmGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { around, holed, stairs } from '../build';
import { Discovery } from '../Discovery';
import { CHICHEN_ITZA } from '../lore/modern';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * El Castillo, the Temple of Kukulcán: nine terraces, a stairway on each side
 * and a temple on top, with the passage to the older temple inside opened up.
 * Fewer, deeper steps than the real 91, so the climb is walkable.
 */

const BASE = YARD_HEIGHT;
const AT = { x: 0, z: 42 };
const LAYERS = 9;
const LAYER = 2.2;
const HALF = 21;
const INSET = 1.6;
const TOP = BASE + LAYERS * LAYER;
const STAIR = { width: 7, rise: 0.4 };
const CENOTE = { x: 46, z: 14, radius: 9 };
/** The pyramid and its stairways, kept clear of trees. */
const FOOT = { minX: AT.x - HALF - 15, maxX: AT.x + HALF + 15, minZ: AT.z - HALF - 15, maxZ: AT.z + HALF + 15 };

const STONE = PALETTE.mayaStone;
const SHADE = PALETTE.mayaShade;

/** Inside, from the middle of the pyramid: a passage beside the north stairs to the inner temple. */
const PASSAGE = { x: [-6.2, -4.2] as const, z: [-HALF, -6] as const };
const INNER = { x: [-7, 1] as const, z: [-6, 2] as const };

function castillo(): Block[] {
  const blocks: Block[] = [];
  for (let layer = 0; layer < LAYERS; layer++) {
    const reach = HALF - layer * INSET;
    const y0 = BASE + layer * LAYER;
    const holes = layer < 1 ? [PASSAGE, INNER] : layer < 2 ? [INNER] : [];
    blocks.push(
      ...holed([AT.x - reach, AT.x + reach], [y0, y0 + LAYER], [AT.z - reach, AT.z + reach], holes.map(({ x, z }) => ({ x: [AT.x + x[0], AT.x + x[1]] as const, z: [AT.z + z[0], AT.z + z[1]] as const })), {
        color: ({ center }) => (center.y - y0 > LAYER * 0.7 ? SHADE : STONE), wear: 0.06,
      }),
    );
  }
  // The temple on top, its door facing north
  const half = HALF - LAYERS * INSET;
  const temple = { half: half - 1, height: 4.4 };
  blocks.push(
    blockSpanning([AT.x - temple.half, AT.x - 1.2], [TOP, TOP + temple.height], [AT.z - temple.half, AT.z - temple.half + 0.8], { color: STONE }),
    blockSpanning([AT.x + 1.2, AT.x + temple.half], [TOP, TOP + temple.height], [AT.z - temple.half, AT.z - temple.half + 0.8], { color: STONE }),
    blockSpanning([AT.x - 1.2, AT.x + 1.2], [TOP + 2.6, TOP + temple.height], [AT.z - temple.half, AT.z - temple.half + 0.8], { color: STONE, solid: false }),
    blockSpanning([AT.x - temple.half, AT.x + temple.half], [TOP, TOP + temple.height], [AT.z + temple.half - 0.8, AT.z + temple.half], { color: STONE }),
    blockSpanning([AT.x - temple.half, AT.x - temple.half + 0.8], [TOP, TOP + temple.height], [AT.z - temple.half, AT.z + temple.half], { color: STONE }),
    blockSpanning([AT.x + temple.half - 0.8, AT.x + temple.half], [TOP, TOP + temple.height], [AT.z - temple.half, AT.z + temple.half], { color: STONE }),
    blockSpanning([AT.x - temple.half - 0.3, AT.x + temple.half + 0.3], [TOP + temple.height, TOP + temple.height + 0.9], [AT.z - temple.half - 0.3, AT.z + temple.half + 0.3], { color: SHADE, solid: false }),
    // Serpent columns in the doorway
    ...[-0.9, 0.9].map((x): Block => ({ at: [AT.x + x, TOP, AT.z - temple.half + 0.3], size: [0.5, 2.6, 0.5], sides: 6, color: SHADE, solid: false })),
  );
  return blocks;
}

/** A stairway up each side, with serpent heads at the foot of the northern one. */
function stairways(): Block[] {
  const steps = Math.round((TOP - BASE) / STAIR.rise);
  const tread = 0.42;
  const length = steps * tread;
  const blocks: Block[] = [];
  const sides = [
    { toward: '+z' as const, x: AT.x, z: AT.z - (HALF - LAYERS * INSET) - length },
    { toward: '-z' as const, x: AT.x, z: AT.z + (HALF - LAYERS * INSET) + length },
    { toward: '+x' as const, x: AT.x - (HALF - LAYERS * INSET) - length, z: AT.z },
    { toward: '-x' as const, x: AT.x + (HALF - LAYERS * INSET) + length, z: AT.z },
  ];
  for (const side of sides) {
    blocks.push(...stairs({ ...side, y: BASE, steps, rise: STAIR.rise, tread, width: STAIR.width, color: ({ center }) => (Math.round(center.y * 2.5) % 2 ? STONE : SHADE) }));
  }
  // Balustrades down the north stairs, ending in serpent heads
  const north = sides[0].z;
  const climb = TOP - BASE;
  for (const edge of [-1, 1]) {
    const x = AT.x + edge * (STAIR.width / 2 + 0.4);
    blocks.push(
      { at: [x, BASE + climb / 2, north + length / 2], size: [0.8, 0.7, Math.hypot(length, climb)], tilt: [-Math.atan2(climb, length), 0], color: SHADE, solid: false },
      { at: [x, BASE, north - 1.2], size: [1.6, 1.4, 2.4], color: SHADE },
      { at: [x, BASE + 0.4, north - 2.4], size: [1.3, 0.9, 0.6], color: PALETTE.ink, solid: false },
      { at: [x, BASE + 1.4, north - 1.6], size: [1.5, 0.7, 1.8], taper: 0.8, color: STONE, solid: false },
    );
  }
  return blocks;
}

/** Inside the older temple: a Chac Mool and the red jaguar throne, by a lamp. */
const INSIDE: Block[] = [
  // Chac Mool: a reclining figure holding a dish
  { at: [AT.x - 3, BASE, AT.z - 3.6], size: [1, 0.5, 2.2], color: SHADE, solid: false },
  { at: [AT.x - 3, BASE + 0.5, AT.z - 4.4], size: [0.8, 0.9, 0.6], tilt: [-0.4, 0], color: SHADE, solid: false },
  { at: [AT.x - 3, BASE + 0.5, AT.z - 2.9], size: [0.9, 0.6, 0.6], color: SHADE, solid: false },
  { at: [AT.x - 3, BASE + 0.6, AT.z - 3.6], size: [0.7, 0.12, 0.7], sides: 8, color: PALETTE.ink, solid: false },
  // The jaguar throne, painted red with jade spots
  { at: [AT.x - 3, BASE, AT.z + 0.4], size: [2.4, 0.9, 1.2], color: PALETTE.redSandstone },
  { at: [AT.x - 4.1, BASE + 0.9, AT.z + 0.4], size: [0.8, 0.8, 0.9], color: PALETTE.redSandstone, solid: false },
  ...[-2.4, -3, -3.6].map((x): Block => ({ at: [AT.x + x, BASE + 0.9, AT.z + 0.4], size: [0.22, 0.05, 0.22], sides: 6, color: PALETTE.turquoise, solid: false })),
];

/** The Sacred Cenote, a sinkhole of green water, ringed by a low wall. */
const CENOTE_BLOCKS: Block[] = [
  { at: [CENOTE.x, BASE - 9, CENOTE.z], size: [CENOTE.radius * 2 - 1, 0.2, CENOTE.radius * 2 - 1], sides: 16, color: '#3f8f74', solid: false },
  ...around(18, CENOTE.radius + 0.6, (angle, dx, dz): Block => ({
    at: [CENOTE.x + dx, BASE - 0.4, CENOTE.z + dz], size: [3.4, 1.4, 0.6], yaw: -angle + Math.PI / 2, color: SHADE,
  })),
];

/** The Great Ball Court to the west: two long walls, a stone ring high on each. */
const BALL_COURT: Block[] = [-1, 1].flatMap((side): Block[] => [
  blockSpanning([-58 + side * 6 - 1.5, -58 + side * 6 + 1.5], [BASE, BASE + 6], [10, 50], { color: STONE, wear: 0.05 }),
  blockSpanning([-58 + side * 4.3 - 0.3, -58 + side * 4.3 + 0.3], [BASE, BASE + 1.2], [10, 50], { color: SHADE }),
  { at: [-58 + side * 4.4, BASE + 4.6, 30], size: [1.4, 0.3, 1.4], sides: 10, tilt: [0, Math.PI / 2], color: SHADE, solid: false },
]);

const landscape = (x: number, z: number) => {
  // Flat limestone plain under the forest, with the cenote cut into it.
  const roll = Math.sin(x * 0.05) * Math.cos(z * 0.04) * 0.6;
  const pit = -smoothstep(CENOTE.radius + 0.5, CENOTE.radius - 1, Math.hypot(x - CENOTE.x, z - CENOTE.z)) * 10;
  return BASE + roll * smoothstep(3, 10, distanceToRect(x, z, FOOT)) + pit;
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#3c8ccb', middle: '#a8d6e4', horizon: '#f4e6c2' },
    haze: { color: '#dce6d2', near: 30, far: 180 },
    sun: { color: '#fff1d4', intensity: 3 },
    ambient: { sky: '#e1ead9', ground: '#9aa66e', intensity: 2.3 },
  },
  shelter: (x, y, z) => (x < AT.x + 1 && x > AT.x - 7 && z > AT.z - HALF && z < AT.z + 2 && y < BASE + LAYER * 2 ? 0.92 : 0),
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 59);
    if (upness < 0.7) return PALETTE.mayaShade;
    if (distanceToRect(x, z, LANDING) < 1 || distanceToRect(x, z, FOOT) < 1) return PALETTE.path;
    return patch > 0.35 ? PALETTE.grassLight : patch < -0.5 ? PALETTE.path : PALETTE.grass;
  },
  radius: 84,
  size: 210,
  ridge: 6,
};

const height = siteHeight(SITE);

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 10, radius: 80 },
  floors: [LANDING, FOOT, { minX: -68, maxX: -48, minZ: 6, maxZ: 54 }],
  clear: [{ x: CENOTE.x, z: CENOTE.z, radius: CENOTE.radius + 3 }],
};

function Castillo() {
  const growth = useMemo(
    () => ({
      trees: scatterIn({ ...AREA, within: { x: 0, z: 10, radius: 82 } }, { seed: 121, count: 120, spacing: 4, scale: [0.9, 1.5] }),
      palms: scatterIn(AREA, { seed: 122, count: 24, spacing: 5, scale: [0.9, 1.3] }),
      bushes: scatterIn(AREA, { seed: 123, count: 60, spacing: 2.5, scale: [0.6, 1.1] }),
      grass: scatterIn(AREA, { seed: 124, count: 220, spacing: 0.9, scale: [0.8, 1.3] }),
    }),
    [],
  );
  const pyramid = useMemo(castillo, []);
  const surroundings = useMemo(() => [...stairways(), ...INSIDE, ...CENOTE_BLOCKS, ...BALL_COURT], []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={pyramid} />
      <Blocks blocks={surroundings} />
      <pointLight color={PALETTE.lamp} intensity={9} distance={11} position={[AT.x - 3, BASE + 1.8, AT.z - 1.5]} />
      <Grove geometry={() => broadleafGeometry(PALETTE.jungleLeafLight, PALETTE.jungleLeaf)} items={growth.trees} solid="broadleaf" />
      <Grove geometry={() => palmGeometry(PALETTE.leaf, PALETTE.jungleLeaf)} items={growth.palms} solid="palm" />
      <Grove geometry={() => bushGeometry(PALETTE.jungleLight, PALETTE.jungle)} items={growth.bushes} />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Discovery lore={CHICHEN_ITZA} position={[-9, BASE, AT.z - HALF - 12]} yaw={Math.PI} stone={STONE} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.12,
  pitch: 820,
  chords: [[48, 55, 60, 63], [46, 53, 58, 62], [44, 51, 56, 60], [43, 50, 55, 58]],
  calls: [
    { voice: 'insects', every: [4, 11], level: 0.07, echo: 0.2, where: 'outdoors' },
    { voice: 'songbird', every: [7, 16], level: 0.05, echo: 0.4, where: 'outdoors' },
  ],
  outdoors: 'grass',
});

export default sitePlace(Castillo, height, SOUNDS);
