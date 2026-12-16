import { isPanelOpen } from './control';
import { useSessionStore } from './sessionStore';

/**
 * After the player presses Escape, Chrome refuses to lock the pointer again for
 * a little over a second. Retrying once covers a quick click on "Continue".
 */
const RELOCK_DELAY_MS = 1350;

let surface: HTMLElement | null = null;
let hasEverLocked = false;
let retryTimer: number | undefined;

const isLocked = () => surface !== null && document.pointerLockElement === surface;

async function requestLock(element: HTMLElement): Promise<boolean> {
  if (typeof element.requestPointerLock !== 'function') return false;
  try {
    await element.requestPointerLock();
    return true;
  } catch {
    return false;
  }
}

async function capture(canRetry: boolean): Promise<void> {
  const element = surface;
  if (!element || isLocked()) return;
  if (await requestLock(element)) return;

  const session = useSessionStore.getState();
  if (!hasEverLocked) {
    // Pointer lock is unavailable here, not merely cooling down.
    session.setLookMode('drag');
    session.setPhase('exploring');
  } else if (canRetry) {
    retryTimer = window.setTimeout(() => void capture(false), RELOCK_DELAY_MS);
  } else {
    session.setPhase('paused');
  }
}

/** Start or resume exploring. Call from a click or key press. */
export function captureMouse(): void {
  window.clearTimeout(retryTimer);
  void capture(true);
}

/** Free the mouse so a panel can be used, without pausing. */
export function releaseMouse(): void {
  window.clearTimeout(retryTimer);
  if (isLocked()) document.exitPointerLock();
}

/** Connects pointer lock to the session phase. Returns a cleanup function. */
export function attachPointerLock(element: HTMLElement): () => void {
  surface = element;

  const onChange = () => {
    const session = useSessionStore.getState();
    if (isLocked()) {
      hasEverLocked = true;
      // A panel opened while the browser was still granting the lock.
      if (isPanelOpen()) {
        releaseMouse();
        return;
      }
      session.setLookMode('locked');
      session.setPhase('exploring');
    } else if (session.phase === 'exploring' && !isPanelOpen()) {
      session.setPhase('paused');
    }
  };

  document.addEventListener('pointerlockchange', onChange);
  return () => {
    document.removeEventListener('pointerlockchange', onChange);
    releaseMouse();
    surface = null;
  };
}
