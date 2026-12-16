import { isPlaceId, type PlaceId } from '@/systems/dimensions/catalogue';
import type { Pose } from '@/systems/dimensions/place';

/**
 * Raise this when places change shape, so nobody resumes inside a new wall.
 * Saves from other versions are ignored.
 */
export const SAVE_VERSION = 2;

export interface SaveData {
  version: typeof SAVE_VERSION;
  place: PlaceId;
  pose: Pose;
  visited: PlaceId[];
}

const isNumber = (value: unknown): value is number => Number.isFinite(value);

/** Checks stored data before trusting it. Returns null if anything is off. */
export function parseSave(value: unknown): SaveData | null {
  if (typeof value !== 'object' || value === null) return null;
  const { version, place, pose, visited } = value as Partial<Record<keyof SaveData, unknown>>;
  if (version !== SAVE_VERSION || !isPlaceId(place)) return null;
  if (typeof pose !== 'object' || pose === null) return null;

  const { position, heading } = pose as Partial<Record<keyof Pose, unknown>>;
  if (!Array.isArray(position) || position.length !== 3) return null;
  if (!position.every(isNumber) || !isNumber(heading)) return null;
  const [x, y, z] = position as [number, number, number];

  return {
    version,
    place,
    pose: { position: [x, y, z], heading },
    visited: Array.isArray(visited) ? visited.filter(isPlaceId) : [],
  };
}
