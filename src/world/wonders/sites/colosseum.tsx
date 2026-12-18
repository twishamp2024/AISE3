import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import type { FacetColor } from '@/art/geometry';
import { hashPoint } from '@/art/random';
import { distanceToRect } from '@/lib/geometry2d';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { broadleafGeometry, grassGeometry, pineGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { stairs } from '../build';
import { Discovery } from '../Discovery';
import { COLOSSEUM } from '../lore/modern';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';

/*
 * The Flavian Amphitheatre at about half its size: the outer wall whole on
 * the north side and broken on the south, the cavea of seats, and the arena
 * with part of its floor restored over the hypogeum.
 */

const BASE = YARD_HEIGHT;
const AT = { x: 0, z: 40 };
/** Half-axes of the outer wall, the inner edge of the seats, and the arena. */
const OUTER = { x: 34, z: 27 };
const ARENA = { x: 15, z: 15 * (27 / 34) };
/** The restored floor covers the arena west of this line; east of it the hypogeum is open. */
const RESTORED_TO = AT.x + 3;
const FLOOR = BASE - 0.2;
const PIT = BASE - 4;
const STOREY = 5;
const SEGMENTS = 48;

const TRAVERTINE = PALETTE.travertine;
const SHADE = PALETTE.travertineShade;

const ellipse = (angle: number, scale: number, half = OUTER) => ({
  x: AT.x + Math.cos(angle) * half.x * scale,
  z: AT.z + Math.sin(angle) * half.z * scale,
});
/** How the outer wall survives: whole towards the north (the factory), broken to the south. */
const storeys = (angle: number) => {
  const south = Math.sin(angle);
  if (south < 0.15) return 4;
  return 2 + Math.round(hashPoint(Math.cos(angle) * 10, 0, south * 10, 7) * 0.7 + 0.2);
};
/** The north entrance, where the explorer walks in from the factory. */
const isEntrance = (index: number) => index === Math.round(SEGMENTS * 0.75);

function segmentAt(index: number, scale: number) {
  const a0 = (index / SEGMENTS) * Math.PI * 2;
  const a1 = ((index + 1) / SEGMENTS) * Math.PI * 2;
  const p0 = ellipse(a0, scale);
  const p1 = ellipse(a1, scale);
  const mid = { x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2 };
  const length = Math.hypot(p1.x - p0.x, p1.z - p0.z);
  const yaw = -Math.atan2(p1.z - p0.z, p1.x - p0.x);
  return { mid, length, yaw, angle: (a0 + a1) / 2 };
}

/** The outer wall: arches on three storeys between half-columns, and a solid attic storey. */
function outerWall(): Block[] {
  const blocks: Block[] = [];
  for (let index = 0; index < SEGMENTS; index++) {
    const { mid, length, yaw, angle } = segmentAt(index, 1);
    const kept = storeys(angle);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const along = (d: number): [number, number] => [mid.x + cos * d, mid.z - sin * d];
    for (let storey = 0; storey < kept; storey++) {
      const y0 = BASE + storey * STOREY;
      const solid = storey === 0;
      if (storey === 3) {
        blocks.push({ at: [mid.x, y0, mid.z], size: [length + 0.05, STOREY * 0.8, 1.4], yaw, color: SHADE, solid: false });
        continue;
      }
      // Two piers framing an arch, and the wall above the arch
      for (const side of [-1, 1]) {
        const [px, pz] = along(side * (length / 2 - 0.55));
        blocks.push({ at: [px, y0, pz], size: [1.1, STOREY, 1.6], yaw, color: TRAVERTINE, solid });
        // Half-columns on the piers' outer faces: Doric, Ionic and Corinthian, all shown alike
        blocks.push({ at: [px + Math.cos(angle) * 0.85, y0, pz + Math.sin(angle) * 0.85], size: [0.5, STOREY - 0.3, 0.5], sides: 6, color: SHADE, solid: false });
      }
      blocks.push({ at: [mid.x, y0 + STOREY * 0.72, mid.z], size: [length + 0.05, STOREY * 0.28, 1.6], yaw, color: TRAVERTINE, solid: false });
    }
    // A cornice where the wall breaks off, so the broken top reads clearly
    if (kept < 4) {
      const y = BASE + kept * STOREY;
      blocks.push({ at: [mid.x, y, mid.z], size: [length * 0.7, 0.8 + hashPoint(index, 0, 0, 3) * 0.8, 1.4], yaw, color: SHADE, wear: 0.15, solid: false });
    }
  }
  return blocks;
}

/** The seats, rising in rings from the arena wall to the outer wall, with a passage in from the north. */
function cavea(): Block[] {
  const blocks: Block[] = [];
  const rings = 9;
  for (let ring = 0; ring < rings; ring++) {
    const scale = (ARENA.x + 2 + ring * ((OUTER.x - 3 - ARENA.x - 2) / rings)) / OUTER.x;
    const top = BASE + 2.6 + ring * 1.2;
    for (let index = 0; index < SEGMENTS; index++) {
      // Leave the entrance passage open: clear through the lowest rings, roofed over by the rest.
      if (isEntrance(index) && ring < 3) continue;
      const { mid, length, yaw } = segmentAt(index, scale);
      blocks.push({
        at: [mid.x, isEntrance(index) ? BASE + 3.4 : BASE, mid.z],
        size: [length * 1.06, top - (isEntrance(index) ? BASE + 3.4 : BASE), 2.6],
        yaw,
        color: ring % 2 ? TRAVERTINE : PALETTE.mudbrickShade,
        wear: 0.05,
      });
    }
  }
  return blocks;
}

/** Where a point is in the arena: below 1 inside it. */
const inArena = (x: number, z: number) => Math.hypot((x - AT.x) / ARENA.x, (z - AT.z) / ARENA.z);

/** How far north and south the arena reaches at `x`, less a margin. */
const arenaReach = (x: number, margin: number) => ARENA.z * Math.sqrt(Math.max(0, 1 - ((x - AT.x) / ARENA.x) ** 2)) - margin;

/** The hypogeum's central corridor, along the arena's long axis, and the steps down into it. */
const CORRIDOR = 1.1;
const STEPS = { count: 10, tread: 0.5 };
/** The ground falls from the floor to the pit over one terrain cell east of the edge; the edge wall covers it. */
const EDGE = 1.6;

/** Brick walls with paler, worn tops, so their broken edges stand out against the dark floor. */
const brick: FacetColor = ({ normal, center }) =>
  normal.y > 0.6 ? SHADE : Math.round(center.y * 2) % 2 ? PALETTE.romanBrick : PALETTE.romanBrickShade;

/** The arena: a wall round it, and the hypogeum open under its east half, with steps down. */
function arena(): Block[] {
  const blocks: Block[] = [];
  // Walls between the cells and corridors, broken off at uneven heights well below the floor,
  // with doorways through them and a gap for the central corridor.
  for (let x = RESTORED_TO + STEPS.count * STEPS.tread + 0.6, row = 0; x < AT.x + ARENA.x - 1; x += 2.4, row++) {
    const reach = arenaReach(x, 0.4);
    if (reach < 1.5) continue;
    for (const side of [-1, 1]) {
      // Pieces between doorways, from the central corridor outwards
      for (let from = CORRIDOR, piece = 0; from < reach; from += 3.2, piece++) {
        const to = Math.min(reach, from + 2.2);
        const top = PIT + 1.4 + hashPoint(row, side, piece, 41) * 0.6 + 0.6;
        const [z0, z1] = side > 0 ? [AT.z + from, AT.z + to] : [AT.z - to, AT.z - from];
        blocks.push(blockSpanning([x, x + 0.7], [PIT - 0.5, top], [z0, z1], { color: brick, wear: 0.08 }));
      }
    }
  }
  // Long walls either side of the central corridor, broken where the cross walls meet them
  for (const side of [-1, 1]) {
    const z = AT.z + side * (CORRIDOR + 0.35);
    for (let x = RESTORED_TO + STEPS.count * STEPS.tread + 1.6; x < AT.x + ARENA.x - 2; x += 2.4) {
      blocks.push(blockSpanning([x, x + 1.1], [PIT - 0.5, PIT + 1.2 + hashPoint(x, side, 0, 43) * 0.5], [z - 0.3, z + 0.3], { color: brick }));
    }
  }

  // Steps down into the central corridor from the restored floor
  const foot = RESTORED_TO + STEPS.count * STEPS.tread;
  const rise = (FLOOR - PIT) / STEPS.count;
  blocks.push(...stairs({ x: foot, z: AT.z, toward: '-x', y: PIT, steps: STEPS.count, rise, tread: STEPS.tread, width: CORRIDOR * 2 - 0.2, color: SHADE }));

  // The edge of the restored floor, and a railing along it with an opening at the steps
  const middle = arenaReach(RESTORED_TO, 0);
  for (const side of [-1, 1]) {
    const [z0, z1] = side > 0 ? [AT.z + CORRIDOR, AT.z + middle] : [AT.z - middle, AT.z - CORRIDOR];
    blocks.push(
      // A brick retaining wall, deep enough to hide the ground's slope from the floor down to the pit
      blockSpanning([RESTORED_TO - 0.2, RESTORED_TO + EDGE], [PIT - 0.5, FLOOR], [z0, z1], { color: brick }),
      blockSpanning([RESTORED_TO - 0.12, RESTORED_TO + 0.02], [FLOOR + 1, FLOOR + 1.1], [z0, z1], { color: PALETTE.iron }),
      blockSpanning([RESTORED_TO - 0.1, RESTORED_TO], [FLOOR + 0.5, FLOOR + 0.56], [z0, z1], { color: PALETTE.iron, solid: false }),
    );
    for (let z = z0; z <= z1 + 0.01; z += 1.4) {
      blocks.push(blockSpanning([RESTORED_TO - 0.12, RESTORED_TO + 0.02], [FLOOR, FLOOR + 1], [z - 0.07, z + 0.07], { color: PALETTE.iron }));
    }
  }

  // The arena's own wall all round, in front of the seats, open at the north entrance
  for (let index = 0; index < SEGMENTS; index++) {
    if (isEntrance(index)) continue;
    const { mid, length, yaw } = segmentAt(index, (ARENA.x + 0.8) / OUTER.x);
    blocks.push({ at: [mid.x, PIT - 0.5, mid.z], size: [length * 1.05, BASE + 2.6 - PIT + 0.5, 1.6], yaw, color: SHADE });
  }
  return blocks;
}

/** The ground, dug out under the open part of the arena. */
const landscape = (x: number, z: number) => {
  const r = inArena(x, z);
  if (r < 1.02) return x > RESTORED_TO ? PIT : FLOOR;
  const outer = Math.hypot((x - AT.x) / OUTER.x, (z - AT.z) / OUTER.z);
  return BASE + Math.sin(x * 0.04) * Math.cos(z * 0.05) * 1.2 * Math.min(1, Math.max(0, (outer - 1.2) * 2));
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#4b8fc8', middle: '#b2d4e2', horizon: '#f6dfbd' },
    haze: { color: '#e4dccb', near: 35, far: 190 },
    sun: { color: '#fff0d4', intensity: 2.9 },
    ambient: { sky: '#e5e4d8', ground: '#b3a37c', intensity: 2.2 },
  },
  shelter: () => 0,
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 67);
    if (inArena(x, z) < 1.02) return x > RESTORED_TO ? PALETTE.pitEarth : PALETTE.wood;
    if (upness < 0.78) return PALETTE.cliff;
    if (distanceToRect(x, z, LANDING) < 1 || Math.hypot((x - AT.x) / OUTER.x, (z - AT.z) / OUTER.z) < 1.15) return PALETTE.path;
    return patch > 0.3 ? PALETTE.grassLight : PALETTE.grass;
  },
  radius: 84,
  size: 210,
  ridge: 9,
  peaks: { shape: 'mesa', count: 22, distance: [110, 170], height: [6, 14], light: PALETTE.limewash, shade: PALETTE.travertineShade, cap: PALETTE.terracotta },
};

