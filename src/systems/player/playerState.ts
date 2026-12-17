import type { RapierRigidBody } from '@react-three/rapier';
import { Vector3 } from 'three';
import type { Posture } from '@/systems/resting/restState';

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
  /** Steps taken so far, counted as each foot lands. */
  footfalls: 0,
  /** How far indoors the explorer is, from 0 to 1. */
  shelter: 0,
  /** How far from any daylight, from 0 to 1, as deep in a shaft. */
  gloom: 0,
  /** What a climb asks of the body, or null when not on a rope. */
  climb: null as { along: number; tuck: number; reach: number } | null,
  /** How the body is held while sitting or lying down, or null when on its feet. */
  rest: null as Posture | null,
  /** How far the eyes are from where they would be standing up. */
  eyesMoved: new Vector3(),
  body: null as RapierRigidBody | null,
};
