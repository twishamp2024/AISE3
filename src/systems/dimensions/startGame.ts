import { loadOfficialContent } from '@/systems/extensions/official';
import { useBagStore } from '@/systems/inventory/bagStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import { loadPhotos } from '@/systems/photography/photoLibrary';
import { loadGame } from '@/systems/save/saveGame';
import { useSessionStore } from '@/systems/session/sessionStore';
import { HOME, isPlaceId, type PlaceId } from './catalogue';
import { loadPlace } from './loadPlace';
import type { Arrival } from './place';
import { usePlaceStore } from './placeStore';

/** Development only: `?place=glade` opens a place directly. */
function requestedPlace(): PlaceId | null {
  if (!import.meta.env.DEV) return null;
  const id = new URLSearchParams(window.location.search).get('place');
  return isPlaceId(id) ? id : null;
}

let started = false;

/** Puts the explorer back where they left off, or in the Nexus. */
export async function startGame(): Promise<void> {
  if (started) return;
  started = true;

  void loadPhotos();
  const save = await loadGame();
  const requested = requestedPlace();
  let id: PlaceId = HOME;
  let arrival: Arrival = { by: 'start' };
  if (requested) {
    id = requested;
  } else if (save) {
    id = save.place;
    if (save.pose) arrival = { by: 'resume', pose: save.pose };
    useSessionStore.getState().setReturning(true);
  }

  try {
    const [definition] = await Promise.all([loadPlace(id), loadOfficialContent()]);
    if (save) {
      usePlaceStore.getState().restoreVisited(save.visited);
      useJournalStore.getState().restore(save.journal);
      useBagStore.getState().restore(save.bag);
    }
    usePlaceStore.getState().enter(id, definition, arrival);
  } catch {
    useSessionStore.getState().setStartFailed(true);
  }
}
