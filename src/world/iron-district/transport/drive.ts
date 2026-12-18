import { clamp, smoothstep } from '@/lib/math';

/*
 * The factory's journey as a timeline, with no React, Three.js or physics, so
 * that every moment of it can be tested.
 *
 * - `sealing`: the doors and shutters close, and the machines wind down.
 * - `rising`: weight fades away. Loose things lift off the floor.
 * - `travelling`: the factory moves. Halfway, the place outside changes.
 * - `landing`: weight comes back, and loose things fall and settle.
 * - `opening`: the doors and shutters open, and the explorer may get up.
 */
export type DrivePhase = 'idle' | 'sealing' | 'rising' | 'travelling' | 'landing' | 'opening';

export const DURATION = {
  sealing: 4,
  rising: 3,
  travelling: 7,
  landing: 3,
  opening: 3.5,
} as const satisfies Record<Exclude<DrivePhase, 'idle'>, number>;

/** Seconds into `travelling` when the place changes, behind the brightest light. */
export const CHANGE_AT = 3.4;
/** Longest wait at the change for a slow download, before the factory gives up and comes down. */
export const LONGEST_WAIT = 20;

const ORDER: readonly DrivePhase[] = ['idle', 'sealing', 'rising', 'travelling', 'landing', 'opening'];

/** Where a journey has got to. */
export interface DriveMoment {
  phase: DrivePhase;
  elapsed: number;
  /** True once the place outside has changed, or the factory has given up on changing it. */
  changed: boolean;
}

/** The phase that follows, or null to stay. Travelling lasts until the change has happened. */
export function nextPhase({ phase, elapsed, changed }: DriveMoment): DrivePhase | null {
  if (phase === 'idle') return null;
  if (phase === 'travelling' && !changed) return null;
  if (elapsed < DURATION[phase]) return null;
  return ORDER[(ORDER.indexOf(phase) + 1) % ORDER.length];
}

/** How closed the doors and shutters are, from 0 (open) to 1 (sealed). */
export function closedAt(phase: DrivePhase, elapsed: number): number {
  if (phase === 'idle') return 0;
  if (phase === 'sealing') return smoothstep(0.3, DURATION.sealing - 0.4, elapsed);
  if (phase === 'opening') return 1 - smoothstep(0.4, DURATION.opening, elapsed);
  return 1;
}

/** How much weight things have, from 0 to 1. */
export function weightAt(phase: DrivePhase, elapsed: number): number {
  if (phase === 'rising') return 1 - smoothstep(0, DURATION.rising * 0.8, elapsed);
  if (phase === 'travelling') return 0;
  // It comes back quickly, so that things fall rather than sink.
  if (phase === 'landing') return smoothstep(0, 0.5, elapsed);
  return 1;
}

/** How high the seated explorer drifts above the stool, in metres. `time` makes it sway. */
export function liftAt(phase: DrivePhase, elapsed: number, time: number): number {
  const weightless = 1 - weightAt(phase, elapsed);
  return weightless * (0.16 + Math.sin(time * 1.3) * 0.05);
}

/** How brightly the factory hums, from 0 to 1. Highest around the change of place. */
export function driveAt(phase: DrivePhase, elapsed: number, changed: boolean): number {
  if (phase === 'rising') return 0.4 * smoothstep(0, DURATION.rising, elapsed);
  if (phase === 'travelling') {
    const fade = changed ? 1 - smoothstep(DURATION.travelling - 2, DURATION.travelling, elapsed) : 1;
    return 0.4 + 0.6 * smoothstep(0, CHANGE_AT, elapsed) * fade;
  }
  if (phase === 'landing') return 0.4 * (1 - smoothstep(0, DURATION.landing, elapsed));
  return 0;
}

/** How much a flash of light covers the view. Full at the change of place. */
export function veilAt(phase: DrivePhase, elapsed: number, changed: boolean): number {
  if (phase !== 'travelling') return 0;
  if (!changed) return smoothstep(CHANGE_AT - 1, CHANGE_AT, elapsed);
  return 1 - smoothstep(CHANGE_AT, CHANGE_AT + 1.2, Math.max(elapsed, CHANGE_AT));
}

/** How far the whole journey has come, from 0 to 1, for the progress bar. */
export function progressAt(phase: DrivePhase, elapsed: number): number {
  const phases = ORDER.slice(1, -1) as readonly Exclude<DrivePhase, 'idle' | 'opening'>[];
  const total = phases.reduce((sum, name) => sum + DURATION[name], 0);
  const index = phases.indexOf(phase as (typeof phases)[number]);
  if (index < 0) return phase === 'opening' ? 1 : 0;
  const before = phases.slice(0, index).reduce((sum, name) => sum + DURATION[name], 0);
  return clamp((before + Math.min(elapsed, DURATION[phases[index]])) / total, 0, 1);
}

/** While these last, the explorer stays in the seat and the console is locked. */
export const holdsSeat = (phase: DrivePhase) => phase !== 'idle' && phase !== 'opening';
