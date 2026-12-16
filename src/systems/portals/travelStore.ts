import { create } from 'zustand';
import type { PlaceId } from '@/systems/dimensions/catalogue';
import type { PlaceDefinition, PortalPlacement } from '@/systems/dimensions/place';

/**
 * - `idle`: free to explore.
 * - `choosing`: the hologram is open.
 * - `departing`: portal energy builds and the camera is drawn in.
 * - `crossing`: inside the vortex, while the destination loads unseen.
 * - `arriving`: the vortex opens and the explorer steps out.
 */
export type TravelPhase = 'idle' | 'choosing' | 'departing' | 'crossing' | 'arriving';

export interface ActivePortal {
  id: string;
  place: PlaceId;
  placement: PortalPlacement;
}

interface TravelState {
  phase: TravelPhase;
  portal: ActivePortal | null;
  /** Highlighted in the hologram, then the destination once confirmed. */
  selected: PlaceId | null;
  /** The destination once downloaded, waiting to be entered. */
  loaded: PlaceDefinition | null;
  failed: boolean;
  open: (portal: ActivePortal) => void;
  select: (place: PlaceId) => void;
  close: () => void;
  depart: () => void;
  setLoaded: (loaded: PlaceDefinition) => void;
  fail: () => void;
  setPhase: (phase: TravelPhase) => void;
}

const IDLE = { phase: 'idle', portal: null, selected: null, loaded: null, failed: false } as const;

export const useTravelStore = create<TravelState>((set) => ({
  ...IDLE,
  open: (portal) =>
    set({ ...IDLE, phase: 'choosing', portal, selected: portal.placement.leadsTo ?? null }),
  select: (selected) => set({ selected, failed: false }),
  close: () => set(IDLE),
  depart: () => set({ phase: 'departing', loaded: null, failed: false }),
  setLoaded: (loaded) => set({ loaded }),
  fail: () => set({ phase: 'choosing', loaded: null, failed: true }),
  setPhase: (phase) => set(phase === 'idle' ? IDLE : { phase }),
}));
