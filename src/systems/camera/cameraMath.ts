import { CAMERA } from '@/config/camera';
import { clamp, damp, lerp } from '@/lib/math';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Unit vector for a yaw and pitch, matching a three.js camera in YXZ order. */
export function viewDirection(yaw: number, pitch: number): Vec3 {
  const flat = Math.cos(pitch);
  return { x: -Math.sin(yaw) * flat, y: Math.sin(pitch), z: -Math.cos(yaw) * flat };
}

/**
 * First person may look almost straight up and down, third person less so. The
 * limits blend with the switch, so a steep view eases into range.
 */
export function clampPitch(pitch: number, blend: number): number {
  const { firstPerson: first, thirdPerson: third } = CAMERA;
  return clamp(
    pitch,
    lerp(first.minPitch, third.minPitch, blend),
    lerp(first.maxPitch, third.maxPitch, blend),
  );
}

/** Wheel zoom scales with distance, so each notch feels the same. */
export function zoomBy(distance: number, wheelPixels: number): number {
  const { minDistance, maxDistance } = CAMERA.thirdPerson;
  return clamp(
    distance * Math.exp(wheelPixels * CAMERA.zoomPerWheelPixel),
    minDistance,
    maxDistance,
  );
}

/** Scrolling up looks closer, as it does in third person. */
export function lensBy(lens: number, wheelPixels: number): number {
  return clamp(lens * Math.exp(-wheelPixels * CAMERA.zoomPerWheelPixel), 1, CAMERA.maxLens);
}

/** Field of view, in degrees, through a lens that magnifies `lens` times. */
export function fovThrough(lens: number, fov: number): number {
  const half = (fov * Math.PI) / 360;
  return (Math.atan(Math.tan(half) / lens) * 360) / Math.PI;
}

/**
 * Pulls in at once when something solid blocks the view, so the camera never
 * shows the inside of a wall. Leaves are thin, so it glides through those
 * instead of jumping. Eases back out when the way is clear.
 */
export function nextClearDistance(
  current: number,
  solid: number,
  foliage: number,
  dt: number,
): number {
  const allowed = Math.min(solid, foliage);
  const rate = allowed < current ? CAMERA.foliagePull : CAMERA.collisionRecovery;
  return Math.min(solid, damp(current, allowed, rate, dt));
}
