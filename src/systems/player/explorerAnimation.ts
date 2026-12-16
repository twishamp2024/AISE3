import { PLAYER } from '@/config/player';
import { clamp, damp, lerp, smoothstep } from '@/lib/math';

/** Joint angles in radians, plus vertical offsets in metres. */
export interface Pose {
  bodyHeight: number;
  lean: number;
  twist: number;
  headTilt: number;
  leftThigh: number;
  rightThigh: number;
  leftKnee: number;
  rightKnee: number;
  leftArm: number;
  rightArm: number;
  armSpread: number;
  elbows: number;
}

const LEG_LENGTH = 0.86;

/**
 * Procedural walk, run, idle and jump. The stride advances with distance
 * covered, so feet keep pace with the ground at any speed.
 */
export class ExplorerAnimation {
  /** Counts up as each foot lands. */
  footfalls = 0;
  private stride = 0;
  private time = 0;
  private walk = 0;
  private air = 0;

  update(motion: { speed: number; grounded: boolean; verticalSpeed: number }, dt: number): Pose {
    this.time += dt;
    this.walk = damp(this.walk, smoothstep(0.1, 1.6, motion.speed), 12, dt);
    this.air = damp(this.air, motion.grounded ? 0 : 1, motion.grounded ? 16 : 10, dt);

    const run = smoothstep(PLAYER.walkSpeed, PLAYER.runSpeed, motion.speed);
    const swing = lerp(0.55, 0.95, run);
    const cycleLength = 4 * swing * LEG_LENGTH;
    const stride = this.stride + (motion.speed * dt * Math.PI * 2) / cycleLength;
    // A foot lands when its leg is furthest forward, twice in every cycle.
    if (Math.floor(stride / Math.PI - 0.5) > Math.floor(this.stride / Math.PI - 0.5)) this.footfalls++;
    this.stride = stride % (Math.PI * 2);

    const { walk, air } = this;
    const step = walk * (1 - air);
    const left = Math.sin(this.stride);
    const leftLift = Math.max(0, Math.cos(this.stride));
    const rightLift = Math.max(0, -Math.cos(this.stride));
    const breath = Math.sin(this.time * 1.7) * (1 - walk);
    const bounce = Math.abs(Math.cos(this.stride)) * lerp(0.03, 0.07, run);
    const rising = clamp(motion.verticalSpeed / PLAYER.jumpSpeed, -1, 1);
    const kneeBend = lerp(0.75, 1.5, run);
    const airborne = { front: 0.65 + rising * 0.15, back: -0.3 };

    return {
      bodyHeight: bounce * step - lerp(0.02, 0.05, run) * step + breath * 0.006,
      lean: -(lerp(0.05, 0.2, run) * step) - 0.08 * air,
      twist: left * 0.1 * step,
      headTilt: lerp(0.02, 0.12, run) * step + breath * 0.015,
      leftThigh: left * swing * step + airborne.front * air,
      rightThigh: -left * swing * step + airborne.back * air,
      leftKnee: -(leftLift * kneeBend + 0.08) * step - 0.9 * air,
      rightKnee: -(rightLift * kneeBend + 0.08) * step - 0.55 * air,
      leftArm: -left * swing * 0.85 * step - 0.2 * air,
      rightArm: left * swing * 0.85 * step + 0.3 * air,
      armSpread: 0.09 + breath * 0.012 + air * 0.55,
      elbows: 0.15 + lerp(0.2, 1.15, run) * step + 0.4 * air,
    };
  }
}
