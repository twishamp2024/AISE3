import { loops, voices } from '@/systems/audio/sounds';
import { places } from '@/systems/dimensions/catalogue';
import { extensionHost } from '@/systems/extensions/extensionHost';
import { modOf } from '@/systems/extensions/ids';
import { items } from '@/systems/inventory/equipment';
import { useSessionStore } from '@/systems/session/sessionStore';
import { modExtension } from '../modExtension';
import type { Borrowed, Mod } from '../modPackage';
import { readScriptData } from '../sandbox/scriptData';
import { scriptServices } from '../sandbox/scriptServices';
import { satisfies } from '../version';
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
  const present = new Map(order.map((id) => [id, byId.get(id)!.mod!.manifest.version]));
  const optional: { id: string; world: string }[] = [];
  for (const id of order) {
    const { installed, about, mod: whole } = byId.get(id)!;
    if (!whole) continue;
    const mod = forThese(whole, present);
    const missing = [...mod.manifest.dependencies.keys()].find((each) => !running.includes(each));
    const reason = missing
      ? `It needs ${byId.get(missing)!.about.name}, which could not start.`
      : lacking(mod.borrowed) ?? (await start(installed, about, mod));
    if (reason) {
      fail(id, about, reason);
      continue;
    }
    running.push(id);
    optional.push(...mod.additions.filter(({ world }) => optionalOwner(mod, world)).map(({ world }) => ({ id, world })));
  }
  // Only known now, as a mod does not wait for those that are optional to it.
  for (const { id, world } of optional) {
    if (running.includes(modOf(world)!) && !places.has(world)) {
      useModStore.getState().warn(id, `It adds to the world "${world}", which does not exist.`);
    }
  }
  useSessionStore.setState({ modsFailed: useModStore.getState().mods.filter(({ state }) => state === 'failed').length });
  return running;
}

/** The mod that a world belongs to, if this one only adds to it when it is there. */
function optionalOwner({ manifest }: Mod, world: string): string | null {
  const other = modOf(world);
  return other !== null && manifest.optionalDependencies.has(other) ? other : null;
}

/** Leaves out what is meant for optional mods that are not there, or are the wrong version. */
function forThese(mod: Mod, present: ReadonlyMap<string, string>): Mod {
  const additions = mod.additions.filter(({ world }) => {
    const other = optionalOwner(mod, world);
    return other === null || satisfies(present.get(other) ?? '', mod.manifest.optionalDependencies.get(other)!);
  });
  return { ...mod, additions };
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
