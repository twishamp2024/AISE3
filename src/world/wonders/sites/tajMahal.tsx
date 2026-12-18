import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { distanceToRect, type Rect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import type { Instance } from '@/world/shared/Instances';
import { flowerGeometry, grassGeometry, pineGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { around, stairs } from '../build';
import { Discovery } from '../Discovery';
import { TAJ_MAHAL } from '../lore/modern';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * The tomb on its plinth with four minarets, at the far end of a garden cut
 * into four by water channels. At about a third of the size; the gateway and
 * the mosque are left out, and the inlay and calligraphy only suggested.
 */

const BASE = YARD_HEIGHT;
const GARDEN: Rect = { minX: -30, maxX: 30, minZ: -4, maxZ: 46 };
const POOL = { x: 0, z: 20, half: 4 };
const PLINTH = { x: 0, z: 62, half: 16, top: BASE + 2.4 };
const TOMB = { half: 9, height: 11, chamfer: 2.6 };
const RIVER_Z = 82;

const MARBLE = PALETTE.marble;
const SHADE = PALETTE.marbleShade;
const SANDSTONE = PALETTE.redSandstone;

function tomb(): Block[] {
  const { x, z, half, top } = PLINTH;
  const blocks: Block[] = [
    // The plinth, with steps up the middle of its north face
    blockSpanning([x - half, x + half], [BASE - 0.5, top], [z - half, z + half], { color: MARBLE }),
    ...stairs({ x, z: z - half - 6 * 0.55, toward: '+z', y: BASE, steps: 6, rise: (top - BASE) / 6, tread: 0.55, width: 4, color: SHADE }),
  ];
  // The tomb's walls: chamfered corners, a great arch on each face, the north one a door
  const h = TOMB.half;
  const wall = 1;
  const y = top;
  const roof = y + TOMB.height;
  for (const side of [-1, 1]) {
    for (const axis of ['x', 'z'] as const) {
      const isNorth = axis === 'z' && side < 0;
      const face = side * h;
      const thick: [number, number] = side < 0 ? [face, face + wall] : [face - wall, face];
      const along = (a: number, b: number): [[number, number], [number, number]] => (axis === 'z' ? [[x + a, x + b], [z + thick[0], z + thick[1]]] : [[x + thick[0], x + thick[1]], [z + a, z + b]]);
      const [leftX, leftZ] = along(-h + TOMB.chamfer, -2.2);
      const [rightX, rightZ] = along(2.2, h - TOMB.chamfer);
      const [archX, archZ] = along(-2.2, 2.2);
      blocks.push(
        blockSpanning(leftX, [y, roof], leftZ, { color: MARBLE }),
        blockSpanning(rightX, [y, roof], rightZ, { color: MARBLE }),
        blockSpanning(archX, [y + 6.4, roof], archZ, { color: MARBLE }),
        // The arch: a dark recess, or the open door on the north
        ...(isNorth ? [] : [blockSpanning(archX, [y, y + 6.4], archZ, { color: MARBLE })]),
      );
      // The recess and its frame of calligraphy, on the outer face
      const out = side * (h + 0.02);
      const [frameX, frameZ] = axis === 'z' ? [[x - 2.8, x + 2.8], [z + out - 0.03, z + out + 0.03]] : [[x + out - 0.03, x + out + 0.03], [z - 2.8, z + 2.8]];
      blocks.push(blockSpanning(frameX as [number, number], [y + 6.4, y + 7.6], frameZ as [number, number], { color: PALETTE.ink, solid: false }));
      if (!isNorth) {
        const [recessX, recessZ] = axis === 'z' ? [[x - 2, x + 2], [z + out - 0.03, z + out + 0.03]] : [[x + out - 0.03, x + out + 0.03], [z - 2, z + 2]];
        blocks.push(blockSpanning(recessX as [number, number], [y, y + 6], recessZ as [number, number], { color: SHADE, solid: false }));
      }
    }
  }
  // Chamfered corners. Twice the wall's thickness, grown inwards from the chamfer, so they
  // overlap the ends of both walls inside too and leave no gap for daylight.
  const corner = 2 * wall;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const inward = (corner / 2) * Math.SQRT1_2;
      const cx = x + sx * (h - TOMB.chamfer / 2 - inward);
      const cz = z + sz * (h - TOMB.chamfer / 2 - inward);
      blocks.push({ at: [cx, y, cz], size: [TOMB.chamfer * 1.45, TOMB.height, corner], yaw: sx * sz > 0 ? -Math.PI / 4 : Math.PI / 4, color: MARBLE });
    }
  }
  // Roof, the drum, the onion dome and its finial
  blocks.push(
    blockSpanning([x - h, x + h], [roof, roof + 0.8], [z - h, z + h], { color: SHADE }),
    { at: [x, roof + 0.8, z], size: [9, 3, 9], sides: 16, color: MARBLE, solid: false },
    { at: [x, roof + 3.8, z], size: [10.4, 3, 10.4], sides: 16, taper: 1.08, color: MARBLE, solid: false },
    { at: [x, roof + 6.8, z], size: [11.2, 2.4, 11.2], sides: 16, taper: 0.8, color: MARBLE, solid: false },
    { at: [x, roof + 9.2, z], size: [9, 2.4, 9], sides: 16, taper: 0.45, color: MARBLE, solid: false },
    { at: [x, roof + 11.6, z], size: [4, 1.6, 4], sides: 12, taper: 0.2, color: MARBLE, solid: false },
    { at: [x, roof + 13.2, z], size: [0.35, 2.6, 0.35], sides: 6, color: PALETTE.gold, solid: false },
    { at: [x, roof + 14.2, z], size: [0.7, 0.4, 0.7], sides: 8, color: PALETTE.gold, solid: false },
  );
  // Four chhatris round the dome
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = x + sx * 5.8;
      const cz = z + sz * 5.8;
      blocks.push(
        ...around(6, 1.1, (_, dx, dz): Block => ({ at: [cx + dx, roof + 0.8, cz + dz], size: [0.25, 2.4, 0.25], sides: 6, color: MARBLE, solid: false })),
        { at: [cx, roof + 3.2, cz], size: [3, 0.3, 3], sides: 8, color: SHADE, solid: false },
        { at: [cx, roof + 3.5, cz], size: [2.4, 1.6, 2.4], sides: 8, taper: 0.3, color: MARBLE, solid: false },
      );
    }
  }
  // The four minarets at the plinth's corners, leaning very slightly outwards
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * (half - 1.4);
      const mz = z + sz * (half - 1.4);
      const lean: [number, number] = [sz * 0.012, -sx * 0.012];
      blocks.push(
        { at: [mx, top, mz], size: [2, 18, 2], sides: 8, taper: 0.82, tilt: lean, color: MARBLE },
        ...[5.5, 11, 16.4].map((up): Block => ({ at: [mx + sx * up * 0.012, top + up, mz + sz * up * 0.012], size: [2.6, 0.4, 2.6], sides: 8, color: SHADE, solid: false })),
        ...around(6, 0.75, (_, dx, dz): Block => ({ at: [mx + sx * 0.22 + dx, top + 18, mz + sz * 0.22 + dz], size: [0.18, 1.6, 0.18], sides: 6, color: MARBLE, solid: false })),
        { at: [mx + sx * 0.22, top + 19.6, mz + sz * 0.22], size: [1.9, 1.2, 1.9], sides: 8, taper: 0.25, color: MARBLE, solid: false },
      );
    }
  }
  return blocks;
}

