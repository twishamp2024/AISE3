import type { Vector3 } from 'three';

/** An object in the world that makes a steady sound. */
export interface SoundSourceState {
  /** The id of a registered loop. */
  loop: string;
  position: Vector3;
  active: boolean;
  level: number;
  /** Silent beyond this distance, in metres. */
  reach: number;
  /** Seconds to reach full strength, or to fall silent. */
  ease: number;
  /** Machines speed up and slow down as they start and stop. */
  windsUp: boolean;
}

/** Everything in the current place that can make a sound. */
export const soundSources = new Set<SoundSourceState>();
