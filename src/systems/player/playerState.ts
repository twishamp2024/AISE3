import type { RapierRigidBody } from '@react-three/rapier';
import { Vector3 } from 'three';

/**
 * Live state of the single player entity, shared by both perspectives.
 *
 * It changes every frame, so it is a plain mutable object rather than a store:
 * systems read it inside the frame loop and React never re-renders for it.
 */
export const playerState = {
  /** Position of the feet, interpolated between physics steps for rendering. */
  position: new Vector3(),
  /** Direction the body faces. Zero looks down -Z, and positive turns left. */
  heading: 0,
  /** Actual horizontal speed after collisions. */
  speed: 0,
  verticalSpeed: 0,
  grounded: true,
  body: null as RapierRigidBody | null,
};
