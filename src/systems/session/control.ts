import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { useTravelStore } from '@/systems/portals/travelStore';
import { usePanelStore } from './panelStore';
import { useSessionStore } from './sessionStore';

/** True while a panel needs the mouse pointer. */
export const isPanelOpen = () =>
  useInteractionStore.getState().inspection !== null ||
  usePanelStore.getState().open !== null ||
  useTravelStore.getState().phase === 'choosing';

/** True while the player steers the explorer and the camera. */
export const hasControl = () =>
  useSessionStore.getState().phase === 'exploring' &&
  !isPanelOpen() &&
  useTravelStore.getState().phase === 'idle';
