import { useEffect } from 'react';
import { input } from '@/systems/input/inputManager';
import { attachPointerLock } from './pointerLock';
import { useSessionStore } from './sessionStore';

/** Wires DOM input to the game for as long as the calling component is mounted. */
export function useGameInput(surface: HTMLElement | null): void {
  useEffect(() => {
    if (!surface) return;

    let dragging = false;
    const startDrag = () => (dragging = true);
    const endDrag = () => (dragging = false);
    surface.addEventListener('mousedown', startDrag);
    window.addEventListener('mouseup', endDrag);

    const detachLock = attachPointerLock(surface);
    const detachInput = input.attach(
      () => document.pointerLockElement === surface ||
        (useSessionStore.getState().lookMode === 'drag' && dragging),
    );

    input.setEnabled(useSessionStore.getState().phase === 'exploring');
    const unsubscribe = useSessionStore.subscribe((state, previous) => {
      if (state.phase !== previous.phase) input.setEnabled(state.phase === 'exploring');
    });

    return () => {
      unsubscribe();
      detachInput();
      detachLock();
      surface.removeEventListener('mousedown', startDrag);
      window.removeEventListener('mouseup', endDrag);
    };
  }, [surface]);
}
