import { isClimbing } from '@/systems/climbing/climbState';
import { HOME } from '@/systems/dimensions/catalogue';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { modOf } from '@/systems/extensions/ids';
import { useBagStore } from '@/systems/inventory/bagStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import { playerState } from '@/systems/player/playerState';
import { useTravelStore } from '@/systems/portals/travelStore';
import { standingBeside } from '@/systems/resting/rester';
import { useSessionStore } from '@/systems/session/sessionStore';
import { isRiding } from '@/systems/vehicles/vehicleStore';
import { readValue, writeValue } from './database';
import { isForgotten } from './forgotten';
import { MOD_SAVE_VERSION, modSaveKey, parseModSave, shareOf, type ModSave, type Progress } from './modSave';
import { parseSave, parseWhereabouts, revisionOf, SAVE_VERSION, type SaveData, type Whereabouts } from './saveData';

const KEY = 'autosave';
const UNREADABLE_KEY = 'autosave.unreadable';
/** Where the explorer stands, while that is in a mod's world. Otherwise null. */
const AWAY_KEY = 'mod-whereabouts';
const INTERVAL_MS = 3000;

/** No place has this revision, so nobody resumes at the position saved with it. */
const NO_REVISION = -1;

/** Private windows may refuse storage. The game then simply does not save. */
let available = true;
/** The last known spot in one of the game's own places, for the main save. */
let home: Pick<SaveData, 'place' | 'revision' | 'pose'> = {
  place: HOME, revision: NO_REVISION, pose: { position: [0, 0, 0], heading: 0 },
};
let away = false;
/** What was last stored for each mod. One whose save was never read is never written. */
const modSaves = new Map<string, string>();

export async function loadGame(): Promise<SaveData | null> {
  try {
    const stored = await readValue(KEY);
    const save = parseSave(stored);
    // The next autosave replaces it, so put aside what could not be read.
    if (stored !== undefined && !save) await writeValue(UNREADABLE_KEY, stored);
    if (save) {
      const { place, revision, pose } = save;
      home = pose ? { place, revision, pose } : { place, revision: NO_REVISION, pose: { position: [0, 0, 0], heading: 0 } };
    }
    return save;
  } catch {
    available = false;
    return null;
  }
}

/** What was found in mods, and where the explorer is if that is inside one. */
export interface ModProgress {
  saves: readonly Progress[];
  away: Whereabouts | null;
}

/** Call once the mods have started. Never rejects. */
export async function loadModProgress(mods: readonly string[]): Promise<ModProgress> {
  const saves: Progress[] = [];
  for (const mod of mods) {
    try {
      const stored = await readValue(modSaveKey(mod));
      const save = parseModSave(mod, stored);
      if (stored !== undefined && !save) await writeValue(`mod-unreadable:${mod}`, stored);
      modSaves.set(mod, JSON.stringify(save));
      if (save) saves.push(save);
    } catch (error) {
      console.error(`The progress saved for the mod "${mod}" could not be read.`, error);
    }
  }
  let whereabouts: Whereabouts | null = null;
  try {
    const stored = await readValue(AWAY_KEY);
    away = stored !== undefined && stored !== null;
    whereabouts = parseWhereabouts(stored);
  } catch {
    // Then the main save says where to begin.
  }
  return { saves, away: whereabouts };
}

async function saveGame(): Promise<void> {
  const { current, ready, visited } = usePlaceStore.getState();
  const exploring = useSessionStore.getState().phase !== 'title';
  // Midway through a journey, on a rope, on a ride or in mid-air, there is nowhere safe to resume.
  const settled = useTravelStore.getState().phase === 'idle' && !isClimbing() && !isRiding() && playerState.grounded;
  if (!available || !current || !ready || !exploring || !settled) return;

  const { position, heading } = playerState;
  // Nobody should wake up inside a bunk, so a rest is saved as standing beside it.
  const pose = standingBeside() ?? { position: [position.x, position.y, position.z], heading };
  const [x, y, z] = pose.position;
  const here = {
    place: current,
    revision: revisionOf(current),
    pose: { position: [x, y + 0.05, z] as [number, number, number], heading: pose.heading },
  };
  const abroad = modOf(current) !== null;
  if (!abroad) home = here;

  const { found, inUse } = useBagStore.getState();
  const progress: Progress = { visited, journal: useJournalStore.getState().entries, bag: { found, inUse } };
  const own = shareOf(null, progress);
  const data: SaveData = {
    version: SAVE_VERSION, ...home, visited: [...own.visited], journal: [...own.journal], bag: own.bag,
  };
  try {
    await writeValue(KEY, data);
    if (abroad || away) await writeValue(AWAY_KEY, abroad ? here : null);
    away = abroad;
    for (const [mod, last] of modSaves) {
      if (isForgotten(mod)) continue;
      const save: ModSave = { version: MOD_SAVE_VERSION, ...shareOf(mod, progress) };
      const text = JSON.stringify(save);
      if (text === last) continue;
      await writeValue(modSaveKey(mod), save);
      modSaves.set(mod, text);
    }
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
