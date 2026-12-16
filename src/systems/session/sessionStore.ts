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
  /** True if the first place could not be downloaded. */
  startFailed: boolean;
  setPhase: (phase: SessionPhase) => void;
  setLookMode: (lookMode: LookMode) => void;
  setReturning: (returning: boolean) => void;
  setStartFailed: (startFailed: boolean) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  phase: 'title',
  lookMode: 'locked',
  returning: false,
  startFailed: false,
  setPhase: (phase) => set({ phase }),
  setLookMode: (lookMode) => set({ lookMode }),
  setReturning: (returning) => set({ returning }),
  setStartFailed: (startFailed) => set({ startFailed }),
}));