/** Inside: the octagonal hall, a marble screen of lattice round the two cenotaphs. */
function chamber(): Block[] {
  const { x, z, top } = PLINTH;
  const blocks: Block[] = [blockSpanning([x - 8, x + 8], [top + 7.4, top + 7.6], [z - 8, z + 8], { color: SHADE, solid: false })];
  // The jali screen: an octagon of thin panels with a gap to enter by
  blocks.push(
    ...around(8, 3.6, (angle, dx, dz, index): Block[] =>
      index === 6
        ? []
        : [
            { at: [x + dx, top, z + dz], size: [2.9, 1.9, 0.12], yaw: -angle + Math.PI / 2, color: ({ center }) => (Math.round(center.y * 6) % 2 ? MARBLE : SHADE) },
            { at: [x + dx, top + 1.9, z + dz], size: [2.9, 0.12, 0.2], yaw: -angle + Math.PI / 2, color: PALETTE.gold, solid: false },
          ],
    Math.PI / 8).flat(),
  );
  // Mumtaz Mahal's cenotaph at the centre; Shah Jahan's beside it, to the west, the one thing off the axis
  blocks.push(
    blockSpanning([x - 0.6, x + 0.6], [top, top + 0.9], [z - 1.3, z + 1.3], { color: MARBLE }),
    blockSpanning([x - 0.5, x + 0.5], [top + 0.9, top + 1.1], [z - 1.1, z + 1.1], { color: SHADE, solid: false }),
    blockSpanning([x - 2.4, x - 1.1], [top, top + 1], [z - 1.4, z + 1.4], { color: MARBLE }),
    blockSpanning([x - 2.3, x - 1.2], [top + 1, top + 1.2], [z - 1.2, z + 1.2], { color: SHADE, solid: false }),
    // Inlaid flowers on the cenotaphs
    ...[-0.6, 0, 0.6].map((dz) => blockSpanning([x - 0.2, x + 0.2], [top + 1.1, top + 1.12], [z + dz - 0.2, z + dz + 0.2], { color: PALETTE.coral, solid: false })),
  );
  return blocks;
}

