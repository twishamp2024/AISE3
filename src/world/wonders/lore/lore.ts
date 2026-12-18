import type { PlaceId } from '@/systems/dimensions/catalogue';

/** How sure anyone can be of a story that is not documented history. */
export type Hearsay = 'Legend' | 'Rumour' | 'Uncertain' | 'Myth';

/**
 * How sure anyone can be of a space in a reconstruction. Documented: known from
 * the building itself or from excavation. Inferred: rebuilt from evidence and
 * reasoning. Legendary: from an old story, not evidence. Imagined: made up here,
 * in keeping with the place, where nothing else says what was there.
 */
export type Certainty = 'Documented' | 'Inferred' | 'Legendary' | 'Imagined';

/** One room, passage or feature an explorer can visit, and how much of it is known. */
export interface Space {
  id: string;
  name: string;
  certainty: Certainty;
  text: string;
}

/**
 * What the explorer reads at a Wonder. Facts are what historians and
 * archaeologists document. Everything else is labelled for what it is.
 */
export interface Lore {
  place: PlaceId;
  name: string;
  /** When, roughly, and by whom. */
  built: string;
  /** Standing, ruined or lost. */
  status: string;
  history: readonly string[];
  architecture: readonly string[];
  significance: readonly string[];
  hearsay: readonly { kind: Hearsay; text: string }[];
  /** For anything rebuilt here from descriptions: what the scene is based on, and what is guessed. */
  reconstruction?: string;
  /** The spaces the reconstruction lets the explorer into, each labelled for how certain it is. */
  spaces?: readonly Space[];
}

/** As written in the journal: every line says whether it is documented or not. */
export function journalText(lore: Lore): string[] {
  return [
    `${lore.built} ${lore.status}`,
    ...lore.history.map((line) => `History: ${line}`),
    ...lore.architecture.map((line) => `Architecture: ${line}`),
    ...lore.significance.map((line) => `Significance: ${line}`),
    ...lore.hearsay.map(({ kind, text }) => `${kind}, not documented fact: ${text}`),
    ...(lore.reconstruction ? [`About this reconstruction: ${lore.reconstruction}`] : []),
    ...(lore.spaces ?? []).map(spaceLine),
  ];
}

export const loreId = (lore: Lore) => `${lore.place}.history`;

/** A space as the journal and the panel write it, its certainty first. */
export const spaceLine = (space: Space) => `${space.name} (${space.certainty}): ${space.text}`;

export const spaceOf = (lore: Lore, id: string) => lore.spaces?.find((space) => space.id === id);
