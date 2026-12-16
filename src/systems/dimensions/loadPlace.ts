import type { PlaceId } from './catalogue';
import type { PlaceDefinition } from './place';

type PlaceModule = { default: PlaceDefinition };

/** Each place is its own download, fetched the first time it is needed. */
const MODULES: Record<PlaceId, () => Promise<PlaceModule>> = {
  nexus: () => import('@/world/nexus'),
  'forgotten-ruins': () => import('@/world/forgotten-ruins'),
  'red-frontier': () => import('@/world/red-frontier'),
  'frozen-outpost': () => import('@/world/frozen-outpost'),
  'iron-district': () => import('@/world/iron-district'),
  'unknown-planet': () => import('@/world/unknown-planet'),
  glade: () => import('@/world/glade'),
};

/** Rejects if the download fails. The browser caches successful modules. */
export const loadPlace = async (id: PlaceId): Promise<PlaceDefinition> =>
  (await MODULES[id]()).default;
