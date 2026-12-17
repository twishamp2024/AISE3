import type { Extension } from './extension';
import { extensionHost } from './extensionHost';

/**
 * Everything that comes with the game. A new `src/world/<id>/extension.ts` is
 * found by itself. These files load before the title screen, so they must not
 * import Three.js or scenery.
 */
const OFFICIAL = import.meta.glob<Extension>('@/world/*/extension.ts', { eager: true, import: 'default' });

/** Call once, before anything reads a registry. */
export function activateOfficialExtensions(): void {
  for (const [file, extension] of Object.entries(OFFICIAL)) {
    const status = extensionHost.activate(extension);
    if (status.state === 'failed') console.error(`${file} could not start. ${status.reason}`);
  }
}
