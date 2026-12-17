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

/**
 * Adds an object and returns a function that takes it out again. The first to
 * use an id keeps it, so a later object can never take over an earlier one.
 */
export function addInteractionTarget(target: InteractionTarget): () => void {
  if (interactionTargets.has(target.id)) {
    console.error(`Two objects share the id "${target.id}". Only the first can be used.`);
    return () => {};
  }
  interactionTargets.set(target.id, target);
  return () => {
    interactionTargets.delete(target.id);
  };
}
