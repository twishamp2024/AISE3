import { isPlaceId, type PlaceId } from '@/systems/dimensions/catalogue';
import { modOf } from '@/systems/extensions/ids';
import type { BagContents } from '@/systems/inventory/bagStore';
import type { JournalEntry } from '@/systems/journal/journalStore';
import { isEntry, readBag } from './saveData';

/** What an explorer has found, whoever made it. */
export interface Progress {
  visited: readonly PlaceId[];
  journal: readonly JournalEntry[];
  bag: BagContents;
}

/** Raise this only when the format changes, and teach `parseModSave` to read the old one. */
export const MOD_SAVE_VERSION = 1;

export interface ModSave extends Progress {
  version: typeof MOD_SAVE_VERSION;
}

export const modSaveKey = (mod: string) => `mod-save:${mod}`;

/**
 * The part of an explorer's progress that belongs to one mod, or to the game
 * itself if `mod` is null. The main save must never mention a mod, so that
 * removing one cannot harm it.
 */
export function shareOf(mod: string | null, { visited, journal, bag }: Progress): Progress {
  const mine = (id: string) => modOf(id) === mod;
  return {
    visited: visited.filter(mine),
    // By its own id, because a mod can add things to one of the game's worlds.
    journal: journal.filter(({ id }) => mine(id)),
    bag: { found: bag.found.filter(mine), inUse: bag.inUse.filter(mine) },
  };
}

/** Puts the parts back together, the first one first. */
export const combined = (parts: readonly Progress[]): Progress => ({
  visited: parts.flatMap(({ visited }) => visited),
  journal: parts.flatMap(({ journal }) => journal),
  bag: { found: parts.flatMap(({ bag }) => bag.found), inUse: parts.flatMap(({ bag }) => bag.inUse) },
});

/** Checks a mod's save before trusting it. Returns null if it makes no sense. */
export function parseModSave(mod: string, value: unknown): ModSave | null {
  if (typeof value !== 'object' || value === null) return null;
  const { version, visited, journal, bag } = value as Partial<Record<keyof ModSave, unknown>>;
  if (version !== MOD_SAVE_VERSION) return null;
  return {
    version,
    ...shareOf(mod, {
      visited: Array.isArray(visited) ? visited.filter(isPlaceId) : [],
      journal: Array.isArray(journal) ? journal.filter(isEntry) : [],
      bag: readBag(bag),
    }),
  };
}
