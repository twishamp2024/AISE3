import { check, text, type Format, type Problem } from '../format';
import { MANIFEST_FILE, otherApi } from '../manifest';
import type { Mod } from '../modPackage';
import { parseInstalled, type InstalledMod } from './library';
import { planOrder } from './order';
import { openPackage, type ModFiles } from './package';

/** What a mod says about itself, as far as it can be read. */
export interface About {
  name: string;
  version: string | null;
  description: string | null;
  author: string | null;
}

export interface SurveyedMod {
  installed: InstalledMod;
  about: About;
  /** Null if its files cannot be used. */
  mod: Mod | null;
  /** Why it cannot start, written for players. Null if it can, or if it is switched off. */
  reason: string | null;
  /** Everything wrong with its files, written for its author. */
  problems: readonly Problem[];
}

export interface Survey {
  mods: SurveyedMod[];
  /** Those that can start, each after the ones it needs. */
  order: string[];
}

/** Looks at stored mods, and works out which can start, without starting any. */
export function survey(stored: readonly unknown[]): Survey {
  const mods: SurveyedMod[] = [];
  /** Why a mod that is installed will not start, to finish "which …". */
  const others = new Map<string, string>();
  for (const value of stored) {
    const installed = parseInstalled(value);
    if (!installed) {
      console.error('An installed mod is damaged, and was skipped.');
      continue;
    }
    const { id, files, enabled } = installed;
    const { value: manifest, about } = introduce(id, files);
    const opened = open(installed);
    const mod = opened.ok ? opened.value : null;
    const problems = opened.ok ? [] : opened.problems;
    if (!enabled) others.set(id, 'is switched off');
    else if (!mod) others.set(id, 'has something wrong with it');
    const reason = mod || !enabled ? null
      : otherApi(manifest) ? 'It was made for a different version of the game.' : 'Something is wrong with its files.';
    mods.push({ installed, about, mod, reason, problems });
  }

  const able = mods.flatMap(({ installed, mod }) => (installed.enabled && mod ? [mod.manifest] : []));
  const { order, blocked } = planOrder(able, others);
  return {
    mods: mods.map((each) => ({ ...each, reason: each.reason ?? blocked.get(each.installed.id) ?? null })),
    order,
  };
}

/** Says who a mod is even when the rest of it makes no sense. */
function introduce(id: string, files: ModFiles): { value: unknown; about: About } {
  let value: unknown = null;
  try {
    value = JSON.parse(files[MANIFEST_FILE]);
  } catch {
    // Reported when the mod is opened.
  }
  const told = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  const say = (format: Format<string>, field: string) => {
    const result = check(format, told[field], field);
    return result.ok ? result.value : null;
  };
  return {
    value,
    about: {
      name: say(text(50), 'name') ?? id, version: say(text(20), 'version'),
      description: say(text(300), 'description'), author: say(text(60), 'author'),
    },
  };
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
