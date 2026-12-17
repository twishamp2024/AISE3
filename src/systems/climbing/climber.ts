import { PLAYER } from '@/config/player';
import { damp, dampAngle, lerp, moveTowards, smoothstep } from '@/lib/math';
import { playCue } from '@/systems/audio/soundEngine';
import { loadPlace } from '@/systems/dimensions/loadPlace';
import type { Pose, PlaceDefinition } from '@/systems/dimensions/place';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { headingOf } from '@/systems/player/locomotion';
import { useMessageStore } from '@/systems/session/messageStore';
import { useSessionStore } from '@/systems/session/sessionStore';
import { ClimbPath, nearestSide, turned, walkRound, type Climb, type ClimbDirection, type ClimbEnd, type Point } from './climbPath';
import { climbState, type ClimbRun } from './climbState';

/** Metres per second. */
export const CLIMB_SPEED = {
  /** On the open rope, and while Shift is held. */
  rope: 2.5,
  hurried: 4.2,
  /** Getting on and off, and through anything tight. */
  careful: 1.25,
} as const;

/** The careful stretch fades out over this distance. */
const CAREFUL_REACH = 2.2;
/** Longest the walk to the start may take, in seconds. */
const APPROACH_LIMIT = 4;
/** The new place has this long to draw itself before the climb goes on. */
const SETTLE = 0.12;

const paths = new WeakMap<Climb, ClimbPath>();

export function pathOf(climb: Climb): ClimbPath {
  const path = paths.get(climb) ?? new ClimbPath(climb.path);
  paths.set(climb, path);
  return path;
}

const endIn = (climb: Climb, place: string | null): ClimbEnd => (climb.bottom.place === place ? climb.bottom : climb.top);
const crosses = ({ top, bottom }: Climb) => top.place !== bottom.place;

const inPlace = ([x, y, z]: Point, side: number, origin: Point): [number, number, number] => {
  const [tx, ty, tz] = turned([x, y, z], side);
  return [origin[0] + tx, origin[1] + ty, origin[2] + tz];
};

/** Faces the rope from where the explorer hangs. */
const facingRope = (side: number) => headingOf({ x: -Math.sin(side), z: -Math.cos(side) });

/** The standing place at one end, which is always safe to appear at. */
export function standingPose(climb: Climb, direction: ClimbDirection, side = climb.sides[0]): Pose {
  const path = pathOf(climb);
  const [end, along] = direction === 'down' ? [climb.top, 0] : [climb.bottom, path.length];
  return { position: inPlace(path.at(along).position, side, end.origin), heading: facingRope(side) };
}

/** Only one download at a time matters, and it must belong to this climb. */
let beyond: PlaceDefinition | null = null;

function fetchBeyond(run: ClimbRun): void {
  const { climb, direction } = run;
  beyond = null;
  if (!crosses(climb)) return;
  run.beyond = 'loading';
  loadPlace((direction === 'down' ? climb.bottom : climb.top).place).then(
    (definition) => {
      if (climbState.run !== run) return;
      beyond = definition;
      run.beyond = 'loaded';
    },
    () => {
      if (climbState.run === run) run.beyond = 'failed';
    },
  );
}

interface Standing {
  position: { x: number; y: number; z: number };
  heading: number;
}

function begin(climb: Climb, direction: ClimbDirection, { position }: Standing, along: number | null): void {
  if (climbState.run) return;
  const path = pathOf(climb);
  const { origin } = endIn(climb, usePlaceStore.getState().current);
  const [x, y, z] = [position.x - origin[0], position.y - origin[1], position.z - origin[2]];
  const side = nearestSide(climb.sides, x, z);
  const start = along ?? (direction === 'down' ? 0 : path.length);
  const [px, py, pz] = turned(path.at(start).position, side);
  const run: ClimbRun = {
    climb, path, direction, side, origin,
    phase: along === null ? 'approaching' : 'climbing',
    along: start, speed: 0, offset: [x - px, y - py, z - pz],
    beyond: 'none', elapsed: 0, sinceCrossing: Infinity, looked: false,
  };
  climbState.run = run;
  fetchBeyond(run);
}

/** Walks to the rope and sets off along it. */
export const beginClimb = (climb: Climb, direction: ClimbDirection, from: Standing) => begin(climb, direction, from, null);

/** For someone who has fallen in: they catch the rope, and go down it as if they had meant to. */
export function catchRope(climb: Climb, from: Standing): void {
  const { origin } = endIn(climb, usePlaceStore.getState().current);
  begin(climb, 'down', from, pathOf(climb).alongAt(Math.min(from.position.y - origin[1], -0.4)));
  playCue('rope');
}

/** Lets go of everything. For when the place is left some other way. */
export function abandonClimb(): void {
  climbState.run = null;
  beyond = null;
}

