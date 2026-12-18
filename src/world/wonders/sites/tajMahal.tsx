import { useMemo } from 'react';
import { BoxGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { distanceToRect, type Rect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import { Blocks } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import type { Instance } from '@/world/shared/Instances';
import { flowerGeometry, grassGeometry, pineGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { Discovery } from '../Discovery';
import { TAJ_MAHAL } from '../lore/modern';
import { Plaque } from '../Plaque';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';
import { placed } from '../temple';
import { complex } from './tajMahal/complex';
import {
  CELLS, CRYPT, DECK, DRUM, FLOOR, GARDEN, GATE, groundAt, MEHTAB, MINARET, ORIGIN, PLAQUES, RIVER, STOREY, TANK, TOMB, toWorld, type Point,
} from './tajMahal/layout';
import { minarets, tomb } from './tajMahal/tomb';

/*
 * The Taj Mahal complex beside the Yamuna, south of where the factory lands:
 * the great gateway, the walled garden, the tomb on its plinth with its rooms,
 * stairs, crypt and the hollow in its dome, the minarets with their stairs,
 * the mosque and its twin, the rooms under the riverside terrace, and the
 * moonlight garden across the river. Every space has a plaque saying how much
 * of it is known.
 */

const BASE = ORIGIN.y;
const local = (rect: Rect): Rect => ({ minX: rect.minX + ORIGIN.x, maxX: rect.maxX + ORIGIN.x, minZ: rect.minZ + ORIGIN.z, maxZ: rect.maxZ + ORIGIN.z });
/** Built-over ground: the complex inside its walls, the gateway's forecourt, the moonlight garden. */
const FLAT: Rect[] = [
  local({ minX: -GARDEN.x - 4, maxX: GARDEN.x + 4, minZ: GATE.z[0] - 8, maxZ: RIVER.from }),
  local({ minX: -50, maxX: 50, minZ: MEHTAB.z, maxZ: MEHTAB.stones.z + MEHTAB.stones.half + 6 }),
];

const landscape = (x: number, z: number) => {
  const lx = x - ORIGIN.x;
  const lz = z - ORIGIN.z;
  const near = Math.min(...FLAT.map((rect) => distanceToRect(x, z, rect)));
  const river = lz > RIVER.from - 4 && lz < RIVER.up + 4;
  const rolling = Math.sin(x * 0.04) * Math.cos(z * 0.05) * 1.2 + Math.sin(x * 0.013 + 1) * 1.5;
  return BASE + groundAt(lx, lz) + (river ? 0 : Math.max(0, rolling) * smoothstep(3, 24, near));
};

/** How far indoors a point is: in the tomb, its crypt and its dome; in the gateway, the minarets and the cells. */
const shelter = (x: number, y: number, z: number) => {
  const [lx, ly, lz] = [x - ORIGIN.x, y - BASE, z - ORIGIN.z];
  const r = Math.hypot(lx, lz);
  if (r < DRUM.outer && ly > FLOOR + STOREY.roof && ly < FLOOR + DRUM.top + 10) return 0.95;
  if (Math.abs(lx) < TOMB.half && Math.abs(lz) < TOMB.half && ly > FLOOR + CRYPT.floor - 0.5 && ly < FLOOR + STOREY.roof) {
    return Math.max(Math.abs(lx), Math.abs(lz)) < TOMB.half - 6 || ly < FLOOR ? 0.9 : 0.6;
  }
  if (lz > CELLS.corridor[0] && lz < CELLS.cells[1] && Math.abs(lx) < CELLS.x[1] && ly < 0.6) return 0.9;
  if (Math.abs(lx) < GATE.x && lz > GATE.z[0] && lz < GATE.z[1] && ly < GATE.roof - 0.5) return 0.6;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) if (Math.hypot(lx - sx * MINARET.at, lz - sz * MINARET.at) < MINARET.shaft && ly > FLOOR) return 0.6;
  }
  return 0;
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#5a96c8', middle: '#c5dbe2', horizon: '#f8dfc2' },
    haze: { color: '#eedccb', near: 60, far: 300 },
    sun: { color: '#fff0d8', intensity: 2.9 },
    ambient: { sky: '#ece6dc', ground: '#a9ae84', intensity: 2.3 },
  },
  shelter,
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 71);
    const [lx, lz] = [x - ORIGIN.x, z - ORIGIN.z];
    if (y < BASE + RIVER.bank + 0.3) return PALETTE.sand;
    if (upness < 0.8) return PALETTE.cliff;
    if (distanceToRect(x, z, LANDING) < 1) return PALETTE.path;
    const inGarden = Math.abs(lx) < GARDEN.x && lz > GARDEN.z[0] && lz < GARDEN.z[1];
    const walk = Math.abs(lx) < 3.2 || Math.abs(lz - TANK.z) < 3.2 || Math.abs(Math.abs(lx) - GARDEN.x + 2) < 2 || Math.abs(lz - GARDEN.z[0] - 2) < 2;
    if ((inGarden && walk) || (lz > GATE.z[0] - 8 && lz < GATE.z[0] && Math.abs(lx) < GATE.x + 4)) return PALETTE.redSandstoneShade;
    return patch > 0.3 ? PALETTE.grassLight : PALETTE.grass;
  },
  radius: 226,
  size: 460,
  ridge: 6,
  peaks: { shape: 'mesa', count: 18, distance: [240, 290], height: [5, 10], light: PALETTE.grassLight, shade: PALETTE.pine, cap: PALETTE.grassLight },
  water: { level: BASE + RIVER.water, color: '#7aa6a4' },
};

