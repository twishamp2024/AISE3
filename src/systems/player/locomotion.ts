import { PLAYER } from '@/config/player';
import { damp } from '@/lib/math';

export interface Axes {
  x: number;
  z: number;
}

/**
 * Turns WASD intent into a world-space direction relative to the view.
 * Diagonals are no faster than straight lines.
 */
export function moveDirection(axes: Axes, viewYaw: number): Axes {
  const length = Math.hypot(axes.x, axes.z);
  if (length === 0) return { x: 0, z: 0 };
  const right = axes.x / length;
  const forward = axes.z / length;
  const sin = Math.sin(viewYaw);
  const cos = Math.cos(viewYaw);
  return { x: right * cos - forward * sin, z: -right * sin - forward * cos };
}

/** Heading whose forward vector is the given world direction. */
export const headingOf = (direction: Axes) => Math.atan2(-direction.x, -direction.z);

/**
 * Horizontal velocity, jumping and gravity for a walking character.
 *
 * It knows nothing about React, Three.js or Rapier: the caller supplies intent
 * and reports what the physics world allowed, which keeps it unit-testable.
 */
export class Locomotion {
  readonly velocity = { x: 0, y: 0, z: 0 };
  private sinceGrounded = 0;
  private sinceJumpPressed = Infinity;

  step(
    intent: { direction: Axes; speed: number; jumpPressed: boolean; drifting?: boolean },
    grounded: boolean,
    dt: number,
  ): void {
    this.stepHorizontal(intent.direction, intent.speed, grounded, dt);

    this.sinceGrounded = grounded ? 0 : this.sinceGrounded + dt;
    this.sinceJumpPressed = intent.jumpPressed ? 0 : this.sinceJumpPressed + dt;

    const canJump = this.sinceGrounded <= PLAYER.coyoteTime && this.velocity.y <= 0;
    if (canJump && this.sinceJumpPressed <= PLAYER.jumpBufferTime) {
      this.velocity.y = PLAYER.jumpSpeed;
      this.sinceGrounded = Infinity;
      this.sinceJumpPressed = Infinity;
      return;
    }

    if (grounded && this.velocity.y <= 0) {
      // A slight downward push keeps ground contact when walking downhill.
      this.velocity.y = -1;
    } else {
      const slowest = intent.drifting ? PLAYER.driftSpeed : PLAYER.maxFallSpeed;
      this.velocity.y = Math.max(this.velocity.y - PLAYER.gravity * dt, -slowest);
    }
  }

  /** Report the vertical distance actually moved, to stop against ceilings. */
  resolveVertical(requested: number, moved: number): void {
    const blocked = requested > 0 && moved < requested * 0.5;
    if (blocked) this.velocity.y = 0;
  }

  /**
   * True when the explorer should simply stay put. The push that keeps contact
   * on the way downhill would otherwise drag them slowly down every slope.
   */
  isStanding(ground: { before: boolean; now: boolean; levelness: number }): boolean {
    const still = Math.hypot(this.velocity.x, this.velocity.z) < PLAYER.standingSpeed;
    const walkable = ground.levelness >= Math.cos(PLAYER.maxClimbAngle);
    return still && walkable && ground.before && ground.now && this.velocity.y <= 0;
  }

  stop(): void {
    this.velocity.x = this.velocity.y = this.velocity.z = 0;
    this.sinceJumpPressed = Infinity;
  }

  private stepHorizontal(direction: Axes, speed: number, grounded: boolean, dt: number): void {
    const moving = direction.x !== 0 || direction.z !== 0;
    const rate = !grounded
      ? PLAYER.airAcceleration
      : moving
        ? PLAYER.groundAcceleration
        : PLAYER.groundDeceleration;
    this.velocity.x = damp(this.velocity.x, direction.x * speed, rate, dt);
    this.velocity.z = damp(this.velocity.z, direction.z * speed, rate, dt);
  }
}
