import { KEY_BINDINGS, type Action } from './keyBindings';

/** Some browsers report a huge jump on the first event after pointer lock. */
const MAX_LOOK_PER_EVENT = 300;
const PIXELS_PER_WHEEL_LINE = 16;

const ACTION_BY_CODE = new Map<string, Action>(
  (Object.entries(KEY_BINDINGS) as [Action, readonly string[]][]).flatMap(([action, codes]) =>
    codes.map((code) => [code, action] as const),
  ),
);

/**
 * Turns DOM events into game actions. Systems poll it from the frame loop, so
 * input never causes a React render.
 */
class InputManager {
  private readonly heldCodes = new Set<string>();
  private readonly pressed = new Set<Action>();
  /** Keys that belong to panels, and whether each was just pressed. */
  private readonly claimed = new Map<string, boolean>();
  private lookX = 0;
  private lookY = 0;
  private zoom = 0;
  private clicked = false;
  private enabled = false;
  private looking: () => boolean = () => false;

  /** While disabled, input is dropped rather than queued. */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.clear();
  }

  clear(): void {
    this.heldCodes.clear();
    this.pressed.clear();
    for (const code of this.claimed.keys()) this.claimed.set(code, false);
    this.lookX = this.lookY = this.zoom = 0;
    this.clicked = false;
  }

  isHeld(action: Action): boolean {
    return KEY_BINDINGS[action].some((code) => this.heldCodes.has(code));
  }

  /** True once per key press; the press is then spent. */
  consumePress(action: Action): boolean {
    return this.pressed.delete(action);
  }

  /** Sets a key aside, and returns a function that gives it back. Throws if it is in use. */
  claimKey(code: string): () => void {
    if (ACTION_BY_CODE.has(code) || this.claimed.has(code)) throw new Error(`The key "${code}" is already in use.`);
    this.claimed.set(code, false);
    return () => {
      this.claimed.delete(code);
    };
  }

  /** Like `consumePress`, for a claimed key. */
  consumeKey(code: string): boolean {
    const pressed = this.claimed.get(code) ?? false;
    if (pressed) this.claimed.set(code, false);
    return pressed;
  }

  /** Movement intent: x is right, z is forward. Not normalised. */
  moveAxes(): { x: number; z: number } {
    return {
      x: Number(this.isHeld('moveRight')) - Number(this.isHeld('moveLeft')),
      z: Number(this.isHeld('moveForward')) - Number(this.isHeld('moveBackward')),
    };
  }

  consumeLook(): { x: number; y: number } {
    const look = { x: this.lookX, y: this.lookY };
    this.lookX = this.lookY = 0;
    return look;
  }

  consumeZoom(): number {
    const { zoom } = this;
    this.zoom = 0;
    return zoom;
  }

  /** True once per click, while the mouse is captured. The click is then spent. */
  consumeClick(): boolean {
    const { clicked } = this;
    this.clicked = false;
    return clicked;
  }

  /** `isLooking` decides whether mouse travel should currently turn the view. */
  attach(isLooking: () => boolean): () => void {
    this.looking = isLooking;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('blur', this.onBlur);
    return () => {
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('keyup', this.onKeyUp);
      window.removeEventListener('mousedown', this.onMouseDown);
      window.removeEventListener('mousemove', this.onMouseMove);
      window.removeEventListener('wheel', this.onWheel);
      window.removeEventListener('blur', this.onBlur);
      this.clear();
    };
  }

  private readonly onKeyDown = (event: KeyboardEvent) => {
    const action = ACTION_BY_CODE.get(event.code);
    // Leave browser shortcuts such as Cmd+W and Ctrl+C alone.
    if (!this.enabled || (!action && !this.claimed.has(event.code)) || event.metaKey || event.ctrlKey || event.altKey) return;
    // Let Space press a focused button, as it would on any page.
    if (event.target instanceof HTMLButtonElement && action === 'jump') return;
    event.preventDefault();
    if (event.repeat) return;
    if (!action) {
      this.claimed.set(event.code, true);
      return;
    }
    this.heldCodes.add(event.code);
    this.pressed.add(action);
  };

  private readonly onKeyUp = (event: KeyboardEvent) => {
    // macOS never reports keys released while Command is down.
    if (event.key === 'Meta') this.heldCodes.clear();
    else this.heldCodes.delete(event.code);
  };

  // Without pointer lock, holding a button looks around, so it cannot also click.
  private readonly onMouseDown = (event: MouseEvent) => {
    if (this.enabled && event.button === 0 && document.pointerLockElement) this.clicked = true;
  };

  private readonly onMouseMove = (event: MouseEvent) => {
    if (!this.enabled || !this.looking()) return;
    const limit = (value: number) =>
      Math.max(-MAX_LOOK_PER_EVENT, Math.min(MAX_LOOK_PER_EVENT, value));
    this.lookX += limit(event.movementX);
    this.lookY += limit(event.movementY);
  };

  private readonly onWheel = (event: WheelEvent) => {
    if (!this.enabled) return;
    // Panels scroll as they would on any page.
    if (event.target instanceof Element && event.target.closest('[role="dialog"]')) return;
    event.preventDefault();
    const scale = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? PIXELS_PER_WHEEL_LINE : 1;
    this.zoom += event.deltaY * scale;
  };

  private readonly onBlur = () => this.clear();
}

export const input = new InputManager();