/** The charbagh: raised walks, water channels crossing at a marble pool, and a wall round it. */
function garden(): Block[] {
  const blocks: Block[] = [
    // The long channel from the factory's end towards the tomb, and the cross channel
    blockSpanning([-1.2, 1.2], [BASE - 0.3, BASE - 0.1], [GARDEN.minZ + 2, PLINTH.z - PLINTH.half - 4], { color: PALETTE.sea, solid: false }),
    blockSpanning([GARDEN.minX + 4, GARDEN.maxX - 4], [BASE - 0.3, BASE - 0.1], [POOL.z - 1.2, POOL.z + 1.2], { color: PALETTE.sea, solid: false }),
    // Their kerbs
    ...[-1, 1].flatMap((side) => [
      blockSpanning([side * 1.2 - 0.25 * (side < 0 ? 1 : 0), side * 1.2 + 0.25 * (side > 0 ? 1 : 0)], [BASE - 0.3, BASE + 0.15], [GARDEN.minZ + 2, PLINTH.z - PLINTH.half - 4], { color: SANDSTONE }),
      blockSpanning([GARDEN.minX + 4, GARDEN.maxX - 4], [BASE - 0.3, BASE + 0.15], [POOL.z + side * 1.2 - (side < 0 ? 0.25 : 0), POOL.z + side * 1.2 + (side > 0 ? 0.25 : 0)], { color: SANDSTONE }),
    ]),
    // The raised marble tank in the middle, with its fountain
    blockSpanning([POOL.x - POOL.half, POOL.x + POOL.half], [BASE - 0.3, BASE + 0.6], [POOL.z - POOL.half, POOL.z + POOL.half], { color: MARBLE }),
    blockSpanning([POOL.x - POOL.half + 0.6, POOL.x + POOL.half - 0.6], [BASE + 0.6, BASE + 0.62], [POOL.z - POOL.half + 0.6, POOL.z + POOL.half - 0.6], { color: PALETTE.sea, solid: false }),
    { at: [POOL.x, BASE + 0.6, POOL.z], size: [0.4, 0.8, 0.4], sides: 8, color: SHADE, solid: false },
  ];
  // The garden wall of red sandstone, with octagonal pavilions at the corners
  for (const side of [-1, 1]) {
    const x = side * (GARDEN.maxX + 0.4);
    blocks.push(blockSpanning([x - 0.5, x + 0.5], [BASE - 0.3, BASE + 3], [GARDEN.minZ, PLINTH.z + PLINTH.half], { color: SANDSTONE }));
    blocks.push({ at: [x, BASE - 0.3, PLINTH.z + PLINTH.half], size: [4, 5, 4], sides: 8, color: SANDSTONE });
    blocks.push({ at: [x, BASE + 4.7, PLINTH.z + PLINTH.half], size: [3.6, 1.8, 3.6], sides: 8, taper: 0.3, color: MARBLE, solid: false });
  }
  return blocks;
}

/** Cypresses along the channel, as in the garden today. */
function cypresses(): Instance[] {
  const rows: Instance[] = [];
  for (let z = GARDEN.minZ + 5; z < PLINTH.z - PLINTH.half - 5; z += 4) {
    if (Math.abs(z - POOL.z) < POOL.half + 2) continue;
    for (const x of [-4, 4]) rows.push({ position: [x, BASE, z], yaw: z, scale: 1.1, tint: 1 + hashPoint(x, 0, z, 2) * 0.08 });
  }
  return rows;
}

