import { create } from 'zustand';
import { gameEvents } from '@/systems/extensions/events';
import type { PlaceId } from './catalogue';
import type { Arrival, PlaceDefinition } from './place';

interface PlaceState {
  current: PlaceId | null;
  definition: PlaceDefinition | null;
  arrival: Arrival;
  /** True once the current place is built and the explorer stands in it. */
  ready: boolean;
  visited: readonly PlaceId[];
  enter: (id: PlaceId, definition: PlaceDefinition, arrival: Arrival) => void;
  setReady: (ready: boolean) => void;
  restoreVisited: (visited: readonly PlaceId[]) => void;
}

const including = (visited: readonly PlaceId[], id: PlaceId) =>
  visited.includes(id) ? visited : [...visited, id];

export const usePlaceStore = create<PlaceState>((set) => ({
  current: null,
  definition: null,
  arrival: { by: 'start' },
  ready: false,
  visited: [],
  enter: (current, definition, arrival) =>
    set(({ visited }) => ({
      current,
      definition,
      arrival,
      ready: false,
      visited: including(visited, current),
    })),
  setReady: (ready) => set({ ready }),
  restoreVisited: (visited) => set({ visited }),
}));

usePlaceStore.subscribe(({ current, ready }, before) => {
  if (before.current && current !== before.current) gameEvents.emit('place:left', { place: before.current });
  if (current && ready && !before.ready) gameEvents.emit('place:entered', { place: current });
});
