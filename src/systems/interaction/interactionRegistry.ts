import type { Vector3 } from 'three';

export interface InteractionTarget {
  id: string;
  /** World-space point the explorer looks at and the marker hovers over. */
  point: Vector3;
  /** How close the explorer must be. */
  reach: number;
  /** Approximate size, so an object does not count as hiding itself. */
  bodyRadius: number;
  /** Height of the floating marker above `point`. */
  markerOffset: number;
  prompt: string;
  onInteract: () => void;
}

/** Everything currently in the world that can be interacted with. */
export const interactionTargets = new Map<string, InteractionTarget>();
