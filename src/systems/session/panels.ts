import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { useTravelStore } from '@/systems/portals/travelStore';
import { captureMouse } from './pointerLock';

/** Closes whichever panel is open and hands the mouse back to the game. */
export function closePanel(): void {
  if (useTravelStore.getState().phase === 'choosing') useTravelStore.getState().close();
  useInteractionStore.getState().closeInspection();
  captureMouse();
}
