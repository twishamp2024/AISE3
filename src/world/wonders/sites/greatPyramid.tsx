import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { palmGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { holed, stairs } from '../build';
import { Discovery } from '../Discovery';
import { GREAT_PYRAMID } from '../lore/ancient';
import { LANDING, siteHeight, sitePlace, SiteWorld, type SiteSpec } from '../site';

/** Khufu's pyramid, south of where the factory lands, with its entrance on the north face. */
const PYRAMID = { x: 0, z: 38, half: 25, layers: 16, layer: 2, inset: 1.5 };
const BASE = YARD_HEIGHT;
const FOOT = {
  minX: PYRAMID.x - PYRAMID.half - 2, maxX: PYRAMID.x + PYRAMID.half + 2,
  minZ: PYRAMID.z - PYRAMID.half - 2, maxZ: PYRAMID.z + PYRAMID.half + 2,
};

/** Inside, measured from the middle of the pyramid. */
const PASSAGE = { x: [-1, 1], z: [-PYRAMID.half, -6] } as const;
const GALLERY = { x: [-1.6, 1.6], z: [-6, 8] } as const;
const CHAMBER = { x: [-3, 3], z: [8, 14], floor: 4 } as const;

const landscape = (x: number, z: number) => {
  const dunes = Math.sin(x * 0.07 + z * 0.03) * 1.4 + Math.cos(z * 0.09 - x * 0.02) * 0.9;
  // Down towards the Nile in the east.
  const valley = -smoothstep(55, 85, x) * 5;
  const plateau = BASE + dunes * smoothstep(4, 22, distanceToRect(x, z, FOOT)) + valley;
  return plateau;
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#5aa3c4', middle: '#bfe0e0', horizon: '#fbe4b8' },
    haze: { color: '#f6deb0', near: 40, far: 210 },
    sun: { color: '#fff0d0', intensity: 3.1 },
    ambient: { sky: '#e9e2cf', ground: '#d6b98a', intensity: 2.2 },
  },
  shelter: (x, y, z) => {
    const inside = Math.abs(x - PYRAMID.x) < PYRAMID.half - 3 && Math.abs(z - PYRAMID.z) < PYRAMID.half - 3;
    return inside && y < BASE + 10 ? 0.9 : 0;
  },
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 7);
    if (x > 70 && y < BASE - 2) return patch > 0.4 ? PALETTE.grass : PALETTE.leaf;
    if (upness < 0.8) return PALETTE.limestoneShade;
    if (distanceToRect(x, z, LANDING) < 1) return PALETTE.path;
    return patch > 0.55 ? PALETTE.path : patch < -0.6 ? PALETTE.limestoneShade : PALETTE.sand;
  },
  radius: 86,
  size: 210,
  peaks: { shape: 'mesa', count: 18, distance: [110, 170], height: [8, 18], light: PALETTE.sand, shade: PALETTE.limestoneShade, cap: PALETTE.path },
  clouds: { light: '#fff8ea', shade: '#f0e2c8' },
  motes: { color: PALETTE.sand, count: 30 },
};

const height = siteHeight(SITE);

/** Each course of the core, with the passages left open. */
function pyramid(): Block[] {
  const { x: cx, z: cz, half, layers, layer, inset } = PYRAMID;
  const blocks: Block[] = [];
  for (let index = 0; index < layers; index++) {
    const reach = half - index * inset;
    const y0 = BASE + index * layer;
    const holes = [
      ...(index < 2 ? [PASSAGE] : []),
      ...(index < 5 ? [index === 4 ? { x: [-1.1, 1.1], z: GALLERY.z } : GALLERY] : []),
      ...(index === 2 || index === 3 ? [CHAMBER] : []),
    ].map(({ x, z }) => ({ x: [cx + x[0], cx + x[1]] as const, z: [cz + z[0], cz + z[1]] as const }));
    const color = index % 2 ? PALETTE.limestone : PALETTE.limestoneShade;
    blocks.push(...holed([cx - reach, cx + reach], [y0, y0 + layer], [cz - reach, cz + reach], holes, { color, wear: 0.15 }));
  }
  return blocks;
}

