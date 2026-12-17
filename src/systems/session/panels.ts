import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { useTravelStore } from '@/systems/portals/travelStore';
import { usePanelStore } from './panelStore';
import { captureMouse, releaseMouse } from './pointerLock';

/** Closes whichever panel is open and hands the mouse back to the game. */
export function closePanel(): void {
  if (useTravelStore.getState().phase === 'choosing') useTravelStore.getState().close();
  useInteractionStore.getState().closeInspection();
  usePanelStore.getState().setOpen(null);
  captureMouse();
}

/** Opens a registered panel and frees the mouse to use it. */
export function openPanel(id: string): void {
  useInteractionStore.getState().setFocus(null);
  usePanelStore.getState().setOpen(id);
  releaseMouse();
}
