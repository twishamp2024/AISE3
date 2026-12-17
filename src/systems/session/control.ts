import { isClimbing } from '@/systems/climbing/climbState';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { useTravelStore } from '@/systems/portals/travelStore';
import { isResting } from '@/systems/resting/restState';
import { usePanelStore } from './panelStore';
import { useSessionStore } from './sessionStore';

/** True while a panel needs the mouse pointer. */
export const isPanelOpen = () =>
  useInteractionStore.getState().inspection !== null ||
  useInteractionStore.getState().controls !== null ||
  usePanelStore.getState().open !== null ||
  useTravelStore.getState().phase === 'choosing';

/** True while the player can look around, which they still can on a rope or a bunk. */
export const canLook = () =>
  useSessionStore.getState().phase === 'exploring' &&
  !isPanelOpen() &&
  useTravelStore.getState().phase === 'idle';

/** True while the player steers the explorer as well as the camera. */
export const hasControl = () => canLook() && !isClimbing() && !isResting();
