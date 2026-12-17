import { MOD_PREFIX, modsStarted } from '@/systems/extensions/mods';
import { isOfficial, loadOfficialContent } from '@/systems/extensions/official';
import { readValues } from '@/systems/save/database';
import type { Result } from '../format';
import type { Mod } from '../modPackage';
import type { Permission } from '../permissions';
import { parseInstalled, type InstalledMod } from './library';
import type { ModState } from './modStore';
import { openPackage, type ModFiles } from './package';
import { survey, type Survey, type SurveyedMod } from './survey';

/** Everything the Mod Manager needs to know, apart from how it looks. */

/** Every installed mod, and what would happen if the game started now. */
export async function listMods(): Promise<Survey> {
  await Promise.all([loadOfficialContent(), modsStarted()]);
  return survey(await readValues(MOD_PREFIX));
}

/** A mod that could be installed, for the player to decide about. */
export interface Candidate {
  files: ModFiles;
  mod: Mod;
  /** The version that is installed already, and would be replaced. */
  replaces: { version: string | null } | null;
  /** What it asks for that the installed version was not given. */
  added: readonly Permission[];
  /** Why it would not start yet, such as another mod that is missing. */
  reason: string | null;
}

/** Looks at a mod the player has chosen. Nothing is stored or started. */
export async function examine(files: ModFiles): Promise<Result<Candidate>> {
  await loadOfficialContent();
  const opened = openPackage(files);
  if (!opened.ok) return opened;
  const mod = opened.value;
  const { id, permissions } = mod.manifest;
  if (isOfficial(id)) {
    return { ok: false, problems: [{ where: 'mod.json.id', message: `"${id}" is a name the game uses itself. Choose another.` }] };
  }
  const stored = await readValues(MOD_PREFIX);
  const others = stored.filter((value) => parseInstalled(value)?.id !== id);
  const old = stored.map(parseInstalled).find((each) => each?.id === id);
  const { mods } = survey([...others, { id, files, enabled: true, granted: permissions } satisfies InstalledMod]);
  return {
    ok: true,
    value: {
      files, mod,
      replaces: old ? { version: survey([old]).mods[0].about.version } : null,
      added: old ? permissions.filter((name) => !old.granted.includes(name)) : [],
      reason: mods.find(({ installed }) => installed.id === id)!.reason,
    },
  };
}

const same = (a: InstalledMod, b: InstalledMod | undefined) =>
  b !== undefined && a.enabled === b.enabled && a.granted.join() === b.granted.join()
  && Object.keys(a.files).length === Object.keys(b.files).length
  && Object.entries(a.files).every(([path, text]) => b.files[path] === text);

/** Ids of the mods that differ from when the game started. The game must restart to notice. */
export function changedSince(atStart: readonly InstalledMod[], now: readonly InstalledMod[]): Set<string> {
  // A mod that was off, and then was changed or removed, makes no difference to the game.
  const before = new Map(atStart.map((mod) => [mod.id, mod]));
  const after = new Map(now.map((mod) => [mod.id, mod]));
  return new Set([...before.keys(), ...after.keys()].filter((id) => {
    const [was, is] = [before.get(id), after.get(id)];
    return (was?.enabled || is?.enabled) && !(is && same(is, was));
  }));
}

export interface Status {
  tone: 'on' | 'off' | 'waiting' | 'wrong';
  text: string;
}

/** One line that says how a mod is doing, and what to do about it. */
export function statusOf({ installed, reason }: SurveyedMod, running: ModState | undefined, changed: ReadonlySet<string>): Status {
  const on = running?.state === 'running';
  if (!installed.enabled) return on ? { tone: 'waiting', text: 'On until you restart the game.' } : { tone: 'off', text: 'Off.' };
  if (reason) return { tone: 'wrong', text: `${on ? 'It will not start next time.' : 'It cannot start.'} ${reason}` };
  if (changed.has(installed.id)) {
    return { tone: 'waiting', text: on ? 'The version you added starts when you restart the game.' : 'Starts when you restart the game.' };
  }
  if (running?.state === 'failed') {
    return changed.size
      ? { tone: 'waiting', text: 'It did not start this time. Restart the game to try again.' }
      : { tone: 'wrong', text: `It did not start. ${running.reason ?? ''}`.trim() };
  }
  if (running?.reason) return { tone: 'wrong', text: `On, but something went wrong. ${running.reason}` };
  return { tone: 'on', text: 'On.' };
}