const height = siteHeight(SITE);

/** The Arch of Constantine, a little to the west. */
const ARCH: Block[] = [
  ...[-1, 1].map((side) => blockSpanning([-48 + side * 4.4 - 2.6, -48 + side * 4.4 + 2.6], [BASE, BASE + 10], [10, 14], { color: TRAVERTINE })),
  blockSpanning([-51, -45], [BASE + 7, BASE + 10], [10, 14], { color: TRAVERTINE, solid: false }),
  blockSpanning([-55.6, -40.4], [BASE + 10, BASE + 13.6], [9.6, 14.4], { color: SHADE, solid: false }),
  ...[-6, -2.2, 2.2, 6].map((dx): Block => ({ at: [-48 + dx, BASE + 0.8, 9.4], size: [0.7, 8.4, 0.7], sides: 8, color: PALETTE.marble, solid: false })),
];

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 10, radius: 80 },
  floors: [LANDING, { minX: AT.x - OUTER.x - 5, maxX: AT.x + OUTER.x + 5, minZ: AT.z - OUTER.z - 5, maxZ: AT.z + OUTER.z + 5 }, { minX: -58, maxX: -38, minZ: 6, maxZ: 18 }],
  clear: [],
};

function Rome() {
  const growth = useMemo(
    () => ({
      pines: scatterIn(AREA, { seed: 131, count: 22, spacing: 6, scale: [1, 1.5] }),
      trees: scatterIn(AREA, { seed: 132, count: 26, spacing: 5, scale: [0.8, 1.2] }),
      grass: scatterIn(AREA, { seed: 133, count: 220, spacing: 0.9, scale: [0.8, 1.3] }),
    }),
    [],
  );
  const wall = useMemo(outerWall, []);
  const seats = useMemo(() => [...cavea(), ...arena(), ...ARCH], []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={wall} />
      <Blocks blocks={seats} />
      {/* Umbrella pines, as on the Palatine */}
      <Grove geometry={() => broadleafGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.pines} solid="broadleaf" />
      <Grove geometry={() => pineGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.trees} solid="pine" />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Discovery lore={COLOSSEUM} position={[6, BASE, AT.z - OUTER.z - 5]} yaw={Math.PI} stone={TRAVERTINE} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.15,
  pitch: 780,
  chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],
  calls: [
    { voice: 'dove', every: [10, 24], level: 0.05, echo: 0.6, where: 'outdoors' },
    { voice: 'songbird', every: [12, 26], level: 0.04, echo: 0.5, where: 'outdoors' },
  ],
  outdoors: 'stone',
});

export default sitePlace(Rome, height, SOUNDS);
