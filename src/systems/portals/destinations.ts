import { dimensions, type PlaceId } from '@/systems/dimensions/catalogue';

/**
 * What a portal offers. In the Nexus, each portal leads to its own dimension.
 * Elsewhere, it leads to all the others.
 */
export function destinationsFrom(place: PlaceId, leadsTo?: PlaceId): PlaceId[] {
  return leadsTo ? [leadsTo] : dimensions().map(({ id }) => id).filter((id) => id !== place);
}
