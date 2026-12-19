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
import { Flames } from '@/world/shared/Flames';
import { Grove } from '@/world/shared/Grove';
import { broadleafGeometry, bushGeometry, grassGeometry, palmGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import type { Rect as Area } from '../carve';
import { Discovery } from '../Discovery';
import { CHICHEN_ITZA } from '../lore/modern';
import { Plaque } from '../Plaque';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';
import { BRAZIER, castillo } from './chichenItza/castillo';
import { STONE } from './chichenItza/forms';
import {
  BALL, CARACOL, CENOTE, groundAt, INDOORS, PLAQUES, SACBE, type Point,
} from './chichenItza/layout';
import { plaza } from './chichenItza/plaza';
import { south } from './chichenItza/south';
import { warriors } from './chichenItza/warriors';

/*
 * Chichén Itzá, from the Sacred Cenote to the Caracol. The factory lands at
 * the north edge of the Great Platform, facing El Castillo. The causeway runs
 * north past it to the cenote; the ball court is to the west, the Temple of
 * the Warriors to the east, and the Osario and the Caracol to the south. Every
 * space you can enter has a plaque saying how much of it is known.
 */

const BASE = YARD_HEIGHT;
const toWorld = ([x, y, z]: Point): [number, number, number] => [x, y + BASE, z];
const box = ({ x, z }: Area): Rect => ({ minX: x[0], maxX: x[1], minZ: z[0], maxZ: z[1] });

/** The plastered floors of the Great Platform, the causeway, the ball court and the Caracol's platforms. */
const PAVED: Rect[] = [
  { minX: -50, maxX: 76, minZ: -6, maxZ: 100 },
  box(BALL.alley),
  box({ x: SACBE.x, z: SACBE.z }),
  { minX: -18, maxX: 18, minZ: 120, maxZ: 160 },
  box(CARACOL.lower.rect),
];

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#3c8ccb', middle: '#a8d6e4', horizon: '#f4e6c2' },
    haze: { color: '#dce6d2', near: 40, far: 230 },
    sun: { color: '#fff1d4', intensity: 3 },
    ambient: { sky: '#e1ead9', ground: '#9aa66e', intensity: 2.3 },
  },
  shelter: (x, y, z) => {
    const local = y - BASE;
    return INDOORS.some(({ rect, y: [y0, y1] }) => distanceToRect(x, z, box(rect)) < 0 && local > y0 && local < y1) ? 0.9 : 0;
  },
  landscape: (x, z) => BASE + groundAt(x, z),
  ground: ({ x, y, z, upness }) => {
    if (upness < 0.7) return hashPoint(x, y, z, 61) > 0 ? PALETTE.limestoneShade : PALETTE.mayaShade;
    if (y < BASE - 1) return PALETTE.limestone;
    if (distanceToRect(x, z, LANDING) < 1 || PAVED.some((rect) => distanceToRect(x, z, rect) < 0)) return hashPoint(x, y, z, 59) > 0.4 ? PALETTE.path : PALETTE.limestone;
    const patch = hashPoint(x, y, z, 59);
    return patch > 0.35 ? PALETTE.grassLight : patch < -0.5 ? PALETTE.path : PALETTE.grass;
  },
  radius: 185,
  size: 400,
  ridge: 6,
};

const height = siteHeight(SITE);

/** Lamps in the dark rooms, glowing without lighting anything. */
const LAMPS: Point[] = [
  [-5.9, 3, 40], [-4.9, 9, 52], [3.6, 15, 57], [-3.6, 15, 62.4], [2.6, 15, 64.8],
  [-50, 2.4, 45], [-52.3, 9.5, 46], [-71, 4, -28],
  [90.2, 1.6, 32], [85.4, 4.6, 39], [97.6, 4.6, 49.4],
  [-5.6, -6.6, 137], [5.6, -6.6, 140], [8.2, -5.5, 148],
  [70 + 4.1, 6.8, 140], [70 - 5.2, 7, 140 + 3],
];

const GLOWS: { at: Point; intensity: number; distance: number }[] = [
  { at: [0, 16.2, 59], intensity: 9, distance: 10 },
  { at: [92, 4.6, 44], intensity: 8, distance: 11 },
  { at: [0, -5.6, 141], intensity: 7, distance: 11 },
  { at: [70, 8, 140], intensity: 6, distance: 9 },
];

function Lamps() {
  const geometry = useDisposable(() => merge(LAMPS.map((point) => place(paint(new BoxGeometry(0.2, 0.16, 0.2), PALETTE.lamp, 0), { at: toWorld(point) }))));
  return <mesh geometry={geometry} material={radiantMaterial} />;
}

const placedAt = (blocks: Block[]) => blocks.map((block): Block => ({ ...block, at: [block.at[0], block.at[1] + BASE, block.at[2]] }));

/** Where the forest may grow: round the edges, clear of the plazas, the monuments and the causeway. */
const AREA: ScatterArea = {
  height,
  within: { x: 10, z: 20, radius: 178 },
  floors: [
    LANDING,
    { minX: -92, maxX: 114, minZ: -36, maxZ: 100 },
    { minX: 8, maxX: 32, minZ: -88, maxZ: 4 },
    { minX: -26, maxX: 96, minZ: 96, maxZ: 164 },
  ],
  clear: [{ x: CENOTE.at[0], z: CENOTE.at[1], radius: CENOTE.radius + 3 }],
};

function ChichenItza() {
  const growth = useMemo(
    () => ({
      trees: scatterIn(AREA, { seed: 121, count: 230, spacing: 4.5, scale: [0.9, 1.6] }),
      palms: scatterIn(AREA, { seed: 122, count: 40, spacing: 5, scale: [0.9, 1.3] }),
      bushes: scatterIn(AREA, { seed: 123, count: 110, spacing: 2.5, scale: [0.6, 1.1] }),
      grass: scatterIn({ ...AREA, floors: [LANDING, ...PAVED] }, { seed: 124, count: 320, spacing: 0.9, scale: [0.8, 1.3] }),
    }),
    [],
  );
  const built = useMemo(() => ({ castillo: placedAt(castillo()), plaza: placedAt(plaza()), warriors: placedAt(warriors()), south: placedAt(south()) }), []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={built.castillo} />
      <Blocks blocks={built.plaza} />
      <Blocks blocks={built.warriors} />
      <Blocks blocks={built.south} />
      <Lamps />
      {GLOWS.map(({ at, intensity, distance }) => (
        <pointLight key={at.join()} color={PALETTE.lamp} intensity={intensity} distance={distance} decay={2} position={toWorld(at)} />
      ))}
      <group position={toWorld(BRAZIER)} scale={0.45}>
        <Flames lit intensity={7} reach={8} />
      </group>
      {PLAQUES.map(({ space, at, yaw }) => (
        <Plaque key={space} lore={CHICHEN_ITZA} space={space} position={toWorld(at)} yaw={yaw} mount="post" />
      ))}
      <Grove geometry={() => broadleafGeometry(PALETTE.jungleLeafLight, PALETTE.jungleLeaf)} items={growth.trees} solid="broadleaf" />
      <Grove geometry={() => palmGeometry(PALETTE.leaf, PALETTE.jungleLeaf)} items={growth.palms} solid="palm" />
      <Grove geometry={() => bushGeometry(PALETTE.jungleLight, PALETTE.jungle)} items={growth.bushes} />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Discovery lore={CHICHEN_ITZA} position={toWorld([-8, 0, 4])} yaw={Math.PI} stone={STONE} />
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

export default sitePlace(ChichenItza, height, SOUNDS);
