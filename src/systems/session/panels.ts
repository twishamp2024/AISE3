import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { useBagStore } from '@/systems/inventory/bagStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import { useTravelStore } from '@/systems/portals/travelStore';
import { captureMouse, releaseMouse } from './pointerLock';

/** Closes whichever panel is open and hands the mouse back to the game. */
export function closePanel(): void {
  if (useTravelStore.getState().phase === 'choosing') useTravelStore.getState().close();
  useInteractionStore.getState().closeInspection();
  useJournalStore.getState().setOpen(false);
  useBagStore.getState().setOpen(false);
  captureMouse();
}

/** Opens the journal and frees the mouse to use it. */
export function openJournal(): void {
  useInteractionStore.getState().setFocus(null);
  useJournalStore.getState().setOpen(true);
  releaseMouse();
}

/** Opens the bag and frees the mouse to use it. */
export function openBag(): void {
  useInteractionStore.getState().setFocus(null);
  useBagStore.getState().setOpen(true);
  releaseMouse();
}
