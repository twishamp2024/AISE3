import type { ComponentType } from 'react';
import { Registry, type Registrable } from '@/systems/extensions/registry';
import type { PlaceId } from './catalogue';
import type { PlaceDefinition } from './place';

/** Things that one extension adds to a place that belongs to another. */
export interface Addition extends Registrable {
  place: PlaceId;
  /** Drawn inside the place, for as long as the explorer is there. */
  Things: ComponentType<{ definition: PlaceDefinition }>;
}

export const additions = new Registry<Addition>('addition');

export const additionsTo = (place: PlaceId) => additions.all().filter((addition) => addition.place === place);
