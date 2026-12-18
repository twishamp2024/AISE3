import { useMemo } from 'react';
import { BoxGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { distanceToRect, type Rect } from '@/lib/geometry2d';
import { smoothstep } from '@/lib/math';
import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import { Blocks } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { palmGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { Discovery } from '../Discovery';
import { GREAT_PYRAMID } from '../lore/ancient';
import { Plaque } from '../Plaque';
import { LANDING, siteHeight, sitePlace, SiteWorld, type SiteSpec } from '../site';
import { placed } from '../temple';
import { Climbs } from './greatPyramid/Climbs';
import { details, GLOWS, LAMPS } from './greatPyramid/details';
import { AX, BEDROCK, COURSES, HALF, ORIGIN, PLAQUES, reachAt, toWorld } from './greatPyramid/layout';
import { courses, kingsChamber, madeGood, stairs } from './greatPyramid/masonry';
import { LEVELLED, neighbours, SPHINX_AT, sphinx, surroundings } from './greatPyramid/surroundings';

/*
 * Khufu's pyramid and the plateau round it, south of where the factory lands.
 * Inside are the passages and chambers the surveys record, with a few spaces
 * from legend and imagination, each labelled on a plaque beside it.
 */

const BASE = ORIGIN.y;
const local = (rect: Rect): Rect => ({ minX: rect.minX + ORIGIN.x, maxX: rect.maxX + ORIGIN.x, minZ: rect.minZ + ORIGIN.z, maxZ: rect.maxZ + ORIGIN.z });
const FOOT: Rect = local({ minX: -HALF - 2, maxX: HALF + 2, minZ: -HALF - 2, maxZ: HALF + 2 });
const FLAT: Rect[] = [FOOT, ...LEVELLED.map(local)];
/** Deep under the masonry the ground drops away, so the rooms cut into the bedrock have nothing in them. */
const HOLLOW = HALF - 10;

const landscape = (x: number, z: number) => {
  const lx = x - ORIGIN.x;
  const lz = z - ORIGIN.z;
  if (Math.abs(lx) < HOLLOW && Math.abs(lz) < HOLLOW) return BASE + BEDROCK - 3;
  const dunes = Math.sin(x * 0.05 + z * 0.02) * 1.6 + Math.cos(z * 0.07 - x * 0.015) * 1.1;
  const near = Math.min(...FLAT.map((rect) => distanceToRect(x, z, rect)));
  // Down to the Nile valley in the east.
  const valley = -smoothstep(160, 200, x) * 6;
  return BASE + dunes * smoothstep(3, 24, near) + valley;
};

const SITE: SiteSpec = {
  atmosphere: {
    sky: { top: '#5aa3c4', middle: '#bfe0e0', horizon: '#fbe4b8' },
    haze: { color: '#f6deb0', near: 70, far: 420 },
    sun: { color: '#fff0d0', intensity: 3.1 },
    ambient: { sky: '#e9e2cf', ground: '#d6b98a', intensity: 2.2 },
  },
  shelter: (x, y, z) => {
    const ly = y - BASE;
    const reach = reachAt(Math.max(ly, 0)) - 1.5;
    const inside = ly > BEDROCK && ly < COURSES && Math.abs(x - ORIGIN.x) < reach && Math.abs(z - ORIGIN.z) < reach;
    return inside ? 0.95 : 0;
  },
  landscape,
  ground: ({ x, y, z, upness }) => {
    const patch = hashPoint(x, y, z, 7);
    if (x > 165 && y < BASE - 2) return patch > 0.4 ? PALETTE.grass : PALETTE.leaf;
    if (upness < 0.8) return PALETTE.limestoneShade;
    if (distanceToRect(x, z, LANDING) < 1) return PALETTE.path;
    return patch > 0.55 ? PALETTE.path : patch < -0.6 ? PALETTE.limestoneShade : PALETTE.sand;
  },
  radius: 205,
  size: 720,
  peaks: { shape: 'mesa', count: 22, distance: [380, 440], height: [10, 24], light: PALETTE.sand, shade: PALETTE.limestoneShade, cap: PALETTE.path },
  clouds: { light: '#fff8ea', shade: '#f0e2c8' },
  motes: { color: PALETTE.sand, count: 30 },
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
  within: { x: 0, z: 70, radius: 190 },
  floors: [LANDING, ...FLAT],
  clear: [{ x: ORIGIN.x + SPHINX_AT.x, z: ORIGIN.z + SPHINX_AT.z, radius: 26 }],
};

function Giza() {
  const growth = useMemo(
    () => ({
      stones: scatterIn(AREA, { seed: 81, count: 70, spacing: 4, scale: [0.4, 1.4], sink: 0.2 }),
      palms: scatterIn({ ...AREA, within: { x: 180, z: 60, radius: 18 } }, { seed: 82, count: 16, spacing: 3.5, scale: [0.9, 1.3] }),
    }),
    [],
  );
  const core = useMemo(() => placed(courses(), ORIGIN_AT), []);
  const built = useMemo(() => placed([...madeGood(), ...stairs(), ...kingsChamber()], ORIGIN_AT), []);
  const fitted = useMemo(() => placed(details(), ORIGIN_AT), []);
  const around = useMemo(() => placed([...surroundings(), ...sphinx(), ...neighbours()], ORIGIN_AT), []);
  return (
    <SiteWorld site={SITE} height={height}>
      <Blocks blocks={core} />
      <Blocks blocks={built} />
      <Blocks blocks={fitted} />
      <Blocks blocks={around} />
      <Climbs />
      <Lamps />
      {GLOWS.map(({ at, color, intensity, distance }) => (
        <pointLight key={at.join()} color={color} intensity={intensity} distance={distance} decay={2} position={toWorld(at)} />
      ))}
      {PLAQUES.map(({ space, at, yaw, mount }) => (
        <Plaque key={space} lore={GREAT_PYRAMID} space={space} position={toWorld(at)} yaw={yaw} mount={mount} />
      ))}
      <Grove geometry={() => rockGeometry(PALETTE.limestone, PALETTE.limestoneShade, PALETTE.casing)} items={growth.stones} solid="rock" />
      <Grove geometry={() => palmGeometry(PALETTE.leaf, PALETTE.jungleLeaf)} items={growth.palms} solid="palm" />
      <Discovery lore={GREAT_PYRAMID} position={toWorld([AX + 6, 0, -66])} yaw={Math.PI} stone={PALETTE.limestone} />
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

/** Below the lowest ground there is, the masonry cut into the bedrock under the pyramid. */
export const RESPAWN_BELOW = BASE + BEDROCK - 5;

// The rooms in the bedrock lie deeper than most places go, so falling out starts lower here.
export default { ...sitePlace(Giza, height, SOUNDSCAPE), respawnBelow: RESPAWN_BELOW };
