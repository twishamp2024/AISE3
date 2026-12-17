import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { readValues } from '@/systems/save/database';
import { useSessionStore } from '@/systems/session/sessionStore';
import { loadOfficialContent } from './official';
import { leave, risk, settle, stoppedSuddenly } from './safeStart';

/** Where installed mods are stored, one value each. */
export const MOD_PREFIX = 'mod:';

let starting: Promise<unknown> = Promise.resolve();

/** Settles once the installed mods have started, or failed to. */
export const modsStarted = () => starting;

/**
 * Starts whatever mods are installed, and returns the ids of those that run.
 * Never rejects. Without any mods, none of the modding code is downloaded.
 */
export function startMods(): Promise<string[]> {
  const result = start();
  starting = result;
  return result;
}

const switchedOn = (stored: unknown) => typeof stored === 'object' && stored !== null && 'enabled' in stored && stored.enabled === true;

/** Building a place is when a mod can freeze the game, as it may add to any of them. */
function watchOver(): void {
  risk();
  usePlaceStore.subscribe(({ ready }, before) => {
    if (ready && !before.ready) settle();
    else if (!ready && before.ready) risk();
  });
  if (typeof document === 'undefined') return;
  window.addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => document.hidden && leave());
}

/** Tells whoever looks at their mods that one of them went wrong. */
export function blame(mod: string | null, reason: string): void {
  if (mod === null) return;
  console.warn(`The mod "${mod}": ${reason}`);
  void import('@/modding/library/modStore').then(({ useModStore }) => useModStore.getState().warn(mod, reason)).catch(() => {});
}

async function start(): Promise<string[]> {
  try {
    const stored = await readValues(MOD_PREFIX);
    if (!stored.length) return [];
    if (stored.some(switchedOn)) {
      if (stoppedSuddenly()) {
        useSessionStore.setState({ modsPaused: true });
        return [];
      }
      watchOver();
    }
    // Mods may use the game's sounds, and must not take its ids.
    await loadOfficialContent();
    const { startInstalled } = await import('@/modding/library/loader');
    return await startInstalled(stored);
  } catch (error) {
    console.error('Mods could not be started.', error);
    return [];
  }
}
