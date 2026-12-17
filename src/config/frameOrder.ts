/**
 * Order of per-frame work, passed as the `useFrame` priority.
 *
 * Negative priorities run before ordinary callbacks and, unlike positive ones,
 * leave React Three Fiber's automatic rendering switched on.
 */
export const FrameOrder = {
  /** Advance a portal journey, which may move the camera or change place. */
  travel: -60,
  /** Apply mouse input, so this frame's movement uses this frame's heading. */
  look: -50,
  /** Fixed-step physics, then interpolation of the explorer's visible position. */
  physics: -40,
  /** Read the interpolated position and pose the character. */
  character: -30,
  /** Work out how sheltered the explorer is, for light and sound. */
  surroundings: -25,
  /** Place the camera from the character's final position. */
  camera: -20,
  /** Take photos, ahead of anything else that E could mean. */
  photography: -15,
  /** Choose the focused object using the final camera. */
  interaction: -10,
} as const;
