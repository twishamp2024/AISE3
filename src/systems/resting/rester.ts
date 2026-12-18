import { CAMERA } from '@/config/camera';
import { PLAYER } from '@/config/player';
import { angleDelta, clamp, damp, dampAngle, lerp, moveTowards, smoothstep } from '@/lib/math';
import type { Pose } from '@/systems/dimensions/place';
import { headingOf } from '@/systems/player/locomotion';
import { useSessionStore } from '@/systems/session/sessionStore';
import { restState, type Posture, type Rest, type RestRun } from './restState';

/** Height of the hips of someone standing, in metres. The model's own measurement. */
export const STANDING_HIPS = 0.86;
/** Seconds from each spot to the next. */
const SETTLE_TIME = 0.85;
const APPROACH_SPEED = PLAYER.walkSpeed * 0.65;
/** Longest the walk to the start may take, in seconds. */
const APPROACH_LIMIT = 2.5;
/** From the hips to the eyes, along the body and out of its front. */
const EYES = { up: CAMERA.anchorHeight - STANDING_HIPS, front: 0.14 };

export function beginRest(rest: Rest): void {
  if (restState.run) return;
  restState.run = { rest, phase: 'approaching', along: 0, elapsed: 0, looked: false };
}

/** Already seated, as after the place changed around a seat that came too. */
export function resumeRest(rest: Rest): void {
  restState.run = { rest, phase: 'settling', along: rest.spots.length, elapsed: 0, looked: true };
}

/** True once fully settled, with nothing left to move. */
export const isSeated = () => {
  const { run } = restState;
  return run !== null && run.phase === 'settling' && run.along >= run.rest.spots.length;
};

/** Gets up again, from wherever things have got to, unless the seat holds the explorer. */
export function standUp(): void {
  const { run } = restState;
  if (!run || run.rest.held?.()) return;
  if (run.phase === 'approaching') restState.run = null;
  else run.phase = 'rising';
}

/** Forgets about it at once. For when the place is left some other way. */
export function abandonRest(): void {
  restState.run = null;
  restState.lift = 0;
}

/** Where it is safe to stand, for a save made while resting. Null if nobody is. */
export function standingBeside(): Pose | null {
  const { run } = restState;
  return run && { position: [...run.rest.beside], heading: run.rest.spots[0].heading };
}

/** What the explorer's body should do for one physics step. */
export interface RestMotion extends Pose {
  speed: number;
  /** Null while still on their feet. */
  posture: Posture | null;
}

/**
 * Moves things on by one physics step. Returns null when the explorer should
 * not move, which is while the game is paused.
 */
export function stepRest(position: { x: number; y: number; z: number }, heading: number, dt: number): RestMotion | null {
  const { run } = restState;
  if (!run || useSessionStore.getState().phase !== 'exploring') return null;
  if (run.phase === 'approaching') return approach(run, position, heading, dt);

  const { spots } = run.rest;
  run.along = moveTowards(run.along, run.phase === 'rising' ? 0 : spots.length, dt / SETTLE_TIME);
  const at = restAt(run.rest, run.along);
  const [x, y, z] = at.position;
  const motion = { ...at, position: [x, y + restState.lift, z] as const, speed: 0 };
  if (run.phase === 'rising' && run.along === 0) restState.run = null;
  return motion;
}

function approach(run: RestRun, at: { x: number; y: number; z: number }, heading: number, dt: number): RestMotion {
  const { beside, spots } = run.rest;
  run.elapsed += dt;
  const left = { x: beside[0] - at.x, z: beside[2] - at.z };
  const distance = Math.hypot(left.x, left.z);
  const step = Math.min(distance, APPROACH_SPEED * dt);
  const share = distance > 0 ? step / distance : 0;
  const arrived = distance - step < 0.01;

  const turning = dampAngle(heading, arrived ? spots[0].heading : headingOf(left), PLAYER.turnRate, dt);
  const faces = Math.abs(angleDelta(turning, spots[0].heading)) < 0.06;
  if ((arrived && faces) || run.elapsed > APPROACH_LIMIT) run.phase = 'settling';
  return {
    position: [at.x + left.x * share, damp(at.y, beside[1], 12, dt), at.z + left.z * share],
    heading: turning,
    speed: step / dt,
    posture: null,
  };
}

/** Everything about the body this many spots along. */
export function restAt({ beside, spots }: Rest, along: number): Pose & { posture: Posture } {
  const standing = { position: beside, heading: spots[0].heading, recline: 0, hips: STANDING_HIPS };
  const points = [standing, ...spots];
  const from = Math.min(Math.floor(along), points.length - 2);
  const [a, b] = [points[from], points[from + 1]];
  const t = smoothstep(0, 1, along - from);
  return {
    position: [
      lerp(a.position[0], b.position[0], t), lerp(a.position[1], b.position[1], t), lerp(a.position[2], b.position[2], t),
    ],
    heading: a.heading + angleDelta(a.heading, b.heading) * t,
    posture: {
      settled: from === 0 ? t : 1,
      recline: lerp(a.recline, b.recline, t),
      hips: lerp(a.hips, b.hips, t),
    },
  };
}

/** How far the eyes are from where they would be if the explorer stood up straight. */
export function eyesMoved(posture: Posture | null, heading: number): { x: number; y: number; z: number } {
  if (!posture) return { x: 0, y: 0, z: 0 };
  const tip = clamp(posture.recline, 0, 1) * (Math.PI / 2);
  const front = EYES.front * Math.sin(tip);
  const back = EYES.up * Math.sin(tip);
  return {
    x: Math.sin(heading) * back,
    y: posture.hips + EYES.up * Math.cos(tip) + front - CAMERA.anchorHeight,
    z: Math.cos(heading) * back,
  };
}
