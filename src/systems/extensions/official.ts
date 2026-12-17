import type { Extension } from './extension';
import { extensionHost } from './extensionHost';

/**
 * Everything that comes with the game. A new `src/world/<id>/extension.ts` is
 * found by itself. These files load before the title screen, so they must not
 * import Three.js or scenery.
 */
const OFFICIAL = import.meta.glob<Extension>(['@/base/extension.ts', '@/world/*/extension.ts'], {
  eager: true, import: 'default',
});

const IDS = new Set(Object.values(OFFICIAL).map(({ manifest }) => manifest.id));

/** Whether something with this id comes with the game. */
export const isOfficial = (id: string) => IDS.has(id);

/** Call once, before anything reads a registry. */
export function activateOfficialExtensions(): void {
  for (const [file, extension] of Object.entries(OFFICIAL)) {
    const status = extensionHost.activate(extension);
    if (status.state === 'failed') console.error(`${file} could not start. ${status.reason}`);
  }
}

let loading: Promise<void> | null = null;

/** Downloads models, sounds and items. Never rejects, and is safe to call again. */
export function loadOfficialContent(): Promise<void> {
  loading ??= Promise.all(
    Object.entries(OFFICIAL).map(async ([file, { manifest }]) => {
      const status = await extensionHost.loadContent(manifest.id);
      if (status.state === 'failed') console.error(`The content of ${file} did not load. ${status.reason}`);
    }),
  ).then(() => {});
  return loading;
}
