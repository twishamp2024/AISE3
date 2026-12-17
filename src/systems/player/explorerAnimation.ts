import { PLAYER } from '@/config/player';
import type { Posture } from '@/systems/resting/restState';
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
  /** Tips the whole body onto its back, about the hips. */
  recline: number;
}

const LEG_LENGTH = 0.86;
/** The hips are this high when standing. */
const HIP_HEIGHT = LEG_LENGTH;
/** Rope that passes through the hands in one full reach of both arms. */
const HAND_OVER_HAND = 1.15;

export interface Motion {
  speed: number;
  grounded: boolean;
  verticalSpeed: number;
  /** Set on a rope: how far along it, legs drawn up, and arms overhead. */
  climb?: { along: number; tuck: number; reach: number } | null;
  /** Set while sitting or lying down. */
  rest?: Posture | null;
}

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
  private rope = 0;
  private held = { along: 0, tuck: 0, reach: 1 };

  update(motion: Motion, dt: number): Pose {
    this.time += dt;
    this.walk = damp(this.walk, smoothstep(0.1, 1.6, motion.speed), 12, dt);
    const onFeet = motion.grounded || Boolean(motion.climb);
    this.air = damp(this.air, onFeet ? 0 : 1, onFeet ? 16 : 10, dt);
    this.rope = damp(this.rope, motion.climb ? 1 : 0, 9, dt);
    if (motion.climb) this.held = motion.climb;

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

    const pose: Pose = {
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
      recline: 0,
    };
    if (motion.rest) return blend(pose, resting(motion.rest, Math.sin(this.time * 1.4)), motion.rest.settled);
    return this.rope < 0.001 ? pose : blend(pose, climbing(this.held), this.rope);
  }
}

/** Hand over hand, with the rope held between the feet. */
function climbing({ along, tuck, reach }: { along: number; tuck: number; reach: number }): Pose {
  const pull = Math.sin((along / HAND_OVER_HAND) * Math.PI * 2);
  const arms = lerp(1.35, 2.45, reach);
  return {
    bodyHeight: Math.abs(pull) * 0.02,
    lean: 0.06,
    twist: pull * 0.09,
    headTilt: lerp(0, 0.16, reach),
    leftThigh: lerp(0.75 - pull * 0.28, 1.55, tuck),
    rightThigh: lerp(0.75 + pull * 0.28, 1.45, tuck),
    leftKnee: lerp(-1.25 + pull * 0.3, -1.95, tuck),
    rightKnee: lerp(-1.25 - pull * 0.3, -1.8, tuck),
    leftArm: arms + pull * 0.36,
    rightArm: arms - pull * 0.36,
    // Inwards, to where the rope is.
    armSpread: -0.42,
    elbows: 0.45,
    recline: 0,
  };
}

/** Sitting with hands on knees, or on the back with hands folded and one knee up, or between the two. */
function resting({ recline, hips }: Posture, breath: number): Pose {
  const sitting: Pose = {
    bodyHeight: hips - HIP_HEIGHT,
    lean: -0.06 + breath * 0.008,
    twist: 0,
    headTilt: 0.04 + breath * 0.012,
    leftThigh: 1.12,
    rightThigh: 1.06,
    leftKnee: -1.14,
    rightKnee: -1.0,
    leftArm: 0.5,
    rightArm: 0.48,
    armSpread: 0.05,
    elbows: 0.3 + breath * 0.01,
    recline: 0,
  };
  const lying: Pose = {
    ...sitting,
    lean: breath * 0.006,
    headTilt: -0.2 + breath * 0.008,
    leftThigh: 0.02,
    rightThigh: 0.62,
    leftKnee: -0.04,
    rightKnee: -1.24,
    leftArm: 0.2,
    rightArm: 0.17,
    armSpread: -0.2,
    elbows: 0.32 + breath * 0.02,
    recline: Math.PI / 2,
  };
  return blend(sitting, lying, recline);
}

function blend(from: Pose, to: Pose, amount: number): Pose {
  const mixed = { ...from };
  for (const joint of Object.keys(mixed) as (keyof Pose)[]) mixed[joint] = lerp(from[joint], to[joint], amount);
  return mixed;
}
