import { loadPlace } from '@/systems/dimensions/loadPlace';
import { captureMouse, releaseMouse } from '@/systems/session/pointerLock';
import { useTravelStore } from './travelStore';

/** Leaves through the open portal. Call from the confirming click or key. */
export function beginJourney(): void {
  const { phase, selected, depart } = useTravelStore.getState();
  if (phase !== 'choosing' || !selected) return;
  captureMouse();
  depart();

  // Download during the departure, so a quick connection never waits.
  loadPlace(selected).then(
    (definition) => useTravelStore.getState().setLoaded(definition),
    () => {
      useTravelStore.getState().fail();
      releaseMouse();
    },
  );
}
