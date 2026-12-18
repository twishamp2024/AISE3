import type { PlaceId } from '@/systems/dimensions/catalogue';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { gameEvents } from '@/systems/extensions/events';
import { useJournalStore } from '@/systems/journal/journalStore';
import { useInteractionStore, type Inspection } from './interactionStore';

/**
 * Opens a description, and writes it in the journal. `home` is the page it goes on, for
 * things that travel, such as the factory. Otherwise it is the place the explorer is in.
 */
export function inspect(id: string, inspection: Inspection, home?: PlaceId): void {
  const current = usePlaceStore.getState().current;
  const place = home ?? current;
  if (place) useJournalStore.getState().record({ id, place, title: inspection.title, text: inspection.text });
  useInteractionStore.getState().openInspection(inspection);
  if (current) gameEvents.emit('object:inspected', { id, place: current, title: inspection.title });
}
