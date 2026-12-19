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
import { broadleafGeometry, bushGeometry, grassGeometry, pineGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import type { Rect as Area } from '../carve';
import { Discovery } from '../Discovery';
import { GREAT_WALL } from '../lore/modern';
import { Plaque } from '../Plaque';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';
import { BRICK } from './greatWall/forms';
import { beacon, fort } from './greatWall/fort';
import {
  BARRACKS, BEACON, FORT, groundAt, INDOORS, JOINTS, PLAQUES, RUNS, runPoint, TOWER, VAULTS, WALL, type Point,
} from './greatWall/layout';
import { wall } from './greatWall/wall';

/*
 * A Ming pass on the Great Wall, like Badaling north of Beijing. The factory
 * lands at the south end of a valley; a pass fort closes it, with a gate
 * towards home and a gate towards the steppe, and the wall leaves the fort's
 * northern corners to climb the ridges east and west from tower to tower. To
 * the east it climbs steeply to a high tower and runs on, unrestored, to a
 * breach; to the south-west a beacon tower stands alone on a knoll. Every
 * space you can enter has a plaque saying how much of it is known.
 */

const BASE = YARD_HEIGHT;
const toWorld = ([x, y, z]: Point): [number, number, number] => [x, y + BASE, z];
const box = ({ x, z }: Area): Rect => ({ minX: x[0], maxX: x[1], minZ: z[0], maxZ: z[1] });

/** The road up the valley and through the fort, and the fort's courtyard. */
const PAVED: Rect[] = [
  { minX: -3.5, maxX: 3.5, minZ: -6, maxZ: 120 },
  box(FORT.court),
];

/** The wall's footprint, a rectangle round each stretch, kept clear of trees. */
const WALL_BANDS: Rect[] = Object.values(RUNS).map((run) => {
  const ends = [runPoint(run, -1, -WALL.half - 3), runPoint(run, -1, WALL.half + 3), runPoint(run, run.length + 1, -WALL.half - 3), runPoint(run, run.length + 1, WALL.half + 3)];
  return {
    minX: Math.min(...ends.map(([x]) => x)), maxX: Math.max(...ends.map(([x]) => x)),
    minZ: Math.min(...ends.map(([, z]) => z)), maxZ: Math.max(...ends.map(([, z]) => z)),
  };
});

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#5a96c6', middle: '#bcd7e2', horizon: '#f1dcc4' },
    haze: { color: '#d9dfdc', near: 50, far: 260 },
    sun: { color: '#ffecd0', intensity: 2.7 },
    ambient: { sky: '#dfe6e6', ground: '#8f9a76', intensity: 2.2 },
  },
  shelter: (x, y, z) => {
    const local = y - BASE;
    return INDOORS.some(({ rect, y: [y0, y1] }) => distanceToRect(x, z, box(rect)) < 0 && local > y0 && local < y1) ? 0.85 : 0;
  },
  landscape: (x, z) => BASE + groundAt(x, z),
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 37);
    if (upness < 0.72) return patch > 0 ? PALETTE.cliff : PALETTE.stoneDark;
    if (distanceToRect(x, z, LANDING) < 1 || PAVED.some((rect) => distanceToRect(x, z, rect) < 0)) return patch > 0.3 ? PALETTE.path : '#b9ad92';
    if (y > BASE + 14 && patch > 0.2) return '#c58a3e';
    if (patch > 0.55) return PALETTE.grassLight;
    return patch < -0.55 ? PALETTE.grassDeep : PALETTE.grass;
  },
  radius: 165,
  size: 420,
  ridge: false,
  peaks: { shape: 'peak', count: 34, distance: [190, 240], height: [40, 70], light: PALETTE.andes, shade: PALETTE.andesDeep, cap: PALETTE.cliff },
  clouds: { light: '#ffffff', shade: '#e6e8ea' },
};

const height = siteHeight(SITE);

/** Lamps in the dark rooms, glowing without lighting anything. */
const towerLamps = (Object.values(JOINTS).filter((joint) => joint.kind === 'hollow')).flatMap(({ at: [x, z], floor }): Point[] => [
  [x - 3.2, floor + TOWER.storey - 0.5, z + 3.2], [x + 3.2, floor + TOWER.storey - 0.5, z + 3.2], [x, floor + TOWER.storey - 0.5, z],
]);
const LAMPS: Point[] = [
  ...towerLamps,
  ...VAULTS.map((vault): Point => [(vault.x[0] + vault.x[1]) / 2, 2.6, vault.z[1] - 0.3]),
  [-2, 3.8, 33.5], [2, 3.8, 66.5],
  [(BARRACKS.rect.x[0] + BARRACKS.rect.x[1]) / 2, 2.6, BARRACKS.rect.z[0] + 0.6],
  [-5.2, FORT.top + 2.8, 33.5], [5.2, FORT.top + 2.8, 66.5],
];

