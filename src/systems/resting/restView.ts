import { damp, dampAngle } from '@/lib/math';
import { cameraState } from '@/systems/camera/cameraState';
import { useCameraStore } from '@/systems/camera/cameraStore';
import { restState } from './restState';

const EASE = 3.2;

/**
 * Turns the view to suit the bunk until the player takes over. Each perspective
 * has its own, so switching asks again. Call after reading the mouse.
 */
export function steerRestView(playerLooked: boolean, switched: boolean, dt: number): void {
  const { run } = restState;
  if (!run) return;
  if (switched) run.looked = false;
  if (playerLooked) run.looked = true;
  if (run.looked) return;

  const { views, spots } = run.rest;
  const { perspective } = useCameraStore.getState();
  if (run.phase === 'rising') {
    // Otherwise getting up from lying down ends with a look at the ceiling.
    if (perspective === 'first') cameraState.pitch = damp(cameraState.pitch, 0, EASE, dt);
    return;
  }
  const { yaw, pitch } = views[perspective];
  cameraState.yaw = dampAngle(cameraState.yaw, spots[spots.length - 1].heading + yaw, EASE, dt);
  cameraState.pitch = damp(cameraState.pitch, pitch, EASE, dt);
}
