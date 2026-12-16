import type { PortalPlacement } from '@/systems/dimensions/place';

/** What a foot lands on. */
export type Surface = 'grass' | 'sand' | 'snow' | 'ice' | 'stone' | 'wood' | 'gravel' | 'moss' | 'water';

/** What the ground of a place is made of. */
export interface Footing {
  outdoors: Surface;
  indoors?: Surface;
  /** Anything standing above the terrain, such as paving or a bridge. */
  raised?: { surface: Surface; terrain: (x: number, z: number) => number };
  /** Patches that differ, such as a frozen lake. */
  patch?: (x: number, y: number, z: number) => Surface | null;
}

interface Place {
  footing: Footing;
  portals: readonly PortalPlacement[];
  waterLevel?: number;
}

/** Terrain triangles stray from the exact height by less than this. */
const CLEARLY_ABOVE = 0.28;
/** Half the width of a portal's stone base. */
const PORTAL_BASE = 2.2;

/** Says what the explorer is standing on. `shelter` is how far indoors they are. */
export function surfaceAt(place: Place, x: number, y: number, z: number, shelter: number): Surface {
  const { footing: { outdoors, indoors, raised, patch }, portals, waterLevel } = place;
  if (waterLevel !== undefined && y < waterLevel - 0.05) return 'water';
  const onPortal = portals.some(({ position: [px, py, pz] }) =>
    y > py + 0.12 && Math.hypot(x - px, z - pz) < PORTAL_BASE,
  );
  if (onPortal) return 'stone';
  const patched = patch?.(x, y, z);
  if (patched) return patched;
  if (shelter > 0.2 && indoors) return indoors;
  return raised && y > raised.terrain(x, z) + CLEARLY_ABOVE ? raised.surface : outdoors;
}
