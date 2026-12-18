import { create } from 'zustand';
import type { PlaceId } from '@/systems/dimensions/catalogue';
import type { PlaceDefinition } from '@/systems/dimensions/place';
import type { Destination } from './destinations';
import type { DrivePhase } from './drive';

/*
 * The factory is rebuilt in every place it stops at, so whatever must outlast
 * a change of place lives here rather than in its components.
 */

interface FactoryState {
  /** The main switch in the control room. */
  powered: boolean;
  /** The code on the console, from 0 to 15. */
  code: number;
  /** Which bit the console has selected. 0 is the MCB. */
  bit: number;
  phase: DrivePhase;
  /** Where the current journey goes, and where it began. */
  to: Destination | null;
  from: PlaceId | null;
  /** Said on the console after a journey that could not be made. */
  notice: string | null;
  setPowered: (powered: boolean) => void;
  setCode: (code: number, bit: number) => void;
  setNotice: (notice: string | null) => void;
}

export const useFactoryStore = create<FactoryState>((set) => ({
  powered: false,
  code: 0,
  bit: 0,
  phase: 'idle',
  to: null,
  from: null,
  notice: null,
  setPowered: (powered) => set({ powered }),
  setCode: (code, bit) => set({ code, bit }),
  setNotice: (notice) => set({ notice }),
}));

/** Live journey values. Changed every frame, so this is not a React store. */
export const drive = {
  elapsed: 0,
  /** The place outside has changed, or the factory gave up on changing it. */
  changed: false,
  /** Set while the place changes, so the factory built there carries on instead of starting over. */
  crossing: false,
  destination: null as PlaceDefinition | null,
  /** The download failed. The factory comes down where it started. */
  lost: false,
  /** Where the camera looked as the place changed. */
  view: { yaw: 0, pitch: 0 },
};
