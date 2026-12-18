import { Registry, type Registrable } from '@/systems/extensions/registry';
import type { PlaceDefinition } from './place';

/*
 * What the game knows about every place before loading it. The interface and
 * the portals use this, so keep it free of Three.js and of scenery code.
 */

/** Any registered place. Check ids from outside the game with `isPlaceId`. */
export type PlaceId = string;

export interface PlaceInfo {
  name: string;
  description: string;
  /** The colour of this place's portal energy. */
  accent: string;
}

/** What an extension supplies to add a place. */
export interface PlaceRegistration extends PlaceInfo, Registrable {
  /**
   * - `hub`: the Nexus.
   * - `dimension`: a world that portals lead to.
   * - `beneath`: a world reached on foot through another. No portal offers it.
   * - `site`: a place the factory in the Iron District travels to. No portal offers it.
   * - `test`: reachable only by address, in development.
   */
  kind: 'hub' | 'dimension' | 'beneath' | 'site' | 'test';
  /**
   * Raise this when the place changes shape, so nobody resumes inside a new
   * wall. Explorers start again at its portal, and keep everything else.
   */
  revision?: number;
  /** Each place is its own download, fetched the first time it is needed. */
  load: () => Promise<{ default: PlaceDefinition }>;
}

export const places = new Registry<PlaceRegistration>('place');

/** Where a new game begins, and where explorers go if their world is missing. */
export const HOME: PlaceId = 'nexus';

/**
 * The five worlds the gates were built for, clockwise from north. The ring of
 * portals and every carving of it show these five, whatever else is added.
 */
export const RING_WORLDS = [
  'forgotten-ruins',
  'red-frontier',
  'frozen-outpost',
  'iron-district',
  'unknown-planet',
] as const;

export type RingWorld = (typeof RING_WORLDS)[number];

export const placeInfo = (id: PlaceId): PlaceInfo => places.get(id);

export const isPlaceId = (value: unknown): value is PlaceId =>
  typeof value === 'string' && places.has(value);

/** Every world that portals can lead to. */
export const dimensions = () => places.all().filter(({ kind }) => kind === 'dimension');
