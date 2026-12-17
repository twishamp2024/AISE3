import { isPlaceId, type PlaceId } from '@/systems/dimensions/catalogue';
import type { Pose } from '@/systems/dimensions/place';
import type { BagContents } from '@/systems/inventory/bagStore';
import { isItemId } from '@/systems/inventory/equipment';
import type { JournalEntry } from '@/systems/journal/journalStore';

/** Raise this when the format changes. Saves from other versions are ignored. */
export const SAVE_VERSION = 2;

/**
 * Raise a place's number when it changes shape, so nobody resumes inside a new
 * wall. Explorers start again at its portal, and keep everything else.
 */
const PLACE_REVISIONS: Partial<Record<PlaceId, number>> = {
  'red-frontier': 1,
  'frozen-outpost': 1,
  'iron-district': 1,
  'unknown-planet': 1,
};

export const revisionOf = (place: PlaceId) => PLACE_REVISIONS[place] ?? 0;

export interface SaveData {
  version: typeof SAVE_VERSION;
  place: PlaceId;
  /** The shape of the place when this was saved. */
  revision: number;
  /** Null if the place has changed shape since. */
  pose: Pose | null;
  visited: PlaceId[];
  journal: JournalEntry[];
  bag: BagContents;
}

const isText = (value: unknown): value is string => typeof value === 'string';

function isEntry(value: unknown): value is JournalEntry {
  if (typeof value !== 'object' || value === null) return false;
  const { id, place, title, text } = value as Partial<Record<keyof JournalEntry, unknown>>;
  return isText(id) && isPlaceId(place) && isText(title) && Array.isArray(text) && text.every(isText);
}

/** Anything in use must also have been found. */
function readBag(value: unknown): BagContents {
  const { found, inUse } = (value ?? {}) as Partial<Record<keyof BagContents, unknown>>;
  const kept = Array.isArray(found) ? [...new Set(found.filter(isItemId))] : [];
  return { found: kept, inUse: Array.isArray(inUse) ? kept.filter((item) => inUse.includes(item)) : [] };
}

const isNumber = (value: unknown): value is number => Number.isFinite(value);

/** Checks stored data before trusting it. Returns null if anything is off. */
export function parseSave(value: unknown): SaveData | null {
  if (typeof value !== 'object' || value === null) return null;
  const { version, place, revision = 0, pose, visited, journal, bag } = value as Partial<Record<keyof SaveData, unknown>>;
  if (version !== SAVE_VERSION || !isPlaceId(place)) return null;
  if (typeof pose !== 'object' || pose === null) return null;

  const { position, heading } = pose as Partial<Record<keyof Pose, unknown>>;
  if (!Array.isArray(position) || position.length !== 3) return null;
  if (!position.every(isNumber) || !isNumber(heading)) return null;
  const [x, y, z] = position as [number, number, number];

  return {
    version,
    place,
    revision: revisionOf(place),
    pose: revision === revisionOf(place) ? { position: [x, y, z], heading } : null,
    visited: Array.isArray(visited) ? visited.filter(isPlaceId) : [],
    // Saves from before the journal or the bag existed simply have none.
    journal: Array.isArray(journal) ? journal.filter(isEntry) : [],
    bag: readBag(bag),
  };
}
