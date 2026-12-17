import { create } from 'zustand';
import type { Problem } from '../format';
import type { InstalledMod } from './library';

export interface ModState {
  id: string;
  name: string;
  /** Null if the mod could not even be read. */
  version: string | null;
  state: 'running' | 'off' | 'failed';
  /** Why it is not running, or what went wrong since. Written for players. */
  reason: string | null;
  /** Everything wrong with its files, written for its author. */
  problems: readonly Problem[];
}

interface ModStoreState {
  /** What was installed when the game started. Nothing since then has had any effect. */
  atStart: readonly InstalledMod[];
  /** Every installed mod, as it was found when the game started. */
  mods: readonly ModState[];
  set: (mod: ModState) => void;
  /** Something went wrong after the mod had started. The rest of it still runs. */
  warn: (id: string, reason: string) => void;
}

export const useModStore = create<ModStoreState>((set) => ({
  atStart: [],
  mods: [],
  set: (mod) => set(({ mods }) => ({ mods: [...mods.filter(({ id }) => id !== mod.id), mod] })),
  warn: (id, reason) => set(({ mods }) => ({ mods: mods.map((mod) => (mod.id === id ? { ...mod, reason } : mod)) })),
}));
