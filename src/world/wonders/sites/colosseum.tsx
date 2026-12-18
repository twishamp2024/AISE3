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
import { broadleafGeometry, grassGeometry, pineGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { Discovery } from '../Discovery';
import { COLOSSEUM } from '../lore/modern';
import { Plaque } from '../Plaque';
import { LANDING, siteHeight, sitePlace, siteSounds, SiteWorld, type SiteSpec } from '../site';
import { placed } from '../temple';
import { building } from './colosseum/building';
import { GLOWS, hypogeum, LAMPS } from './colosseum/hypogeum';
import { A, B, DECK_FROM, depthOf, groundAt, HYPOGEUM, LUDUS, ORIGIN, PIT, PLAQUES, toWorld } from './colosseum/layout';
import { ARCH, COLOSSUS, surroundings } from './colosseum/surroundings';

/*
 * The Flavian Amphitheatre at half its size, south of where the factory
 * lands: the outer wall whole on the north side and broken on the south, the
 * corridors and stairs inside it, the seats, and the hypogeum under the arena,
 * with the tunnel east to the gladiators' school. Every space has a plaque
 * saying how much of it is known.
 */

const BASE = ORIGIN.y;
const local = (rect: Rect): Rect => ({ minX: rect.minX + ORIGIN.x, maxX: rect.maxX + ORIGIN.x, minZ: rect.minZ + ORIGIN.z, maxZ: rect.maxZ + ORIGIN.z });
/** Level ground: the building and the square round it, the school, the arch and the statue's base. */
const FLAT: Rect[] = [
  local({ minX: -A - 14, maxX: A + 14, minZ: -B - 14, maxZ: B + 14 }),
  local({ minX: LUDUS.x - 24, maxX: LUDUS.x + 24, minZ: -20, maxZ: 20 }),
  local({ minX: ARCH.x - 12, maxX: ARCH.x + 12, minZ: ARCH.z - 8, maxZ: ARCH.z + 8 }),
  local({ minX: COLOSSUS.x - 8, maxX: COLOSSUS.x + 8, minZ: COLOSSUS.z - 8, maxZ: COLOSSUS.z + 8 }),
];

const landscape = (x: number, z: number) => {
  const lx = x - ORIGIN.x;
  const lz = z - ORIGIN.z;
  const near = Math.min(...FLAT.map((rect) => distanceToRect(x, z, rect)));
  // The Palatine and Caelian hills rise to the south and west
  const hills = Math.sin(x * 0.035) * Math.cos(z * 0.045) * 2 + smoothstep(90, 130, -lx + lz * 0.4) * 5;
  return BASE + groundAt(lx, lz) + Math.max(0, hills) * smoothstep(2, 26, near);
};

/** How far indoors a point is: under the arena floor and in the tunnel, and in the corridors. */
const shelter = (x: number, y: number, z: number) => {
  const lx = x - ORIGIN.x;
  const ly = y - BASE;
  const lz = z - ORIGIN.z;
  if (ly < -0.4 && lx > DECK_FROM && lx < A + 13 && Math.abs(lz) < HYPOGEUM.z) return 0.9;
  const d = depthOf(lx, lz);
  return d > 1.2 && d < 9.8 && ly < 16.5 ? 0.6 : 0;
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#4b8fc8', middle: '#b2d4e2', horizon: '#f6dfbd' },
    haze: { color: '#e4dccb', near: 60, far: 300 },
    sun: { color: '#fff0d4', intensity: 2.9 },
    ambient: { sky: '#e5e4d8', ground: '#b3a37c', intensity: 2.2 },
  },
  shelter,
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 67);
    if (y < BASE + PIT + 0.5) return PALETTE.pitEarth;
    if (upness < 0.78) return PALETTE.cliff;
    if (distanceToRect(x, z, LANDING) < 1 || FLAT.some((rect) => distanceToRect(x, z, rect) < 1)) return patch > 0.5 ? PALETTE.travertineShade : PALETTE.path;
    return patch > 0.3 ? PALETTE.grassLight : PALETTE.grass;
  },
  radius: 128,
  size: 300,
  ridge: 9,
  peaks: { shape: 'mesa', count: 24, distance: [190, 250], height: [8, 18], light: PALETTE.limewash, shade: PALETTE.travertineShade, cap: PALETTE.terracotta },
};

const height = siteHeight(SITE);
const ORIGIN_AT = [ORIGIN.x, ORIGIN.y, ORIGIN.z] as const;

/** Lamp fittings that glow without lighting anything, so lamps can be many and lights few. */
function Lamps() {
  const geometry = useDisposable(() =>
    merge(LAMPS.map((point) => place(paint(new BoxGeometry(0.22, 0.16, 0.22), PALETTE.lamp, 0), { at: toWorld(point) }))),
  );
  return <mesh geometry={geometry} material={radiantMaterial} />;
}

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 40, radius: 120 },
  floors: [LANDING, ...FLAT],
  clear: [],
};

function Rome() {
  const growth = useMemo(
    () => ({
      pines: scatterIn(AREA, { seed: 131, count: 30, spacing: 7, scale: [1.1, 1.6] }),
      trees: scatterIn(AREA, { seed: 132, count: 30, spacing: 5, scale: [0.8, 1.2] }),
      grass: scatterIn(AREA, { seed: 133, count: 260, spacing: 0.9, scale: [0.8, 1.3] }),
    }),
    [],
  );
  const parts = useMemo(() => {
    const { outer, inner, seats } = building();
    return {
      outer: placed(outer, ORIGIN_AT),
      inner: placed(inner, ORIGIN_AT),
      seats: placed(seats, ORIGIN_AT),
      below: placed(hypogeum(), ORIGIN_AT),
      around: placed(surroundings(), ORIGIN_AT),
    };
  }, []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={parts.outer} />
      <Blocks blocks={parts.inner} />
      <Blocks blocks={parts.seats} />
      <Blocks blocks={parts.below} />
      <Blocks blocks={parts.around} />
      <Lamps />
      {GLOWS.map(({ at, color, intensity, distance }) => (
        <pointLight key={at.join()} color={color} intensity={intensity} distance={distance} decay={2} position={toWorld(at)} />
      ))}
      {PLAQUES.map(({ space, at, yaw, mount }) => (
        <Plaque key={space} lore={COLOSSEUM} space={space} position={toWorld(at)} yaw={yaw} mount={mount} />
      ))}
      {/* Umbrella pines, as on the Palatine */}
      <Grove geometry={() => broadleafGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.pines} solid="broadleaf" />
      <Grove geometry={() => pineGeometry(PALETTE.pineLight, PALETTE.pine)} items={growth.trees} solid="pine" />
      <Grove geometry={() => grassGeometry(PALETTE.grassLight)} items={growth.grass} castShadow={false} />
      <Discovery lore={COLOSSEUM} position={toWorld([-6, 0, -B - 6])} yaw={Math.PI} stone={PALETTE.travertine} />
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
