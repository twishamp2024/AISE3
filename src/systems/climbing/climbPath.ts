import { angleDelta, clamp, lerp, moveTowards } from '@/lib/math';

/*
 * A climb is described once, in its own coordinates: the rope hangs on the
 * vertical axis and y = 0 is the ground at the top. Each place it touches says
 * where that origin stands. Nothing here knows about React, Three.js or Rapier.
 */

export type Point = readonly [x: number, y: number, z: number];

/** Where the explorer's feet pass. The path is drawn for someone who starts on the +Z side. */
export interface ClimbPoint {
  at: Point;
  /** Legs drawn up, to clear something such as a rim. From 0 to 1. */
  tuck?: number;
  /** Arms overhead, from 0 to 1. Lower them where something hangs above. */
  reach?: number;
  /** How far down the view tips, in radians, when there is nothing to steer it. */
  tip?: number;
  /**
   * Where the third-person camera must be when the explorer is here. Needed only
   * in places too tight for it to find its own way.
   */
  camera?: Point;
}

export interface ClimbEnd {
  /** The id of the place this end stands in. */
  place: string;
  /** Where the climb's own origin is in that place. */
  origin: Point;
}

export interface Climb {
  id: string;
  /** From standing at the top to standing at the bottom. */
  path: readonly ClimbPoint[];
  top: ClimbEnd;
  bottom: ClimbEnd;
  /**
   * Height of the feet at which one place gives way to the other. Both must look
   * the same from there. Not needed if both ends are in one place.
   */
  seam?: number;
  /** Directions it can be entered from, as turns about the rope. */
  sides: readonly number[];
}

export type ClimbDirection = 'down' | 'up';

/** Corners of the path are rounded over this distance, and the camera's over more. */
const ROUNDING = 0.16;
const CAMERA_ROUNDING = 0.45;
const SAMPLES = [-1, -0.5, 0, 0.5, 1] as const;

/** What the path says about one spot. */
export interface ClimbSpot {
  position: [number, number, number];
  tuck: number;
  reach: number;
  tip: number;
  camera: [number, number, number];
  /** How much the camera is held to that position, from 0 to 1. */
  guided: number;
}

/** A climb with its distances worked out. */
export class ClimbPath {
  readonly length: number;
  private readonly points: readonly ClimbPoint[];
  private readonly distances: number[] = [0];

  constructor(points: readonly ClimbPoint[]) {
    this.points = points;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1].at, points[i].at];
      this.distances.push(this.distances[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    }
    this.length = this.distances[points.length - 1];
  }

  /** Everything about the spot this far along. */
  at(along: number): ClimbSpot {
    // Rounding shrinks to nothing at both ends, so they stay where they were put.
    const room = Math.min(along, this.length - along);
    const body = this.average(along, Math.min(ROUNDING, room));
    const view = this.average(along, Math.min(CAMERA_ROUNDING, room));
    return { ...body, camera: view.camera, guided: view.guided, tip: view.tip };
  }

  /** How the body is held this far along. */
  posture(along: number): Pick<ClimbSpot, 'tuck' | 'reach'> {
    const { tuck, reach } = this.at(along);
    return { tuck, reach };
  }

  /** The first spot, from the top, where the feet are this low. */
  alongAt(height: number): number {
    for (let i = 1; i < this.points.length; i++) {
      const [from, to] = [this.points[i - 1].at[1], this.points[i].at[1]];
      if (from >= height && to <= height && from !== to) {
        return lerp(this.distances[i - 1], this.distances[i], (from - height) / (from - to));
      }
    }
    return height > 0 ? 0 : this.length;
  }

  /** How far to the nearest spot where the camera is guided. Infinite if there is none. */
  toGuided(along: number): number {
    let nearest = Infinity;
    this.points.forEach(({ camera }, index) => {
      if (camera) nearest = Math.min(nearest, Math.abs(this.distances[index] - along));
    });
    return nearest;
  }

  private average(along: number, radius: number): ClimbSpot {
    const sum: ClimbSpot = { position: [0, 0, 0], tuck: 0, reach: 0, tip: 0, camera: [0, 0, 0], guided: 0 };
    for (const offset of SAMPLES) {
      const spot = this.exact(along + offset * radius);
      for (const axis of [0, 1, 2] as const) {
        sum.position[axis] += spot.position[axis] / SAMPLES.length;
        sum.camera[axis] += spot.camera[axis] / SAMPLES.length;
      }
      for (const key of ['tuck', 'reach', 'tip', 'guided'] as const) sum[key] += spot[key] / SAMPLES.length;
    }
    return sum;
  }

  private exact(along: number): ClimbSpot {
    const distance = clamp(along, 0, this.length);
    let i = 1;
    while (i < this.points.length - 1 && this.distances[i] < distance) i++;
    const [a, b] = [this.points[i - 1], this.points[i]];
    const t = (distance - this.distances[i - 1]) / (this.distances[i] - this.distances[i - 1]);
    const between = (from: Point, to: Point): [number, number, number] =>
      [lerp(from[0], to[0], t), lerp(from[1], to[1], t), lerp(from[2], to[2], t)];
    // Beside a point with no camera of its own, the neighbour's holds and its grip fades.
    const held = a.camera ?? b.camera ?? ([0, 0, 0] as const);
    return {
      position: between(a.at, b.at),
      tuck: lerp(a.tuck ?? 0, b.tuck ?? 0, t),
      reach: lerp(a.reach ?? 1, b.reach ?? 1, t),
      tip: lerp(a.tip ?? 0, b.tip ?? 0, t),
      camera: between(held, b.camera ?? held),
      guided: lerp(a.camera ? 1 : 0, b.camera ? 1 : 0, t),
    };
  }
}

/** Turns a point about the rope, from the +Z side to another. */
export function turned([x, y, z]: Point, side: number): [number, number, number] {
  const [sin, cos] = [Math.sin(side), Math.cos(side)];
  return [x * cos + z * sin, y, z * cos - x * sin];
}

/** Which way to enter from, for someone standing at `x`, `z` from the rope. */
export function nearestSide(sides: readonly number[], x: number, z: number): number {
  const angle = Math.atan2(x, z);
  return sides.reduce((best, side) =>
    Math.abs(angleDelta(side, angle)) < Math.abs(angleDelta(best, angle)) ? side : best,
  );
}

/**
 * One step of the walk to where the climb begins. It goes around the rope, never
 * closer than that, so whatever stands about the rope is not walked through.
 */
export function walkRound(
  from: { x: number; z: number }, to: { x: number; z: number }, step: number,
): { x: number; z: number; arrived: boolean } {
  const [near, far] = [Math.hypot(from.x, from.z), Math.hypot(to.x, to.z)];
  const angle = Math.atan2(from.x, from.z);
  const turn = angleDelta(angle, Math.atan2(to.x, to.z));
  const farRound = Math.abs(turn) * far > 0.02;

  // Back off first if too close to go around, then come in while going around.
  const radius = moveTowards(near, far, step);
  const blocked = farRound && radius < far - 0.05;
  const left = blocked ? 0 : Math.max(0, step - Math.abs(radius - near) * 0.5);
  const angleNow = angle + clamp(turn, -left / Math.max(radius, 0.1), left / Math.max(radius, 0.1));
  const [x, z] = [Math.sin(angleNow) * radius, Math.cos(angleNow) * radius];
  return { x, z, arrived: Math.hypot(x - to.x, z - to.z) < 0.03 };
}
