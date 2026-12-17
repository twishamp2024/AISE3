import { useFrame, useThree } from '@react-three/fiber';
import { useRapier } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import { Euler, Quaternion, type PerspectiveCamera } from 'three';
import { CAMERA } from '@/config/camera';
import { QueryGroup } from '@/config/collisionGroups';
import { FrameOrder } from '@/config/frameOrder';
import { angleDelta, damp, dampAngle, lerp, moveTowards, smoothstep } from '@/lib/math';
import { isClimbing } from '@/systems/climbing/climbState';
import { guidedView, isCrossing, steerClimbView, viewTowards, type GuidedView } from '@/systems/climbing/climbView';
import { input } from '@/systems/input/inputManager';
import { usePhotoStore } from '@/systems/photography/photoStore';
import { setExplorerVisible } from '@/systems/player/explorerMaterial';
import { playerState } from '@/systems/player/playerState';
import { steerRestView } from '@/systems/resting/restView';
import { canLook, hasControl } from '@/systems/session/control';
import { useSessionStore } from '@/systems/session/sessionStore';
import { clampPitch, fovThrough, lensBy, nextClearDistance, viewDirection, zoomBy, type Vec3 } from './cameraMath';
import { cameraShot } from './cameraShot';
import { cameraState } from './cameraState';
import { useCameraStore } from './cameraStore';

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** The title screen circles the explorer slowly from a little further away. */
const TITLE_ORBIT = { radiansPerSecond: 0.05, distance: 7.5 };

/** A dropped frame should not make the switch skip its transition. */
const MAX_FRAME_TIME = 0.05;

/** Seconds to move into or out of a framed view. */
const SHOT_DURATION = 0.55;

const shotRotation = new Quaternion();
const shotEuler = new Euler(0, 0, 0, 'YXZ');

function readLookInput(dt: number): void {
  const look = input.consumeLook();
  const wheel = input.consumeZoom();
  const toggle = input.consumePress('togglePerspective');
  const recentre = input.consumePress('resetCamera');
  // Input is read even when it is ignored, so it cannot pile up behind a panel.
  if (!canLook()) return;

  if (toggle) useCameraStore.getState().togglePerspective();
  const { perspective } = useCameraStore.getState();
  if (perspective === 'third') {
    cameraState.zoomTarget = zoomBy(cameraState.zoomTarget, wheel);
    if (recentre && hasControl()) cameraState.resetting = true;
  } else {
    cameraState.resetting = false;
    if (usePhotoStore.getState().raised) {
      cameraState.lensTarget = lensBy(cameraState.lensTarget, wheel);
    }
  }

  if (look.x !== 0 || look.y !== 0) {
    cameraState.resetting = false;
    // A close-up turns more slowly, so it can still be aimed.
    const sensitivity = CAMERA.sensitivity / lerp(cameraState.lens, 1, cameraState.blend);
    cameraState.yaw -= look.x * sensitivity;
    cameraState.pitch -= look.y * sensitivity;
  }
  steerClimbView(look.x !== 0 || look.y !== 0, dt);
  steerRestView(look.x !== 0 || look.y !== 0, toggle, dt);

  if (cameraState.resetting) {
    const { defaultPitch } = CAMERA.thirdPerson;
    cameraState.yaw = dampAngle(cameraState.yaw, playerState.heading, CAMERA.resetRate, dt);
    cameraState.pitch = damp(cameraState.pitch, defaultPitch, CAMERA.resetRate, dt);
    if (Math.abs(angleDelta(cameraState.yaw, playerState.heading)) < 0.005) {
      cameraState.resetting = false;
    }
  }
}

/**
 * One camera for both perspectives. They share an anchor and a view direction
 * and differ only in how far back the camera sits, so switching is a dolly.
 */
