import { DIMENSION_IDS, type DimensionId, type PlaceId } from '@/systems/dimensions/catalogue';

/**
 * What a portal offers. In the Nexus, each portal leads to its own dimension.
 * Elsewhere, it leads to the other four.
 */
export function destinationsFrom(place: PlaceId, leadsTo?: DimensionId): DimensionId[] {
  return leadsTo ? [leadsTo] : DIMENSION_IDS.filter((id) => id !== place);
}
