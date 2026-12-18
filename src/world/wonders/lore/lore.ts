import type { PlaceId } from '@/systems/dimensions/catalogue';

/** How sure anyone can be of a story that is not documented history. */
export type Hearsay = 'Legend' | 'Rumour' | 'Uncertain' | 'Myth';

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
  ];
}

export const loreId = (lore: Lore) => `${lore.place}.history`;
