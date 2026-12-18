import { useMemo } from 'react';
import { BoxGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { distanceToRect, type Rect } from '@/lib/geometry2d';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { bushGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import type { Rect as Area } from '../carve';
import { Discovery } from '../Discovery';
import { PETRA } from '../lore/modern';
import { Plaque } from '../Plaque';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';
import { city } from './petra/city';
import {
  FACADES, groundAt, HIGH_PLACE, INDOORS, MONASTERY_PLATEAU, MOUTH, OUTER, outsideCorridor, PLAQUES, SIQ, SQUARE, THEATRE, TREASURY, URN, VALLEY, type Point,
} from './petra/layout';
import { band, ROSE_LIGHT } from './petra/rock';
import { siq } from './petra/siq';
import { treasury } from './petra/treasury';

/*
 * Petra, from the Siq's mouth to the Monastery. The factory lands in the
 * square before the Treasury. Behind it the Siq winds west to the dam and the
 * flood tunnel; ahead and to the east the Outer Siq leads past the Street of
 * Facades to the theatre, the valley of the city and the Royal Tombs, with
 * rock-cut stairs up to the High Place of Sacrifice and to the Monastery.
 * Every space has a plaque saying how much of it is known.
 */

const BASE = YARD_HEIGHT;
const toWorld = ([x, y, z]: Point): [number, number, number] => [x, y + BASE, z];
const box = ({ x, z }: Area): Rect => ({ minX: x[0], maxX: x[1], minZ: z[0], maxZ: z[1] });

const landscape = (x: number, z: number) => BASE + groundAt(x, z);

/** Paved or trodden ground: the Siq's Roman paving, the square, the orchestra and the plazas on the heights. */
const paved = (x: number, z: number) =>
  outsideCorridor(x, z, SIQ) < 0 ||
  Math.hypot(x - THEATRE.at[0], z - THEATRE.at[1]) < THEATRE.orchestra ||
  distanceToRect(x, z, box(HIGH_PLACE)) < 0 ||
  distanceToRect(x, z, box(MONASTERY_PLATEAU)) < 0;

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#4b8fc9', middle: '#b8d6e3', horizon: '#f7d9b4' },
    haze: { color: '#f0cfb4', near: 50, far: 260 },
    sun: { color: '#fff0d4', intensity: 3 },
    ambient: { sky: '#e6dccf', ground: '#d08c72', intensity: 2.3 },
  },
  shelter: (x, y, z) => {
    const local = y - BASE;
    if (INDOORS.some(({ rect, y: [y0, y1] }) => distanceToRect(x, z, box(rect)) < 0 && local > y0 - 0.5 && local < y1)) return 0.9;
    return outsideCorridor(x, z, SIQ) < 0 ? 0.45 : 0;
  },
  landscape,
  ground: ({ x, y, z, upness }) => {
    if (upness < 0.7) return band(y - BASE);
    if (distanceToRect(x, z, LANDING) < 1) return PALETTE.path;
    if (paved(x, z)) return hashPoint(x, y, z, 47) > 0.5 ? PALETTE.path : PALETTE.roseRockLight;
    return hashPoint(x, y, z, 43) > 0.3 ? PALETTE.roseRockLight : PALETTE.sand;
  },
  radius: 200,
  size: 420,
  ridge: false,
  peaks: { shape: 'mesa', count: 22, distance: [215, 290], height: [34, 60], light: PALETTE.roseRockLight, shade: PALETTE.roseRockDeep, cap: PALETTE.roseRock },
  motes: { color: PALETTE.roseRockLight, count: 40 },
};

const height = siteHeight(SITE);

/** Lamps in the rooms, glowing without lighting anything. */
const LAMPS: Point[] = [
  [-4.6, 1.6, 44.6],
  [4.6, 1.6, 44.6],
  [10, TREASURY.pitFloor + 0.1, 35.9],
  [-13.5, 1, 36.7],
  [126, URN.top + 0.1, 104.6],
  [-28.4, 29.3, 147],
  [-28.4, 29.3, 157],
];

/** The few real lights: the Treasury's chamber, the tomb beneath, the Urn Tomb's hall and the Monastery. */
const GLOWS: { at: Point; intensity: number; distance: number }[] = [
  { at: [0, 5, 40], intensity: 14, distance: 14 },
  { at: [10, -2, 33.5], intensity: 5, distance: 7 },
  { at: [-13.5, 8, 46], intensity: 4, distance: 12 },
  { at: [126, 10, 100], intensity: 10, distance: 13 },
  { at: [-23, 34, 152], intensity: 12, distance: 14 },
];

