/*
 * What the game knows about every place before loading it. The interface and
 * the portals use this, so keep it free of Three.js and of scenery code.
 */

export const DIMENSION_IDS = [
  'forgotten-ruins',
  'red-frontier',
  'frozen-outpost',
  'iron-district',
  'unknown-planet',
] as const;

export type DimensionId = (typeof DIMENSION_IDS)[number];

/** `glade` is the first prototype. It is a test area, with no portal to it. */
export type PlaceId = DimensionId | 'nexus' | 'glade';

export interface PlaceInfo {
  name: string;
  description: string;
  /** The colour of this place's portal energy. */
  accent: string;
}

export const CATALOGUE: Record<PlaceId, PlaceInfo> = {
  nexus: {
    name: 'The Nexus',
    description: 'A drifting platform where all five portals meet.',
    accent: '#8ff0dc',
  },
  'forgotten-ruins': {
    name: 'Forgotten Ruins',
    description: 'A temple the jungle has been slowly taking back.',
    accent: '#9be06f',
  },
  'red-frontier': {
    name: 'Red Frontier',
    description: 'Warm dust, tall mesas and an empty watchtower.',
    accent: '#ff8d5f',
  },
  'frozen-outpost': {
    name: 'Frozen Outpost',
    description: 'A research cabin beside a lake that never thaws.',
    accent: '#8fdcff',
  },
  'iron-district': {
    name: 'Iron District',
    description: 'A silent factory, and rails that lead nowhere now.',
    accent: '#ffcb5c',
  },
  'unknown-planet': {
    name: 'Unknown Planet',
    description: 'Strange plants under two moons, and one abandoned landing pod.',
    accent: '#d08bff',
  },
  glade: {
    name: 'The Glade',
    description: 'The prototype island, kept for testing.',
    accent: '#f7c46c',
  },
};

export const isPlaceId = (value: unknown): value is PlaceId =>
  typeof value === 'string' && Object.hasOwn(CATALOGUE, value);

export const isDimensionId = (value: PlaceId): value is DimensionId =>
  (DIMENSION_IDS as readonly PlaceId[]).includes(value);