/** What the explorer's body should do for one physics step. */
export interface ClimbMotion {
  position: [number, number, number];
  heading: number;
  /** On their own feet, and how fast. */
  walking: boolean;
  speed: number;
  done: boolean;
}

/**
 * Moves the climb on by one physics step. Returns null when the explorer should
 * not move: between two places, or while the game is paused.
 */
export function stepClimb(heading: number, hurried: boolean, dt: number): ClimbMotion | null {
  const { run } = climbState;
  if (!run || !usePlaceStore.getState().ready) return null;
  if (useSessionStore.getState().phase !== 'exploring') return null;
  run.elapsed += dt;
  run.sinceCrossing += dt;
  if (run.sinceCrossing < SETTLE) return null;
  return run.phase === 'approaching' ? approach(run, heading, dt) : follow(run, heading, hurried, dt);
}

function approach(run: ClimbRun, heading: number, dt: number): ClimbMotion {
  const [px, py, pz] = turned(run.path.at(run.along).position, run.side);
  const from = { x: px + run.offset[0], z: pz + run.offset[2] };
  const next = walkRound(from, { x: px, z: pz }, PLAYER.walkSpeed * dt);
  run.offset = [next.x - px, damp(run.offset[1], 0, 9, dt), next.z - pz];

  const facing = facingRope(run.side);
  const ahead = next.arrived ? facing : headingOf({ x: next.x - from.x, z: next.z - from.z });
  const turning = dampAngle(heading, ahead, PLAYER.turnRate, dt);
  const faces = Math.cos(turning - facing) > 0.97;
  if ((next.arrived && faces) || run.elapsed > APPROACH_LIMIT) {
    run.phase = 'climbing';
    run.elapsed = 0;
    playCue('rope');
  }
  return {
    position: [run.origin[0] + next.x, run.origin[1] + py + run.offset[1], run.origin[2] + next.z],
    heading: turning,
    walking: true,
    speed: Math.hypot(next.x - from.x, next.z - from.z) / dt,
    done: false,
  };
}

function follow(run: ClimbRun, heading: number, hurried: boolean, dt: number): ClimbMotion | null {
  const { path, climb } = run;
  const rope = hurried ? CLIMB_SPEED.hurried : CLIMB_SPEED.rope;
  // Careful near both ends, and wherever the camera has to be guided.
  const tight = Math.min(path.toGuided(run.along), run.along, path.length - run.along);
  const target = lerp(CLIMB_SPEED.careful, rope, smoothstep(0, CAREFUL_REACH, tight));
  run.speed = moveTowards(run.speed, target, 5 * dt);

  let along = run.along + (run.direction === 'down' ? 1 : -1) * run.speed * dt;
  if (climb.seam !== undefined && crosses(climb)) {
    const seam = path.alongAt(climb.seam);
    const { current } = usePlaceStore.getState();
    const target = run.direction === 'down' ? climb.bottom : climb.top;
    const through = run.direction === 'down' ? along >= seam : along <= seam;
    if (current !== target.place && through) {
      if (run.beyond === 'loaded' && beyond) {
        run.along = seam;
        cross(run, target, beyond);
        return null;
      }
      // Hang on and wait, or go back if there is nowhere to go.
      along = seam;
      run.speed = 0;
      if (run.beyond === 'failed') {
        run.direction = run.direction === 'down' ? 'up' : 'down';
        run.beyond = 'none';
        useMessageStore.getState().show({
          text: 'The way on did not load, so you climbed back. Check your internet connection, then try again.',
          from: 'The rope',
        });
      }
    }
  }
  run.along = Math.min(path.length, Math.max(0, along));
  for (const axis of [0, 1, 2] as const) run.offset[axis] = damp(run.offset[axis], 0, 5, dt);

  const done = run.direction === 'down' ? run.along >= path.length : run.along <= 0;
  const motion: ClimbMotion = {
    position: climbPosition()!,
    heading: dampAngle(heading, facingRope(run.side), PLAYER.turnRate, dt),
    walking: false, speed: 0, done,
  };
  if (done) abandonClimb();
  return motion;
}

/** Swaps places around the explorer. Only the origin changes, so nothing seems to move. */
function cross(run: ClimbRun, into: ClimbEnd, definition: PlaceDefinition): void {
  const down = run.direction === 'down';
  run.origin = into.origin;
  run.beyond = 'none';
  run.sinceCrossing = 0;
  beyond = null;
  // If anything goes wrong from here, the explorer stands safely at the far end.
  const pose = standingPose(run.climb, down ? 'up' : 'down', run.side);
  usePlaceStore.getState().enter(into.place, definition, { by: 'passage', pose });
}

/** Where the climbing explorer's feet are now, or null if nobody is climbing. */
export function climbPosition(): [number, number, number] | null {
  const { run } = climbState;
  if (!run) return null;
  const [x, y, z] = inPlace(run.path.at(run.along).position, run.side, run.origin);
  return [x + run.offset[0], y + run.offset[1], z + run.offset[2]];
}
