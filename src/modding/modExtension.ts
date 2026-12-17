import type { PlaceDefinition } from '@/systems/dimensions/place';
import type { Extension } from '@/systems/extensions/extension';
import type { Mod } from './modPackage';
import type { ScriptServices } from './sandbox/runScript';
import { limitContext, limitPlaces, modded, PERMISSIONS, type Permission } from './permissions';

/** After everything that comes with the game. */
const ORDER = 1000;

/**
 * Makes a mod into an extension, so it starts, fails and stops just as the
 * game's own content does. A script is never run here. It goes to the sandbox,
 * and only if the mod may have one and `services` are given.
 */
export function modExtension(mod: Mod, granted: readonly Permission[], services?: ScriptServices): Extension {
  const { id, name, version, permissions } = mod.manifest;
  return {
    manifest: { id, name, version },
    activate: (context) => {
      const refused = permissions.filter((permission) => !granted.includes(permission));
      if (refused.length) {
        throw new Error(`It needs your permission to: ${refused.map((each) => PERMISSIONS[each].title.toLowerCase()).join(', ')}.`);
      }
      const places = limitPlaces(context, granted);
      for (const world of mod.worlds) {
        const { name: title, description, accent, revision } = world;
        const place = modded(id, world.id);
        let made: PlaceDefinition | undefined;
        places.register({
          id: place, kind: 'dimension', order: ORDER, name: title, description, accent, revision,
          // Planned on the first visit. If it fails, the portal says so and stays open to try again.
          load: async () => {
            const { worldFrom } = await import('./builders/world');
            return { default: (made ??= worldFrom(place, world)) };
          },
        });
      }
    },
    content: async () => {
      const [{ registerContent }, { runScript }] = await Promise.all([import('./builders/content'), import('./sandbox/runScript')]);
      return {
        default: (context) => {
          registerContent(mod, limitContext(context, granted));
          if (services && mod.script !== undefined && granted.includes('script')) {
            context.onShutdown(runScript(mod, context.events, services));
          }
        },
      };
    },
  };
}
