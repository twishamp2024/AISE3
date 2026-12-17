import { loops, voices } from '@/systems/audio/sounds';
import { places } from '@/systems/dimensions/catalogue';
import { extensionHost } from '@/systems/extensions/extensionHost';
import { items } from '@/systems/inventory/equipment';
import { modExtension } from '../modExtension';
import type { Borrowed, Mod } from '../modPackage';
import { readScriptData } from '../sandbox/scriptData';
import { scriptServices } from '../sandbox/scriptServices';
import { parseInstalled, type InstalledMod } from './library';
import { useModStore } from './modStore';
import { planOrder } from './order';
import { openPackage } from './package';

const REGISTRIES = { voice: voices, loop: loops, item: items, world: places };

interface Ready {
  installed: InstalledMod;
  mod: Mod;
}

/**
 * Starts stored mods, each after the ones it depends on, and returns the ids of
 * those that run. A mod that cannot start is reported and left out completely.
 * Only the mods that need it are affected.
 */
export async function startInstalled(stored: readonly unknown[]): Promise<string[]> {
  const ready = new Map<string, Ready>();
  /** Why a mod that is installed will not start, to finish "which …". */
  const others = new Map<string, string>();

  for (const value of stored) {
    const installed = parseInstalled(value);
    if (!installed) {
      console.error('An installed mod is damaged, and was skipped.');
      continue;
    }
    const { id, enabled } = installed;
    const opened = open(installed);
    if (!opened.ok) {
      others.set(id, 'has something wrong with it');
      fail(id, null, 'Something is wrong with its files.', opened.problems);
    } else if (!enabled) {
      const { name, version } = opened.value.manifest;
      others.set(id, 'is switched off');
      useModStore.getState().set({ id, name, version, state: 'off', reason: null, problems: [] });
    } else ready.set(id, { installed, mod: opened.value });
  }

  const { order, blocked } = planOrder([...ready.values()].map(({ mod }) => mod.manifest), others);
  for (const [id, reason] of blocked) fail(id, ready.get(id)!.mod, reason);

  const running: string[] = [];
  for (const id of order) {
    const { installed, mod } = ready.get(id)!;
    const missing = [...mod.manifest.dependencies.keys()].find((each) => !running.includes(each));
    const reason = missing
      ? `It needs ${ready.get(missing)!.mod.manifest.name}, which could not start.`
      : lacking(mod.borrowed) ?? (await start(installed, mod));
    if (reason) {
      fail(id, mod, reason);
      continue;
    }
    running.push(id);
  }
  return running;
}

function open(installed: InstalledMod): ReturnType<typeof openPackage> {
  try {
    const opened = openPackage(installed.files);
    if (!opened.ok || opened.value.manifest.id === installed.id) return opened;
    return { ok: false, problems: [{ where: 'mod.json.id', message: `must be "${installed.id}", the id it was installed with.` }] };
  } catch (error) {
    return { ok: false, problems: [{ where: 'The mod', message: `could not be read. ${String(error)}` }] };
  }
}

/** Dependencies run by now, so whatever this mod uses from them must be there. */
function lacking(borrowed: readonly Borrowed[]): string | null {
  const gone = borrowed.find(({ kind, id }) => !REGISTRIES[kind].has(id));
  return gone ? `It uses the ${gone.kind} "${gone.id}", which does not exist.` : null;
}

/** Returns what went wrong, or null. Afterwards a mod runs whole or not at all. */
async function start({ id, granted }: InstalledMod, mod: Mod): Promise<string | null> {
  useModStore.getState().set({ ...about(id, mod), state: 'running', reason: null, problems: [] });
  const services = mod.script === undefined ? undefined : scriptServices(id, mod.manifest.name, await readScriptData(id));
  const started = extensionHost.activate(modExtension(mod, granted, services));
  if (started.state === 'failed') return started.reason;
  const content = await extensionHost.loadContent(id);
  if (content.state === 'active') return null;
  extensionHost.deactivate(id);
  return content.reason;
}

const about = (id: string, mod: Mod | null) => ({
  id, name: mod?.manifest.name ?? id, version: mod?.manifest.version ?? null,
});

function fail(id: string, mod: Mod | null, reason: string, problems: readonly { where: string; message: string }[] = []): void {
  useModStore.getState().set({ ...about(id, mod), state: 'failed', reason, problems });
  console.warn(`The mod "${id}" did not start. ${reason}`, ...problems.map(({ where, message }) => `\n${where}: ${message}`));
}