const INSIDE: Block[] = [
  // Steps up the Grand Gallery to the level of the King's Chamber
  ...stairs({ x: PYRAMID.x, z: PYRAMID.z + GALLERY.z[0], toward: '+z', y: BASE, steps: 10, rise: CHAMBER.floor / 10, tread: 1.4, width: 3.2, color: PALETTE.limestoneShade }),
  // Corbelled ledges along the gallery walls
  ...[1, 2, 3].flatMap((step) =>
    [-1, 1].map((side) =>
      blockSpanning(
        [PYRAMID.x + side * (1.6 - step * 0.15) - 0.15, PYRAMID.x + side * (1.6 - step * 0.15) + 0.15],
        [BASE + 4 + step * 1.6, BASE + 4.2 + step * 1.6],
        [PYRAMID.z + GALLERY.z[0], PYRAMID.z + GALLERY.z[1]],
        { color: PALETTE.limestone, solid: false },
      ),
    ),
  ),
  // Red granite lining the King's Chamber, and the empty sarcophagus
  blockSpanning([PYRAMID.x - 3, PYRAMID.x + 3], [BASE + CHAMBER.floor - 0.05, BASE + CHAMBER.floor + 0.02], [PYRAMID.z + 8, PYRAMID.z + 14], { color: PALETTE.granite }),
  ...[-2.95, 2.95].map((x) => blockSpanning([PYRAMID.x + x - 0.05, PYRAMID.x + x + 0.05], [BASE + 4, BASE + 8], [PYRAMID.z + 8, PYRAMID.z + 14], { color: PALETTE.granite, solid: false })),
  blockSpanning([PYRAMID.x - 3, PYRAMID.x + 3], [BASE + 4, BASE + 8], [PYRAMID.z + 13.9, PYRAMID.z + 14], { color: PALETTE.granite, solid: false }),
  { at: [PYRAMID.x + 1.4, BASE + CHAMBER.floor, PYRAMID.z + 12.2], size: [1, 1.05, 2.3], color: PALETTE.granite, wear: 0.03 },
  { at: [PYRAMID.x + 1.4, BASE + CHAMBER.floor + 0.25, PYRAMID.z + 12.2], size: [0.7, 0.82, 1.9], color: PALETTE.ink, solid: false },
  // A frame of timbers at the entrance, as excavators leave
  ...[-1, 1].map((side) => blockSpanning([side * 1.05 - 0.12, side * 1.05 + 0.12], [BASE, BASE + 3.6], [PYRAMID.z - PYRAMID.half - 0.2, PYRAMID.z - PYRAMID.half + 0.1], { color: PALETTE.woodDark })),
  blockSpanning([-1.3, 1.3], [BASE + 3.6, BASE + 3.85], [PYRAMID.z - PYRAMID.half - 0.25, PYRAMID.z - PYRAMID.half + 0.15], { color: PALETTE.wood, solid: false }),
];

/** What is left of the smooth white casing, at the foot of each side. */
const CASING: Block[] = [
  blockSpanning([PYRAMID.x + 6, PYRAMID.x + 18], [BASE, BASE + 1.2], [PYRAMID.z - PYRAMID.half - 1, PYRAMID.z - PYRAMID.half], { color: PALETTE.casing, wear: 0.05 }),
  blockSpanning([PYRAMID.x - 20, PYRAMID.x - 8], [BASE, BASE + 1], [PYRAMID.z - PYRAMID.half - 1, PYRAMID.z - PYRAMID.half], { color: PALETTE.casing, wear: 0.05 }),
];

/** Khafre's and Menkaure's pyramids, beyond reach to the south-west. Khafre's keeps its cap of casing. */
const NEIGHBOURS: Block[] = [
  { at: [-52, BASE - 1, 100], size: [44, 30, 44], taper: 0, color: ({ center }) => (center.y > 22 ? PALETTE.casing : PALETTE.limestoneShade), wear: 0.2 },
  { at: [-86, BASE - 1, 112], size: [22, 15, 22], taper: 0, color: PALETTE.limestone, wear: 0.15 },
];

