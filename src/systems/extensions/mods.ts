import { readValues } from '@/systems/save/database';
import { loadOfficialContent } from './official';

/** Where installed mods are stored, one value each. */
export const MOD_PREFIX = 'mod:';

/**
 * Starts whatever mods are installed, and returns the ids of those that run.
 * Never rejects. Without any mods, none of the modding code is downloaded.
 */
export async function startMods(): Promise<string[]> {
  try {
    const stored = await readValues(MOD_PREFIX);
    if (!stored.length) return [];
    // Mods may use the game's sounds, and must not take its ids.
    await loadOfficialContent();
    const { startInstalled } = await import('@/modding/library/loader');
    return await startInstalled(stored);
  } catch (error) {
    console.error('Mods could not be started.', error);
    return [];
  }
}
