import { MOD_PREFIX } from '@/systems/extensions/mods';
import { loadOfficialContent } from '@/systems/extensions/official';
import { deleteValue, readValue, writeValue } from '@/systems/save/database';
import { stopSaving } from '@/systems/save/forgotten';
import { modSaveKey } from '@/systems/save/modSave';
import type { Result } from '../format';
import { localName } from '../manifest';
import type { Mod } from '../modPackage';
import { PERMISSION_NAMES, type Permission } from '../permissions';
import { scriptDataKey } from '../sandbox/scriptData';
import { openPackage, type ModFiles } from './package';

/*
 * The mods in this browser. Every change here takes effect the next time the
 * game starts, so nothing is ever pulled out from under an explorer.
 */

export interface InstalledMod {
  id: string;
  files: ModFiles;
  enabled: boolean;
  /** What the player has agreed to. */
  granted: Permission[];
}

const keyOf = (id: string) => MOD_PREFIX + id;

/** Checks a stored mod before trusting it. Files that make no sense are dropped, so that it can still be seen and removed. */
export function parseInstalled(value: unknown): InstalledMod | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, files, enabled, granted } = value as Partial<Record<keyof InstalledMod, unknown>>;
  let named = true;
  localName.read(id, '', () => (named = false));
  if (!named) return null;
  const readable = typeof files === 'object' && files !== null && Object.values(files).every((text) => typeof text === 'string');
  return {
    id: id as string,
    files: readable ? (files as ModFiles) : {},
    enabled: enabled === true,
    granted: Array.isArray(granted) ? PERMISSION_NAMES.filter((name) => granted.includes(name)) : [],
  };
}

/**
 * Checks a mod, then stores it in place of any older version. `granted` is what
 * the player agreed to for this version, and nothing carries over from the last.
 */
export async function installMod(files: ModFiles, granted: readonly Permission[]): Promise<Result<Mod>> {
  await loadOfficialContent();
  const opened = openPackage(files);
  if (!opened.ok) return opened;
  const { id, permissions } = opened.value.manifest;
  const mod: InstalledMod = {
    id, files: { ...files }, enabled: true, granted: permissions.filter((name) => granted.includes(name)),
  };
  await writeValue(keyOf(id), mod);
  return opened;
}

/** Does nothing if there is no such mod. */
export async function setModEnabled(id: string, enabled: boolean): Promise<void> {
  const mod = parseInstalled(await readValue(keyOf(id)));
  if (mod) await writeValue(keyOf(id), { ...mod, enabled });
}

/** What was found in the mod is kept, in case it comes back, unless `forget` is set. */
export async function removeMod(id: string, { forget = false } = {}): Promise<void> {
  await deleteValue(keyOf(id));
  if (!forget) return;
  stopSaving(id);
  await deleteValue(modSaveKey(id));
  await deleteValue(scriptDataKey(id));
}
