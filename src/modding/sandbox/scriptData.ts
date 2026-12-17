import { readValue, writeValue } from '@/systems/save/database';
import { isForgotten } from '@/systems/save/forgotten';
import { SCRIPT_LIMITS } from './runScript';

/** What a script has asked to keep. Apart from the mod's save, so that a script can never change that. */
export const scriptDataKey = (mod: string) => `mod-data:${mod}`;

const NOTHING = 'null';
const WAIT_MS = 1000;

/** As JSON text, which is also how it is stored. */
export async function readScriptData(mod: string): Promise<string> {
  try {
    const stored = await readValue(scriptDataKey(mod));
    if (typeof stored !== 'string' || stored.length > SCRIPT_LIMITS.message) return NOTHING;
    JSON.parse(stored);
    return stored;
  } catch {
    return NOTHING;
  }
}

/** Returns a function that stores the latest value, at most once a second. */
export function scriptDataWriter(mod: string): (json: string) => void {
  let latest: string | null = null;
  return (json) => {
    const waiting = latest !== null;
    latest = json;
    if (waiting) return;
    setTimeout(() => {
      const value = latest;
      latest = null;
      if (isForgotten(mod)) return;
      // Storage may be switched off. The script then simply starts afresh next time.
      writeValue(scriptDataKey(mod), value).catch(() => {});
    }, WAIT_MS);
  };
}