const landscape = (x: number, z: number) => {
  // Flat garden ground, down to the Yamuna behind the tomb.
  const river = -smoothstep(RIVER_Z - 8, RIVER_Z, z) * 4;
  return BASE + river + Math.sin(x * 0.05) * 0.3 * smoothstep(4, 10, distanceToRect(x, z, GARDEN));
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#5a96c8', middle: '#c5dbe2', horizon: '#f8dfc2' },
    haze: { color: '#eedccb', near: 40, far: 200 },
    sun: { color: '#fff0d8', intensity: 2.9 },
    ambient: { sky: '#ece6dc', ground: '#a9ae84', intensity: 2.3 },
  },
  shelter: (x, y, z) => (Math.abs(x - PLINTH.x) < TOMB.half && Math.abs(z - PLINTH.z) < TOMB.half && y < PLINTH.top + TOMB.height ? 0.85 : 0),
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 71);
    if (y < BASE - 3) return PALETTE.sand;
    if (upness < 0.8) return PALETTE.cliff;
    if (distanceToRect(x, z, LANDING) < 1) return PALETTE.path;
    const walk = Math.abs(x) < 3 || Math.abs(z - POOL.z) < 3;
    if (distanceToRect(x, z, GARDEN) <= 0 && walk) return PALETTE.redSandstoneShade;
    return patch > 0.3 ? PALETTE.grassLight : PALETTE.grass;
  },
  radius: 84,
  size: 210,
  ridge: 6,
  water: { level: BASE - 3.2, color: '#7aa6a4' },
};

const height = siteHeight(SITE);

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 20, radius: 32 },
  floors: [LANDING, { minX: -3, maxX: 3, minZ: GARDEN.minZ, maxZ: GARDEN.maxZ + 30 }, { minX: GARDEN.minX, maxX: GARDEN.maxX, minZ: POOL.z - 3, maxZ: POOL.z + 3 }, { minX: -PLINTH.half - 1, maxX: PLINTH.half + 1, minZ: PLINTH.z - PLINTH.half - 5, maxZ: PLINTH.z + PLINTH.half }],
  clear: [],
};

function Agra() {
  const growth = useMemo(
    () => ({
      cypress: cypresses(),
      grass: scatterIn(AREA, { seed: 141, count: 300, spacing: 0.8, scale: [0.8, 1.3], pathClearance: 0 }),
      flowers: scatterIn(AREA, { seed: 142, count: 90, spacing: 0.9, scale: [0.9, 1.2], pathClearance: 0 }),
      trees: scatterIn({ ...AREA, within: { x: 0, z: 10, radius: 80 }, floors: [...(AREA.floors ?? []), GARDEN] }, { seed: 143, count: 40, spacing: 6, scale: [0.9, 1.4] }),
    }),
    [],
  );
  const built = useMemo(() => [...tomb(), ...chamber()], []);
  const grounds = useMemo(garden, []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={built} />
      <Blocks blocks={grounds} />
      <pointLight color={PALETTE.lamp} intensity={14} distance={12} position={[PLINTH.x, PLINTH.top + 4.5, PLINTH.z]} />
      <Grove geometry={() => pineGeometry('#4f7d5a', '#3b6248')} items={growth.cypress} solid="pine" />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Grove geometry={() => flowerGeometry(PALETTE.coral)} items={growth.flowers} castShadow={false} />
      <Grove geometry={() => pineGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.trees} solid="pine" />
      <Discovery lore={TAJ_MAHAL} position={[4.6, BASE, GARDEN.minZ + 1]} yaw={Math.PI} stone={SANDSTONE} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.12,
  pitch: 760,
  chords: [[50, 57, 62, 65], [48, 55, 60, 63], [46, 53, 58, 62], [45, 52, 57, 60]],
  calls: [
    { voice: 'dove', every: [8, 20], level: 0.06, echo: 0.5, where: 'outdoors' },
    { voice: 'songbird', every: [10, 22], level: 0.04, echo: 0.4, where: 'outdoors' },
    { voice: 'chime', every: [30, 60], level: 0.02, echo: 1, where: 'indoors' },
  ],
  outdoors: 'grass',
});

export default sitePlace(Agra, height, SOUNDS, BASE - 3.2);