const height = siteHeight(SITE);
const ORIGIN_AT = [ORIGIN.x, ORIGIN.y, ORIGIN.z] as const;
const TOMB_AT = [ORIGIN.x, ORIGIN.y + FLOOR, ORIGIN.z] as const;
const atTomb = ([x, y, z]: Point): Point => [x, y + FLOOR, z];

/** Lamps along the cells and the stairs, glowing without lighting anything. */
const LAMPS: Point[] = [
  ...Array.from({ length: 10 }, (_, index): Point => [CELLS.x[0] + 4 + index * 8, 0.1, CELLS.corridor[0] + 0.1]),
  atTomb([0, CRYPT.ceiling - 0.15, -3.9]),
  atTomb([0, CRYPT.ceiling - 0.15, 3.9]),
  atTomb([0, DECK + 2.6, DRUM.inner - 0.1]),
  atTomb([0, DECK + 2.6, -DRUM.inner + 0.1]),
];

/** The few real lights: the lamp in the hall, the crypt, the dome and the cells. */
const GLOWS = [
  { at: atTomb([0, 4.2, 0]), color: PALETTE.lamp, intensity: 18, distance: 13 },
  { at: atTomb([0, CRYPT.floor + 2, 0]), color: PALETTE.lamp, intensity: 6, distance: 8 },
  { at: atTomb([0, DECK + 3, 0]), color: PALETTE.lamp, intensity: 6, distance: 10 },
  { at: [0, -1, (CELLS.corridor[0] + CELLS.cells[1]) / 2] as Point, color: PALETTE.lamp, intensity: 10, distance: 30 },
];

function Lamps() {
  const geometry = useDisposable(() =>
    merge(LAMPS.map((point) => place(paint(new BoxGeometry(0.22, 0.16, 0.22), PALETTE.lamp, 0), { at: toWorld(point) }))),
  );
  return <mesh geometry={geometry} material={radiantMaterial} />;
}