/** The Sphinx, east of the pyramids, looking east along the causeway. */
const SPHINX_AT = { x: 46, z: 30 };
const SPHINX: Block[] = [
  // The hollow it was carved from
  { at: [SPHINX_AT.x, BASE - 0.4, SPHINX_AT.z], size: [22, 0.4, 11], color: PALETTE.limestoneShade },
  { at: [SPHINX_AT.x - 2, BASE, SPHINX_AT.z], size: [14, 4.6, 5], taper: 0.85, color: PALETTE.limestone, wear: 0.25 },
  ...[-1.5, 1.5].map((side): Block => ({ at: [SPHINX_AT.x + 7.5, BASE, SPHINX_AT.z + side], size: [6, 1.4, 1.4], color: PALETTE.limestone, wear: 0.15 })),
  { at: [SPHINX_AT.x + 4.4, BASE + 3, SPHINX_AT.z], size: [3, 4.2, 3.2], color: PALETTE.limestone, wear: 0.2 },
  // The striped headdress
  { at: [SPHINX_AT.x + 4.1, BASE + 5.6, SPHINX_AT.z], size: [3.4, 2.6, 4.2], taper: 0.7, color: ({ center }) => (Math.floor(center.y * 3) % 2 ? PALETTE.limestone : PALETTE.limestoneShade), solid: false },
  { at: [SPHINX_AT.x + 5.7, BASE + 5.8, SPHINX_AT.z], size: [0.6, 1.8, 1.8], color: PALETTE.limestoneShade, solid: false },
  { at: [SPHINX_AT.x - 9, BASE, SPHINX_AT.z], size: [3, 1, 1], color: PALETTE.limestoneShade, wear: 0.1 },
];

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 10, radius: 78 },
  floors: [LANDING, FOOT],
  clear: [{ x: SPHINX_AT.x, z: SPHINX_AT.z, radius: 14 }],
};

function Giza() {
  const growth = useMemo(
    () => ({
      stones: scatterIn(AREA, { seed: 81, count: 40, spacing: 3, scale: [0.4, 1.3], sink: 0.2 }),
      palms: scatterIn({ ...AREA, within: { x: 76, z: 10, radius: 12 } }, { seed: 82, count: 14, spacing: 3.5, scale: [0.9, 1.3] }),
    }),
    [],
  );
  const core = useMemo(pyramid, []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={core} />
      <Blocks blocks={[...INSIDE, ...CASING]} />
      <Blocks blocks={[...NEIGHBOURS, ...SPHINX]} />
      <pointLight color={PALETTE.lamp} intensity={9} distance={12} position={[PYRAMID.x, BASE + 3, PYRAMID.z - 12]} />
      <pointLight color={PALETTE.lamp} intensity={8} distance={10} position={[PYRAMID.x, BASE + 6.6, PYRAMID.z + 11]} />
      <Grove geometry={() => rockGeometry(PALETTE.limestone, PALETTE.limestoneShade, PALETTE.casing)} items={growth.stones} solid="rock" />
      <Grove geometry={() => palmGeometry(PALETTE.leaf, PALETTE.jungleLeaf)} items={growth.palms} solid="palm" />
      <Discovery lore={GREAT_PYRAMID} position={[4.2, BASE, PYRAMID.z - PYRAMID.half - 4]} yaw={Math.PI} stone={PALETTE.limestone} />
    </SiteWorld>
  );
}

const SOUNDSCAPE: SoundscapeSpec = {
  air: [
    { noise: 'pink', filter: 'bandpass', frequency: 700, q: 0.5, level: 0.22, gusts: { depth: 0.75, seconds: 18 } },
    { noise: 'brown', filter: 'lowpass', frequency: 260, level: 0.1, gusts: { depth: 0.4, seconds: 30 } },
  ],
  pad: { chords: [[50, 53, 57, 62], [48, 52, 55, 62], [46, 50, 53, 58], [48, 51, 55, 60]], hold: 15, level: 0.04, brightness: 620 },
  calls: [
    { voice: 'dove', every: [16, 40], level: 0.05, echo: 0.4, where: 'outdoors' },
    { voice: 'insects', every: [10, 26], level: 0.04, echo: 0.2, where: 'outdoors' },
    { voice: 'drip', every: [6, 16], level: 0.05, echo: 1, where: 'indoors' },
  ],
  footing: { outdoors: 'sand', indoors: 'stone', raised: { surface: 'stone', terrain: height } },
};

export default sitePlace(Giza, height, SOUNDSCAPE);
