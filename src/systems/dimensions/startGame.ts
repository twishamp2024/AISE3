import { startMods } from '@/systems/extensions/mods';
import { loadOfficialContent } from '@/systems/extensions/official';
import { useBagStore } from '@/systems/inventory/bagStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import { loadPhotos } from '@/systems/photography/photoLibrary';
import { combined } from '@/systems/save/modSave';
import type { Whereabouts } from '@/systems/save/saveData';
import { loadGame, loadModProgress } from '@/systems/save/saveGame';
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

async function firstToLoad([{ place: id, pose }, ...others]: readonly Pick<Whereabouts, 'place' | 'pose'>[]) {
  const arrival: Arrival = pose ? { by: 'resume', pose } : { by: 'start' };
  try {
    return { id, definition: await loadPlace(id), arrival };
  } catch (error) {
    if (!others.length) throw error;
    console.error(`"${id}" did not load, so the explorer starts elsewhere.`, error);
    return firstToLoad(others);
  }
}

let started = false;

/** Puts the explorer back where they left off, or in the Nexus. */
export async function startGame(): Promise<void> {
  if (started) return;
  started = true;

  const save = await loadGame();
  const { saves, away } = await loadModProgress(await startMods());
  // After the mods, because a photo of a world that is not here stays hidden.
  void loadPhotos();
  const requested = requestedPlace();
  if (!requested && save) useSessionStore.getState().setReturning(true);
  // In order of preference. A mod's world that fails must not keep anyone out of the game.
  const choices: Pick<Whereabouts, 'place' | 'pose'>[] = requested
    ? [{ place: requested, pose: null }]
    : save ? [...(away ? [away] : []), save] : [{ place: HOME, pose: null }];

  try {
    const [{ id, definition, arrival }] = await Promise.all([firstToLoad(choices), loadOfficialContent()]);
    if (save) {
      const { visited, journal, bag } = combined([save, ...saves]);
      usePlaceStore.getState().restoreVisited(visited);
      useJournalStore.getState().restore(journal);
      useBagStore.getState().restore(bag);
    }
    usePlaceStore.getState().enter(id, definition, arrival);
  } catch {
    useSessionStore.getState().setStopped('download');
  }
}
