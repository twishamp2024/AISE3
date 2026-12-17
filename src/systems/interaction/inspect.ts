import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { gameEvents } from '@/systems/extensions/events';
import { useJournalStore } from '@/systems/journal/journalStore';
import { useInteractionStore, type Inspection } from './interactionStore';

/** Opens a description, and writes it in the journal. */
export function inspect(id: string, inspection: Inspection): void {
  const place = usePlaceStore.getState().current;
  if (place) useJournalStore.getState().record({ id, place, title: inspection.title, text: inspection.text });
  useInteractionStore.getState().openInspection(inspection);
  if (place) gameEvents.emit('object:inspected', { id, place, title: inspection.title });
}