function Lamps() {
  const geometry = useDisposable(() => merge(LAMPS.map((point) => place(paint(new BoxGeometry(0.22, 0.16, 0.22), PALETTE.lamp, 0), { at: toWorld(point) }))));
  return <mesh geometry={geometry} material={radiantMaterial} />;
}

/** Camels resting in the square, as they do for visitors today. */
const CAMELS: Block[] = [
  { x: -16, z: 12, yaw: 0.6 },
  { x: 17, z: 4, yaw: -2.2 },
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

const placedAt = (blocks: Block[]) => blocks.map((block): Block => ({ ...block, at: [block.at[0], block.at[1] + BASE, block.at[2]] }));

/** Where rocks and scrub may lie: the square, the valley and the Street of Facades, clear of the paths. */
const scatter = (within: { x: number; z: number; radius: number }): ScatterArea => ({
  height,
  within,
  floors: [LANDING, box(SQUARE), { minX: -3, maxX: 3, minZ: -12, maxZ: 26 }],
  clear: [],
});

function Petra() {
  const growth = useMemo(
    () => ({
      rocks: [
        ...scatterIn(scatter({ x: 0, z: -4, radius: 22 }), { seed: 21, count: 18, spacing: 3, scale: [0.4, 1.2] }),
        ...scatterIn(scatter({ x: (VALLEY.x[0] + VALLEY.x[1]) / 2, z: 140, radius: 28 }), { seed: 23, count: 30, spacing: 4, scale: [0.6, 1.6] }),
        ...scatterIn(scatter({ x: (FACADES.x[0] + FACADES.x[1]) / 2, z: 50, radius: 10 }), { seed: 25, count: 8, spacing: 3, scale: [0.4, 1] }),
        ...scatterIn(scatter({ x: MOUTH.at[0], z: MOUTH.at[1], radius: 7 }), { seed: 27, count: 6, spacing: 3, scale: [0.5, 1.4] }),
      ],
      bushes: [
        ...scatterIn(scatter({ x: 0, z: -4, radius: 22 }), { seed: 22, count: 10, spacing: 4, scale: [0.4, 0.8] }),
        ...scatterIn(scatter({ x: 95, z: 150, radius: 22 }), { seed: 24, count: 26, spacing: 4, scale: [0.5, 1] }),
        ...scatterIn(scatter({ x: OUTER[1][0], z: OUTER[1][1], radius: 4 }), { seed: 26, count: 4, spacing: 3, scale: [0.4, 0.7] }),
      ],
    }),
    [],
  );
  const carved = useMemo(() => ({ treasury: placedAt(treasury()), siq: placedAt(siq()), city: placedAt(city()) }), []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={carved.treasury} />
      <Blocks blocks={carved.siq} />
      <Blocks blocks={carved.city} />
      <Blocks blocks={CAMELS} />
      <Lamps />
      {GLOWS.map(({ at, intensity, distance }) => (
        <pointLight key={at.join()} color={PALETTE.lamp} intensity={intensity} distance={distance} decay={2} position={toWorld(at)} />
      ))}
      {PLAQUES.map(({ space, at, yaw }) => (
        <Plaque key={space} lore={PETRA} space={space} position={toWorld(at)} yaw={yaw} mount="post" />
      ))}
      <Grove geometry={() => rockGeometry(PALETTE.roseRockLight, PALETTE.roseRock, PALETTE.roseRockDeep)} items={growth.rocks} solid="rock" />
      <Grove geometry={() => bushGeometry('#8fa36a', '#6d7f52')} items={growth.bushes} />
      <Discovery lore={PETRA} position={toWorld([-7, 0, 20])} yaw={Math.PI} stone={ROSE_LIGHT} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.14,
  pitch: 520,
  chords: [[50, 53, 57, 62], [49, 52, 56, 61], [47, 50, 55, 59], [45, 49, 52, 57]],
  calls: [
    { voice: 'longCall', every: [22, 48], level: 0.03, echo: 1, where: 'outdoors' },
    { voice: 'chime', every: [40, 70], level: 0.015, echo: 1, where: 'indoors' },
  ],
  outdoors: 'sand',
});

export default sitePlace(Petra, height, SOUNDS);
