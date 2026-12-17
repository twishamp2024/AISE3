export type Action =
  | 'moveForward'
  | 'moveBackward'
  | 'moveLeft'
  | 'moveRight'
  | 'run'
  | 'jump'
  | 'interact'
  | 'photograph'
  | 'togglePerspective'
  | 'resetCamera'
  | 'toggleSound'
  | 'cancel';

/** Physical key codes, so WASD keeps its shape on non-QWERTY keyboards. */
export const KEY_BINDINGS: Record<Action, readonly string[]> = {
  moveForward: ['KeyW'],
  moveBackward: ['KeyS'],
  moveLeft: ['KeyA'],
  moveRight: ['KeyD'],
  run: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  interact: ['KeyE'],
  photograph: ['KeyF'],
  togglePerspective: ['KeyV'],
  resetCamera: ['KeyC'],
  toggleSound: ['KeyM'],
  cancel: ['Escape'],
};

/** Shown on the title and pause screens. Panels add their own keys after the camera's. */
export const CONTROL_HINTS: readonly { keys: string; does: string }[] = [
  { keys: 'W A S D', does: 'Walk' },
  { keys: 'Mouse', does: 'Look around' },
  { keys: 'Shift', does: 'Run' },
  { keys: 'Space', does: 'Jump' },
  { keys: 'E', does: 'Interact' },
  { keys: 'F', does: 'Raise your camera' },
  { keys: 'V', does: 'Switch first and third person' },
  { keys: 'Wheel', does: 'Zoom in third person' },
  { keys: 'C', does: 'Bring the camera behind you' },
  { keys: 'M', does: 'Turn the sound off or on' },
  { keys: 'Esc', does: 'Pause, or close a panel' },
];
