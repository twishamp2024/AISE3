import { places, type PlaceId } from './catalogue';
import type { PlaceDefinition } from './place';

/** Rejects if the download fails. The browser caches successful modules. */
export const loadPlace = async (id: PlaceId): Promise<PlaceDefinition> =>
  (await places.get(id).load()).default;
