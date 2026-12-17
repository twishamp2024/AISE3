import { CAMERA } from '@/config/camera';
import { clamp, damp, dampAngle, smoothstep } from '@/lib/math';
import { cameraState } from '@/systems/camera/cameraState';
import { useCameraStore } from '@/systems/camera/cameraStore';
import { headingOf } from '@/systems/player/locomotion';
import { turned } from './climbPath';
import { climbState } from './climbState';

/** Starts lining the view up this far before the camera has to be guided. */
const LINE_UP = 3;
const EASE = 2.6;
/** In first person the suggestion is gentler: it is the player's own head. */
const OWN_EYES = 0.75;
/** A new place has no walls to measure against in its first moments. */
const UNMEASURED = 0.35;

/** Tips the view along the climb until the player takes over. Call after reading the mouse. */
export function steerClimbView(playerLooked: boolean, dt: number): void {
  const { run } = climbState;
  if (!run) return;
  if (playerLooked) run.looked = true;

  const { tip } = run.path.at(run.along);
  const facing = headingOf({ x: -Math.sin(run.side), z: -Math.cos(run.side) });
  if (useCameraStore.getState().perspective === 'first') {
    if (run.looked) return;
    const pitch = tip * OWN_EYES * (run.direction === 'down' ? -1 : 1);
    cameraState.pitch = damp(cameraState.pitch, pitch, EASE, dt);
    cameraState.yaw = dampAngle(cameraState.yaw, facing, EASE, dt);
    return;
  }
  // From behind, the view has to be in line before it can follow through a tight place.
  const lineUp = 1 - smoothstep(LINE_UP * 0.5, LINE_UP, run.path.toGuided(run.along));
  const insist = Math.max(lineUp, smoothstep(0.75, 1, tip));
  const rate = run.looked ? EASE * 2.4 * insist : EASE * (1 + insist);
  cameraState.pitch = damp(cameraState.pitch, -tip, rate, dt);
  cameraState.yaw = dampAngle(cameraState.yaw, facing, run.looked ? EASE * 2.4 * lineUp : EASE * (1 + lineUp), dt);
}

export interface GuidedView {
  position: { x: number; y: number; z: number };
  weight: number;
}

/** Where the camera is held for now, or null while it can find its own way. */
export function guidedView(): GuidedView | null {
  const { run } = climbState;
  if (!run || run.phase === 'approaching') return null;
  const { camera, guided } = run.path.at(run.along);
  if (guided <= 0) return null;
  const [x, y, z] = turned(camera, run.side);
  const [ox, oy, oz] = run.origin;
  return { position: { x: ox + x, y: oy + y, z: oz + z }, weight: smoothstep(0, 1, clamp(guided, 0, 1)) };
}

/** True just after crossing into a new place, when nothing can be measured yet. */
export const isCrossing = () => (climbState.run?.sinceCrossing ?? Infinity) < UNMEASURED;

/** The view that looks from one point to another. */
export function viewTowards(
  from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number },
): { yaw: number; pitch: number } {
  const [x, y, z] = [to.x - from.x, to.y - from.y, to.z - from.z];
  const { minPitch, maxPitch } = CAMERA.firstPerson;
  return { yaw: headingOf({ x, z }), pitch: clamp(Math.atan2(y, Math.hypot(x, z)), minPitch, maxPitch) };
}
