import type { BufferGeometry } from 'three';
import { PALETTE } from '@/art/palette';
import type { TreeKind } from '@/world/shared/plantColliders';
import {
  broadleafGeometry, bushGeometry, cactusGeometry, flowerGeometry, giantCapGeometry, grassGeometry, palmGeometry,
  pineGeometry, rockGeometry,
} from '@/world/shared/plantGeometry';
import { PLANTS, type PlantName } from '../formats/world';

interface Plant {
  make: (...colors: string[]) => BufferGeometry;
  solid?: TreeKind | 'rock';
  castShadow?: boolean;
}

const MAKERS: Record<PlantName, Plant> = {
  pine: { make: pineGeometry, solid: 'pine' },
  broadleaf: { make: broadleafGeometry, solid: 'broadleaf' },
  palm: { make: palmGeometry, solid: 'palm' },
  cactus: { make: cactusGeometry, solid: 'rock' },
  'giant-cap': { make: (light, dark, stem) => giantCapGeometry({ light, dark, under: dark }, stem), solid: 'giantCap' },
  bush: { make: bushGeometry },
  rock: { make: rockGeometry, solid: 'rock' },
  grass: { make: (color) => grassGeometry(color), castShadow: false },
  flower: { make: (petal) => flowerGeometry(petal), castShadow: false },
};

export const isPlant = (name: string): name is PlantName => Object.hasOwn(PLANTS, name);

/** Colours that were left out come from the palette. */
export function plantFrom(name: PlantName, colors: readonly string[] = []) {
  const { make, ...rest } = MAKERS[name];
  const all = PLANTS[name].colors.map((standard, index) => colors[index] ?? PALETTE[standard]);
  return { ...rest, geometry: () => make(...all) };
}
