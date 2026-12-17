import { places, type PlaceId } from '@/systems/dimensions/catalogue';
import type { JournalEntry } from './journalStore';

export interface JournalPage {
  place: PlaceId;
  entries: readonly JournalEntry[];
}

/**
 * One page for each world the explorer has been to, in the catalogue's order.
 * The Nexus and the test island only appear once they have something on them.
 */
export function journalPages(
  entries: readonly JournalEntry[], visited: readonly PlaceId[], photographed: readonly PlaceId[] = [],
): JournalPage[] {
  return places.all()
    .map(({ id: place, kind }) => ({ place, kind, entries: entries.filter((entry) => entry.place === place) }))
    .filter(
      ({ place, kind, entries: found }) =>
        found.length > 0 ||
        photographed.includes(place) ||
        (visited.includes(place) && (kind === 'dimension' || kind === 'beneath')),
    )
    .map(({ place, entries: found }) => ({ place, entries: found }));
}

/** Opens at the world you are in, or else where you last found something. */
export function openingPlace(
  pages: readonly JournalPage[], entries: readonly JournalEntry[], current: PlaceId | null,
): PlaceId | null {
  const has = (place: PlaceId | null | undefined) => pages.some((page) => page.place === place);
  if (has(current)) return current;
  const latest = entries.at(-1)?.place;
  return has(latest) ? latest! : (pages[0]?.place ?? null);
}
