/** Units are metres, seconds and radians. */
export const PLAYER = {
  radius: 0.34,
  height: 1.8,

  walkSpeed: 3.6,
  runSpeed: 7,
  /** Responsiveness as exponential rates: higher reaches target speed sooner. */
  groundAcceleration: 12,
  groundDeceleration: 14,
  airAcceleration: 3.5,
  /** How quickly the body turns towards its movement direction. */
  turnRate: 12,

  gravity: 19,
  maxFallSpeed: 30,
  /** Fall speed under the drifting seed. */
  driftSpeed: 1.9,
  jumpSpeed: 6.6,
  /** Grace period for jumping just after leaving an edge. */
  coyoteTime: 0.12,
  /** Grace period for pressing jump just before landing. */
  jumpBufferTime: 0.13,

  /** Gap kept between the capsule and surfaces for numerical stability. */
  skin: 0.02,
  stepHeight: 0.42,
  stepMinWidth: 0.2,
  snapToGround: 0.35,
  maxClimbAngle: (48 * Math.PI) / 180,
  /** Slower than this counts as standing still. */
  standingSpeed: 0.05,
  minSlideAngle: (54 * Math.PI) / 180,

  /** Falling below this height gently returns the explorer to the start. */
  respawnBelow: -15,
  wadingSpeedFactor: 0.6,
} as const;

export const PHYSICS_TIMESTEP = 1 / 60;
