import { create } from 'zustand';

/**
 * - `title`: the opening screen, with the world idling behind it.
 * - `exploring`: the explorer responds to input.
 * - `paused`: the mouse is free and the controls are listed.
 */
export type SessionPhase = 'title' | 'exploring' | 'paused';

/**
 * - `locked`: normal play, with the pointer captured by the page.
 * - `drag`: fallback where the browser refuses pointer lock, such as some
 *   embedded frames. Hold a mouse button to look around.
 */
export type LookMode = 'locked' | 'drag';

interface SessionState {
  phase: SessionPhase;
  lookMode: LookMode;
  /** True when a save was found, so the title offers to continue. */
  returning: boolean;
  /** `download`: the first place could not be fetched. `crash`: something broke while the game was running. */
  stopped: 'download' | 'crash' | null;
  /** How many mods are switched on but did not start. */
  modsFailed: number;
  /** True if the mods were left out, because the game stopped suddenly last time. */
  modsPaused: boolean;
  /** True while the Mod Manager is open. */
  managingMods: boolean;
  setPhase: (phase: SessionPhase) => void;
  setLookMode: (lookMode: LookMode) => void;
  setReturning: (returning: boolean) => void;
  setStopped: (stopped: 'download' | 'crash') => void;
  setManagingMods: (managingMods: boolean) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  phase: 'title',
  lookMode: 'locked',
  returning: false,
  stopped: null,
  modsFailed: 0,
  modsPaused: false,
  managingMods: false,
  setPhase: (phase) => set({ phase }),
  setLookMode: (lookMode) => set({ lookMode }),
  setReturning: (returning) => set({ returning }),
  setStopped: (stopped) => set({ stopped }),
  setManagingMods: (managingMods) => set({ managingMods }),
}));
