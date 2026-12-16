import { Vector3 } from 'three';

/**
 * A framed view that temporarily takes over from the player's camera. Whoever
 * sets it up raises `active`; the camera rig handles blending in and out.
 */
export const cameraShot = {
  active: false,
  position: new Vector3(),
  yaw: 0,
  /** 0 is the player's own camera and 1 is the framed view. */
  weight: 0,
};

/** Return to the player's camera at once, for a cut nobody can see. */
export function cutShot(): void {
  cameraShot.active = false;
  cameraShot.weight = 0;
}
