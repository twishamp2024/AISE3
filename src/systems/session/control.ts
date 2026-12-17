import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { useBagStore } from '@/systems/inventory/bagStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import { useTravelStore } from '@/systems/portals/travelStore';
import { useSessionStore } from './sessionStore';

/** True while a panel needs the mouse pointer. */
export const isPanelOpen = () =>
  useInteractionStore.getState().inspection !== null ||
  useJournalStore.getState().isOpen ||
  useBagStore.getState().isOpen ||
  useTravelStore.getState().phase === 'choosing';

/** True while the player steers the explorer and the camera. */
export const hasControl = () =>
  useSessionStore.getState().phase === 'exploring' &&
  !isPanelOpen() &&
  useTravelStore.getState().phase === 'idle';
