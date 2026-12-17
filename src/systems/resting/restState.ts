import type { Pose } from '@/systems/dimensions/place';

/** How the body is held, from standing to lying down. */
export interface Posture {
  /** 0 is standing, and 1 is fully seated or lying. */
  settled: number;
  /** 0 is upright, and 1 is flat on the back. */
  recline: number;
  /** Height of the hips above the floor. */
  hips: number;
}

/** One way of resting on the way to the next, such as sitting before lying down. */
export interface RestSpot extends Omit<Posture, 'settled'> {
  /** The floor beneath the hips. */
  position: Pose['position'];
  heading: number;
}

/** Yaw is measured from the way the explorer faces. */
export interface View {
  yaw: number;
  pitch: number;
}

/** Somewhere to rest. Positions are in the world, and everything is at one floor level. */
export interface Rest {
  /** Clear floor beside it, to start from and to get up to. */
  beside: Pose['position'];
  /** Taken in order, and left in reverse. */
  spots: readonly [RestSpot, ...RestSpot[]];
  /** Where each perspective looks until the player turns the view. */
  views: { first: View; third: View };
  /** What E does, such as "Stand up". */
  leave: string;
}

export interface RestRun {
  rest: Rest;
  /**
   * - `approaching`: walking to the floor beside it.
   * - `settling`: getting into place, and then staying there.
   * - `rising`: on the way back to the floor beside it.
   */
  phase: 'approaching' | 'settling' | 'rising';
  /** How many spots have been reached, with a fraction in between. 0 is standing beside it. */
  along: number;
  /** Seconds spent approaching. */
  elapsed: number;
  /** Set once the player turns the view themselves. */
  looked: boolean;
}

/** Live resting state. It changes every step, so this is not a React store. */
export const restState = { run: null as RestRun | null };

/** True from choosing to rest until the explorer stands on the floor again. */
export const isResting = () => restState.run !== null;
