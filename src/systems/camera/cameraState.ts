import { CAMERA } from '@/config/camera';

/** Live view state. Mutated every frame, so it is not a React store. */
export const cameraState = {
  /** Shared by both perspectives, so switching never changes where you look. */
  yaw: 0,
  pitch: CAMERA.thirdPerson.defaultPitch as number,
  /** 0 is fully first person and 1 is fully third person. */
  blend: 1,
  /** Distance asked for with the mouse wheel, then its smoothed value. */
  zoomTarget: CAMERA.thirdPerson.defaultDistance as number,
  zoom: CAMERA.thirdPerson.defaultDistance as number,
  /** Distance available once obstructions are taken into account. */
  clearDistance: CAMERA.thirdPerson.defaultDistance as number,
  /** How many times closer the first-person view is: asked for, then smoothed. */
  lensTarget: 1,
  lens: 1,
  /** True while easing back behind the explorer after pressing C. */
  resetting: false,
};

/** Looks over the explorer's shoulder. Used when they appear somewhere new. */
export function resetView(heading: number): void {
  cameraState.yaw = heading;
  cameraState.pitch = CAMERA.thirdPerson.defaultPitch;
  cameraState.resetting = false;
}