export function CameraRig() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const { world, rapier } = useRapier();
  const ball = useMemo(() => new rapier.Ball(CAMERA.collisionRadius), [rapier]);
  const anchorHeight = useRef<number | null>(null);
  /** How far the smoothed height trails behind the real one. */
  const trailing = useRef(0);

  useEffect(() => {
    camera.rotation.order = 'YXZ';
    return () => setExplorerVisible(true);
  }, [camera]);

  // Leaving the title screen swings the camera behind the explorer.
  useEffect(
    () =>
      useSessionStore.subscribe((state, previous) => {
        if (previous.phase === 'title' && state.phase !== 'title') cameraState.resetting = true;
      }),
    [],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, MAX_FRAME_TIME);
    if (useSessionStore.getState().phase === 'title') {
      cameraState.yaw += TITLE_ORBIT.radiansPerSecond * dt;
      return;
    }
    readLookInput(dt);
  }, FrameOrder.look);

  useFrame((_, delta) => {
    const dt = Math.min(delta, MAX_FRAME_TIME);
    const onTitle = useSessionStore.getState().phase === 'title';
    const target = useCameraStore.getState().perspective === 'third' ? 1 : 0;
    cameraState.blend = moveTowards(cameraState.blend, target, dt / CAMERA.switchDuration);
    cameraState.pitch = clampPitch(cameraState.pitch, cameraState.blend);
    const blend = smoothstep(0, 1, cameraState.blend);

    const { position, eyesMoved } = playerState;
    const height = position.y + CAMERA.anchorHeight + eyesMoved.y;
    // Snap on the first frame and after a respawn instead of gliding there.
    const snap = anchorHeight.current === null || Math.abs(height - anchorHeight.current) > 3;
    // Between two worlds on a rope the height jumps, but nothing may seem to.
    const carried = isClimbing() ? trailing.current : 0;
    anchorHeight.current = snap
      ? height + carried
      : damp(anchorHeight.current!, height, CAMERA.heightSmoothing, dt);
    trailing.current = anchorHeight.current - height;
    const anchor = { x: position.x + eyesMoved.x, y: anchorHeight.current, z: position.z + eyesMoved.z };

    const direction = viewDirection(cameraState.yaw, cameraState.pitch);
    const wanted = onTitle ? TITLE_ORBIT.distance : cameraState.zoomTarget;
    cameraState.zoom = damp(cameraState.zoom, wanted, onTitle ? 100 : CAMERA.zoomSmoothing, dt);
    const before = cameraState.clearDistance;
    cameraState.clearDistance = nextClearDistance(
      before,
      sweep(anchor, direction, cameraState.zoom, QueryGroup.cameraSolids),
      sweep(anchor, direction, cameraState.zoom, QueryGroup.cameraFoliage),
      dt,
    );

    if (isCrossing()) cameraState.clearDistance = Math.min(before, cameraState.clearDistance);

    const guide = guidedView();
    if (guide) followGuide(anchor, direction, guide);
    const { x, y, z } = guide ? viewDirection(cameraState.yaw, cameraState.pitch) : direction;
    const distance = cameraState.clearDistance * blend;
    camera.position.set(anchor.x - x * distance, anchor.y - y * distance, anchor.z - z * distance);
    camera.rotation.set(cameraState.pitch, cameraState.yaw, 0);

    const shotTarget = cameraShot.active ? 1 : 0;
    cameraShot.weight = moveTowards(cameraShot.weight, shotTarget, dt / SHOT_DURATION);
    const shot = smoothstep(0, 1, cameraShot.weight);
    if (shot > 0) {
      camera.position.lerp(cameraShot.position, shot);
      shotRotation.setFromEuler(shotEuler.set(0, cameraShot.yaw, 0));
      camera.quaternion.slerp(shotRotation, shot);
    }

    cameraState.lens = damp(cameraState.lens, cameraState.lensTarget, CAMERA.zoomSmoothing, dt);
    const closeUp = fovThrough(cameraState.lens, CAMERA.firstPerson.fov);
    const ownFov = lerp(closeUp, CAMERA.thirdPerson.fov, blend);
    const fov = lerp(ownFov, CAMERA.thirdPerson.fov, shot);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    // A framed view passes the explorer, so the body would block it.
    setExplorerVisible(distance > CAMERA.hideBodyWithin && shot < 0.3);
  }, FrameOrder.camera);

  /**
   * Draws the view towards where a climb wants the camera. It always looks at the
   * explorer, so the usual yaw, pitch and distance can say all of it, and the
   * player's own view carries on from wherever this leaves off.
   */
  function followGuide(anchor: Vec3, direction: Vec3, { position, weight }: GuidedView): void {
    if (useCameraStore.getState().perspective === 'first') return;
    const { clearDistance } = cameraState;
    const from = {
      x: lerp(anchor.x - direction.x * clearDistance, position.x, weight),
      y: lerp(anchor.y - direction.y * clearDistance, position.y, weight),
      z: lerp(anchor.z - direction.z * clearDistance, position.z, weight),
    };
    Object.assign(cameraState, viewTowards(from, anchor));
    cameraState.clearDistance = Math.hypot(from.x - anchor.x, from.y - anchor.y, from.z - anchor.z);
  }

  /** Sweeps a ball backwards from the explorer to find how far it can travel. */
  function sweep(anchor: Vec3, direction: Vec3, wanted: number, against: number): number {
    const backwards = { x: -direction.x, y: -direction.y, z: -direction.z };
    const hit = world.castShape(
      anchor,
      IDENTITY,
      backwards,
      ball,
      0,
      wanted,
      true,
      undefined,
      against,
    );
    return hit ? hit.time_of_impact : wanted;
  }

  return null;
}
