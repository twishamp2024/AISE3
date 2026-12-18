import { create } from 'zustand';
import type { PlaceId } from '@/systems/dimensions/catalogue';

/** A journey inside something that carries the explorer, such as the factory. */
export interface Ride {
  /** The id of whatever is moving, such as "iron-district.factory". */
  vehicle: string;
  from: PlaceId;
  to: PlaceId;
  /** Shown while it lasts, such as "Travelling to Petra". */
  label: string;
}

interface VehicleState {
  ride: Ride | null;
  board: (ride: Ride) => void;
  /** Ends the ride, whether it arrived or turned back. */
  alight: () => void;
}

export const useVehicleStore = create<VehicleState>((set) => ({
  ride: null,
  board: (ride) => set({ ride }),
  alight: () => set({ ride: null }),
}));

/** Live values of the ride. They change every frame, so this is not a React store. */
export const vehicleState = {
  /** How much a flash of light covers the view, from 0 to 1. It hides the change of place. */
  veil: 0,
  /** How far along the ride is, from 0 to 1. */
  progress: 0,
};

/** True while something carries the explorer. Saving waits, and nothing is named on arrival yet. */
export const isRiding = () => useVehicleStore.getState().ride !== null;
