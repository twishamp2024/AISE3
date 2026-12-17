import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { useBagStore } from '@/systems/inventory/bagStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import { playerState } from '@/systems/player/playerState';
import { useTravelStore } from '@/systems/portals/travelStore';
import { useSessionStore } from '@/systems/session/sessionStore';
import { readValue, writeValue } from './database';
import { parseSave, revisionOf, SAVE_VERSION, type SaveData } from './saveData';

const KEY = 'autosave';
const UNREADABLE_KEY = 'autosave.unreadable';
const INTERVAL_MS = 3000;

/** Private windows may refuse storage. The game then simply does not save. */
let available = true;

export async function loadGame(): Promise<SaveData | null> {
  try {
    const stored = await readValue(KEY);
    const save = parseSave(stored);
    // The next autosave replaces it, so put aside what could not be read.
    if (stored !== undefined && !save) await writeValue(UNREADABLE_KEY, stored);
    return save;
  } catch {
    available = false;
    return null;
  }
}

async function saveGame(): Promise<void> {
  const { current, ready, visited } = usePlaceStore.getState();
  const exploring = useSessionStore.getState().phase !== 'title';
  // Midway through a journey, or in mid-air, there is nowhere safe to resume.
  const settled = useTravelStore.getState().phase === 'idle' && playerState.grounded;
  if (!available || !current || !ready || !exploring || !settled) return;

  const { position, heading } = playerState;
  const { found, inUse } = useBagStore.getState();
  const data: SaveData = {
    version: SAVE_VERSION,
    place: current,
    revision: revisionOf(current),
    pose: { position: [position.x, position.y + 0.05, position.z], heading },
    visited: [...visited],
    journal: [...useJournalStore.getState().entries],
    bag: { found, inUse },
  };
  try {
    await writeValue(KEY, data);
  } catch {
    available = false;
  }
}

/** Saves every few seconds, and when the page is hidden or paused. */
export function startAutosave(): () => void {
  const save = () => void saveGame();
  const timer = window.setInterval(save, INTERVAL_MS);
  const onHide = () => {
    if (document.visibilityState === 'hidden') save();
  };
  document.addEventListener('visibilitychange', onHide);
  const unsubscribe = useSessionStore.subscribe((state, previous) => {
    if (state.phase === 'paused' && previous.phase !== 'paused') save();
  });
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onHide);
    unsubscribe();
  };
}