const GLOWS: { at: Point; intensity: number; distance: number }[] = [
  { at: [JOINTS.east1.at[0], JOINTS.east1.floor + 2.6, JOINTS.east1.at[1]], intensity: 7, distance: 9 },
  { at: [JOINTS.east2.at[0], JOINTS.east2.floor + 2.6, JOINTS.east2.at[1]], intensity: 7, distance: 9 },
  { at: [JOINTS.west1.at[0], JOINTS.west1.floor + 2.6, JOINTS.west1.at[1]], intensity: 7, distance: 9 },
  { at: [-6.5, 2.4, 65], intensity: 6, distance: 9 },
  { at: [6.5, 2.4, 65], intensity: 6, distance: 9 },
  { at: [-7, 2.5, 50], intensity: 5, distance: 8 },
];

function Lamps() {
  const geometry = useDisposable(() => merge(LAMPS.map((point) => place(paint(new BoxGeometry(0.2, 0.16, 0.2), PALETTE.lamp, 0), { at: toWorld(point) }))));
  return <mesh geometry={geometry} material={radiantMaterial} />;
}

const placedAt = (blocks: Block[]) => blocks.map((block): Block => ({ ...block, at: [block.at[0], block.at[1] + BASE, block.at[2]] }));

/** Where trees may grow: on the slopes, clear of the road, the fort, the wall and the beacon. */
const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 40, radius: 160 },
  floors: [
    LANDING,
    { minX: -8, maxX: 8, minZ: -8, maxZ: 120 },
    { minX: -26, maxX: 26, minZ: 26, maxZ: 74 },
    ...WALL_BANDS,
  ],
  clear: [{ x: BEACON.at[0], z: BEACON.at[1], radius: 10 }],
};

function GreatWall() {
  const growth = useMemo(
    () => ({
      pines: scatterIn(AREA, { seed: 11, count: 150, spacing: 5, scale: [0.8, 1.4], maxSlope: 1 }),
      autumn: scatterIn(AREA, { seed: 12, count: 120, spacing: 4, scale: [0.6, 1], maxSlope: 1 }),
      bushes: scatterIn(AREA, { seed: 13, count: 160, spacing: 2.5, scale: [0.5, 1], maxSlope: 1 }),
      grass: scatterIn({ ...AREA, within: { x: 0, z: 30, radius: 70 } }, { seed: 14, count: 280, spacing: 0.9, scale: [0.8, 1.4] }),
      rocks: scatterIn(AREA, { seed: 15, count: 60, spacing: 4, scale: [0.5, 1.2], maxSlope: 1.4 }),
    }),
    [],
  );
  const built = useMemo(() => ({ wall: placedAt(wall()), fort: placedAt(fort()), beacon: placedAt(beacon()) }), []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={built.wall} />
      <Blocks blocks={built.fort} />
      <Blocks blocks={built.beacon} />
      <Lamps />
      {GLOWS.map(({ at, intensity, distance }) => (
        <pointLight key={at.join()} color={PALETTE.lamp} intensity={intensity} distance={distance} decay={2} position={toWorld(at)} />
      ))}
      {PLAQUES.map(({ space, at, yaw }) => (
        <Plaque key={space} lore={GREAT_WALL} space={space} position={toWorld(at)} yaw={yaw} mount="post" />
      ))}
      <Grove geometry={() => pineGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.pines} solid="pine" />
      <Grove geometry={() => broadleafGeometry('#e3a248', '#c0662f')} items={growth.autumn} solid="broadleaf" />
      <Grove geometry={() => bushGeometry(PALETTE.leafLight, PALETTE.grassDeep)} items={growth.bushes} />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Grove geometry={() => rockGeometry(PALETTE.moss, PALETTE.cliff, PALETTE.stoneDark)} items={growth.rocks} solid="rock" />
      <Discovery lore={GREAT_WALL} position={toWorld([-6, 0, 8])} yaw={Math.PI} stone={BRICK} />
    </SiteWorld>
  );
}

const SOUNDS = siteSounds(height, {
  wind: 0.22,
  pitch: 650,
  chords: [[45, 52, 57, 64], [43, 50, 55, 62], [41, 48, 55, 60], [43, 50, 57, 59]],
  calls: [
    { voice: 'longCall', every: [20, 45], level: 0.035, echo: 0.9, where: 'outdoors' },
    { voice: 'songbird', every: [10, 24], level: 0.04, echo: 0.4, where: 'outdoors' },
  ],
  outdoors: 'grass',
});

export default sitePlace(GreatWall, height, SOUNDS);