/** Cypresses along the channels, as in the garden today. */
function cypresses(): Instance[] {
  const rows: Instance[] = [];
  for (let z = GARDEN.z[0] + 5; z < GARDEN.z[1] - 3; z += 4) {
    if (Math.abs(z - TANK.z) < TANK.half + 3) continue;
    for (const x of [-4.4, 4.4]) rows.push({ position: toWorld([x, 0, z]), yaw: z, scale: 1.1, tint: 1 + hashPoint(x, 0, z, 2) * 0.08 });
  }
  for (let x = 10; x < GARDEN.x - 6; x += 4) {
    for (const sx of [-1, 1]) for (const dz of [-4.4, 4.4]) rows.push({ position: toWorld([sx * x, 0, TANK.z + dz]), yaw: x, scale: 1, tint: 1 + hashPoint(x, 0, dz, 3) * 0.08 });
  }
  return rows;
}

/** Where plants may grow: the garden's four beds, and the far bank. */
const BEDS: Rect[] = [-1, 1].flatMap((sx) =>
  [[GARDEN.z[0] + 4, TANK.z - 4], [TANK.z + 4, GARDEN.z[1] - 4]].map(([z0, z1]) => local(sx < 0 ? { minX: -GARDEN.x + 4, maxX: -4, minZ: z0, maxZ: z1 } : { minX: 4, maxX: GARDEN.x - 4, minZ: z0, maxZ: z1 })),
);

function Agra() {
  const growth = useMemo(() => {
    const inBeds = (seed: number, count: number, spacing: number) =>
      BEDS.flatMap((bed, index) => {
        const area: ScatterArea = { height, within: { x: (bed.minX + bed.maxX) / 2, z: (bed.minZ + bed.maxZ) / 2, radius: Math.min(bed.maxX - bed.minX, bed.maxZ - bed.minZ) / 2 }, floors: [], clear: [] };
        return scatterIn(area, { seed: seed + index, count, spacing, scale: [0.8, 1.3], pathClearance: 0 });
      });
    return {
      cypress: cypresses(),
      grass: inBeds(141, 70, 0.8),
      flowers: inBeds(151, 24, 0.9),
      trees: scatterIn({ height, within: { x: 0, z: ORIGIN.z, radius: 210 }, floors: [LANDING, ...FLAT], clear: [] }, { seed: 143, count: 60, spacing: 7, scale: [0.9, 1.4] }),
    };
  }, []);
  const parts = useMemo(() => {
    const { stone, inside } = tomb();
    const { buildings, grounds } = complex();
    return {
      stone: placed(stone, TOMB_AT),
      inside: placed(inside, TOMB_AT),
      minarets: placed(minarets(), TOMB_AT),
      buildings: placed(buildings, ORIGIN_AT),
      grounds: placed(grounds, ORIGIN_AT),
    };
  }, []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={parts.stone} />
      <Blocks blocks={parts.inside} />
      <Blocks blocks={parts.minarets} />
      <Blocks blocks={parts.buildings} />
      <Blocks blocks={parts.grounds} />
      <Lamps />
      {GLOWS.map(({ at, color, intensity, distance }) => (
        <pointLight key={at.join()} color={color} intensity={intensity} distance={distance} decay={2} position={toWorld(at)} />
      ))}
      {PLAQUES.map(({ space, at, yaw }) => (
        <Plaque key={space} lore={TAJ_MAHAL} space={space} position={toWorld(at)} yaw={yaw} mount="post" />
      ))}
      <Grove geometry={() => pineGeometry('#4f7d5a', '#3b6248')} items={growth.cypress} solid="pine" />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Grove geometry={() => flowerGeometry(PALETTE.coral)} items={growth.flowers} castShadow={false} />
      <Grove geometry={() => pineGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.trees} solid="pine" />
      <Discovery lore={TAJ_MAHAL} position={toWorld([5.5, 0, GATE.z[0] - 5])} yaw={Math.PI} stone={PALETTE.redSandstone} />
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
  surf: 0.03,
});

export default sitePlace(Agra, height, SOUNDS, BASE + RIVER.water);
