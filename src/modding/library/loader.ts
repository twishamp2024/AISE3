import { loops, voices } from '@/systems/audio/sounds';
import { places } from '@/systems/dimensions/catalogue';
import { extensionHost } from '@/systems/extensions/extensionHost';
import { items } from '@/systems/inventory/equipment';
import { useSessionStore } from '@/systems/session/sessionStore';
import { modExtension } from '../modExtension';
import type { Borrowed, Mod } from '../modPackage';
import { readScriptData } from '../sandbox/scriptData';
import { scriptServices } from '../sandbox/scriptServices';
import type { InstalledMod } from './library';
import { useModStore } from './modStore';
import { survey, type About } from './survey';

const REGISTRIES = { voice: voices, loop: loops, item: items, world: places };

/**
 * Starts stored mods, each after the ones it depends on, and returns the ids of
 * those that run. A mod that cannot start is reported and left out completely.
 * Only the mods that need it are affected.
 */
export async function startInstalled(stored: readonly unknown[]): Promise<string[]> {
  const { mods, order } = survey(stored);
  useModStore.setState({ atStart: mods.map(({ installed }) => installed) });
  for (const { installed, about, reason, problems } of mods) {
    if (!installed.enabled) useModStore.getState().set({ id: installed.id, ...about, state: 'off', reason: null, problems });
    else if (reason) fail(installed.id, about, reason, problems);
  }

  const byId = new Map(mods.map((each) => [each.installed.id, each]));
  const running: string[] = [];
  for (const id of order) {
    const { installed, about, mod } = byId.get(id)!;
    if (!mod) continue;
    const missing = [...mod.manifest.dependencies.keys()].find((each) => !running.includes(each));
    const reason = missing
      ? `It needs ${byId.get(missing)!.about.name}, which could not start.`
      : lacking(mod.borrowed) ?? (await start(installed, about, mod));
    if (reason) {
      fail(id, about, reason);
      continue;
    }
    running.push(id);
  }
  useSessionStore.setState({ modsFailed: useModStore.getState().mods.filter(({ state }) => state === 'failed').length });
  return running;
}

/** Dependencies run by now, so whatever this mod uses from them must be there. */
function lacking(borrowed: readonly Borrowed[]): string | null {
  const gone = borrowed.find(({ kind, id }) => !REGISTRIES[kind].has(id));
  return gone ? `It uses the ${gone.kind} "${gone.id}", which does not exist.` : null;
}

/** Returns what went wrong, or null. Afterwards a mod runs whole or not at all. */
async function start({ id, granted }: InstalledMod, about: About, mod: Mod): Promise<string | null> {
  useModStore.getState().set({ id, ...about, state: 'running', reason: null, problems: [] });
  const services = mod.script === undefined ? undefined : scriptServices(id, mod.manifest.name, await readScriptData(id));
  const started = extensionHost.activate(modExtension(mod, granted, services));
  if (started.state === 'failed') return started.reason;
  const content = await extensionHost.loadContent(id);
  if (content.state === 'active') return null;
  extensionHost.deactivate(id);
  return content.reason;
}

function fail(id: string, about: About, reason: string, problems: readonly { where: string; message: string }[] = []): void {
  useModStore.getState().set({ id, ...about, state: 'failed', reason, problems });
  console.warn(`The mod "${id}" did not start. ${reason}`, ...problems.map(({ where, message }) => `\n${where}: ${message}`));
}
