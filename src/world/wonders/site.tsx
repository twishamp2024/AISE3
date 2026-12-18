import type { ReactNode } from 'react';
import { PALETTE } from '@/art/palette';
import type { Rect } from '@/lib/geometry2d';
import type { Surface } from '@/systems/audio/footing';
import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import type { PlaceDefinition } from '@/systems/dimensions/place';
import { Factory } from '@/world/iron-district/Factory';
import { FLOOR, HALL, HALL_GROUND, shelterAt } from '@/world/iron-district/factoryLayout';
import { YARD_HEIGHT } from '@/world/iron-district/terrain';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Boundary } from '@/world/shared/Boundary';
import { Clouds } from '@/world/shared/Clouds';
import { DistantPeaks, type PeaksSpec } from '@/world/shared/DistantPeaks';
import { Ground } from '@/world/shared/Ground';
import { Motes } from '@/world/shared/Motes';
import { enclosingRidge, levelRect, type GroundPoint, type HeightAt, type TerrainSpec } from '@/world/shared/terrainMesh';
import { Water } from '@/world/shared/Water';

/*
 * Every Wonder is a place of its own, built around the same spot: the factory
 * lands where it stands in the Iron District, with its doors facing south. The
 * Wonder is south of it. Nothing else about a site is shared.
 */

/** Level ground in front of the loading doors, so nobody steps out into a hole. */
export const APRON: Rect = { minX: -5, maxX: 5, minZ: HALL_GROUND.maxZ - 0.5, maxZ: HALL_GROUND.maxZ + 6 };

/** Where the factory stands, with the apron. Wonders keep clear of this. */
export const LANDING: Rect = { ...HALL_GROUND, maxZ: APRON.maxZ };

/** Inside the factory by the loading doors, looking out. Where anyone who loses their place starts. */
export const INSIDE_THE_DOORS = {
  position: [HALL.x, YARD_HEIGHT + FLOOR + 0.05, HALL.z + 4] as const,
  heading: Math.PI,
};

export interface SiteSpec {
  atmosphere: Omit<AtmosphereSpec, 'shelter'>;
  /** How far indoors a point is, apart from inside the factory, such as in a tomb. */
  shelter?: (x: number, y: number, z: number) => number;
  /** The land before the factory's landing is levelled. */
  landscape: HeightAt;
  ground: (point: GroundPoint) => string;
  /** Explorers can walk this far from the middle. */
  radius: number;
  /** A ridge of land rising round the edge. On by default; off where the land falls away instead. */
  ridge?: number | false;
  size?: number;
  peaks?: PeaksSpec;
  clouds?: { light: string; shade: string } | null;
  water?: { level: number; color: string };
  motes?: { color: string; count: number };
}

/** The landscape with the factory's landing levelled into it, and a ridge at the edge. */
export function siteHeight(site: Pick<SiteSpec, 'landscape' | 'radius' | 'ridge'>): HeightAt {
  const ridge = site.ridge ?? 12;
  return (x, z) => {
    const land = site.landscape(x, z) + (ridge ? enclosingRidge(x, z, site.radius - 4, ridge) : 0);
    // Ease the land down to the landing gently, then flatten it under the factory.
    const eased = levelRect(land, x, z, LANDING, YARD_HEIGHT, 16);
    const landed = levelRect(eased, x, z, HALL_GROUND, YARD_HEIGHT, 3);
    return levelRect(landed, x, z, APRON, YARD_HEIGHT, 4);
  };
}

export function siteTerrain(site: SiteSpec, height: HeightAt): TerrainSpec {
  return { size: site.size ?? 170, height, color: site.ground };
}

/** The factory's shelter, and the site's own. */
export const shelterOf = (site: SiteSpec) => (x: number, y: number, z: number) =>
  Math.max(shelterAt(x - HALL.x, y - YARD_HEIGHT, z - HALL.z), site.shelter?.(x, y, z) ?? 0);

interface SiteWorldProps {
  site: SiteSpec;
  height: HeightAt;
  children: ReactNode;
}

/** The sky, the land and the factory. The Wonder and what surrounds it are the children. */
export function SiteWorld({ site, height, children }: SiteWorldProps) {
  const { atmosphere, peaks, clouds, water, motes, radius } = site;
  return (
    <>
      <Atmosphere spec={{ ...atmosphere, shelter: shelterOf(site) }} />
      {clouds !== null && <Clouds light={clouds?.light ?? PALETTE.cloud} shade={clouds?.shade ?? PALETTE.cloudShade} />}
      {peaks && <DistantPeaks spec={peaks} />}
      {motes && <Motes color={motes.color} count={motes.count} />}
      <Ground spec={siteTerrain(site, height)} />
      {water && <Water level={water.level} color={water.color} />}
      <Boundary radius={radius} />
      <Factory />
      {children}
    </>
  );
}

/** The definition `PlaceHost` loads. Sites have no portal: the factory is the way home. */
export function sitePlace(World: PlaceDefinition['World'], height: HeightAt, soundscape: SoundscapeSpec, waterLevel?: number): PlaceDefinition {
  return { World, portals: [], start: INSIDE_THE_DOORS, soundscape, height, waterLevel };
}

interface Sounds {
  /** How loud the wind is, 0 to about 0.3. */
  wind: number;
  /** Lower for a muffled valley, higher for a hissing coast. */
  pitch?: number;
  chords: number[][];
  calls?: SoundscapeSpec['calls'];
  outdoors: Surface;
  indoors?: Surface;
  /** Built ground the explorer can climb onto, such as a wall walk. */
  raised?: Surface;
  /** The rush of a sea or river below the wind. */
  surf?: number;
}

/** The atmosphere every Wonder shares the shape of: wind, a slow pad and a few calls. */
export function siteSounds(height: HeightAt, sounds: Sounds): SoundscapeSpec {
  const { wind, pitch = 700, chords, calls = [], outdoors, indoors = 'stone', raised = 'stone', surf = 0 } = sounds;
  return {
    air: [
      { noise: 'pink', filter: 'bandpass', frequency: pitch, q: 0.5, level: wind, gusts: { depth: 0.75, seconds: 18 } },
      { noise: 'brown', filter: 'lowpass', frequency: 260, level: wind * 0.45, gusts: { depth: 0.4, seconds: 30 } },
      ...(surf ? [{ noise: 'brown' as const, filter: 'lowpass' as const, frequency: 420, level: surf, gusts: { depth: 0.6, seconds: 7 } }] : []),
    ],
    pad: { chords, hold: 15, level: 0.04, brightness: 620 },
    calls: [{ voice: 'drip', every: [7, 18], level: 0.04, echo: 1, where: 'indoors' }, ...calls],
    footing: { outdoors, indoors, raised: { surface: raised, terrain: height } },
  };
}
