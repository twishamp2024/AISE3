import type { Climb, ClimbDirection, ClimbPath, Point } from './climbPath';

/** A climb somebody is in the middle of. */
export interface ClimbRun {
  climb: Climb;
  path: ClimbPath;
  direction: ClimbDirection;
  /**
   * - `approaching`: walking to the spot where the climb begins.
   * - `climbing`: on the way, hand over hand.
   */
  phase: 'approaching' | 'climbing';
  /** Which side of the rope the explorer is on, as a turn about it. */
  side: number;
  /** Distance from the top of the path. */
  along: number;
  speed: number;
  /** Where the climb's origin is now. It changes as one place gives way to the other. */
  origin: Point;
  /** How far the explorer still is from the path, if they joined it partway. */
  offset: [number, number, number];
  /** The far end: still downloading, ready to enter, or out of reach. */
  beyond: 'none' | 'loading' | 'loaded' | 'failed';
  /** Seconds since this phase began. */
  elapsed: number;
  /** Seconds since the place last changed. */
  sinceCrossing: number;
  /** Set once the player turns the view themselves. */
  looked: boolean;
}

/** Live climbing state. It changes every frame, so this is not a React store. */
export const climbState = { run: null as ClimbRun | null };

/** True from pressing E until the explorer stands on the ground again. */
export const isClimbing = () => climbState.run !== null;
