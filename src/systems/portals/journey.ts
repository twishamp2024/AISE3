import { clamp, moveTowards, smoothstep } from '@/lib/math';
import type { TravelPhase } from './travelStore';

/** Seconds. */
export const JOURNEY = {
  depart: 1.5,
  /** Long enough to enjoy the vortex, even when the place is already loaded. */
  crossMinimum: 2,
  /** Hidden frames for the new place to build shaders and settle. */
  settle: 0.45,
  arrive: 1.5,
} as const;

/** The vortex starts to close in at this fraction of the departure. */
const COVER_FROM = 0.68;

export interface JourneyFrame {
  phase: TravelPhase;
  /** Seconds since this phase began. */
  elapsed: number;
  /** Seconds since the destination was ready, or null if it is not. */
  readyFor: number | null;
}

/** The phase that should follow, or null to stay in this one. */
export function nextPhase({ phase, elapsed, readyFor }: JourneyFrame): TravelPhase | null {
  switch (phase) {
    case 'departing':
      return elapsed >= JOURNEY.depart ? 'crossing' : null;
    case 'crossing': {
      const settled = readyFor !== null && readyFor >= JOURNEY.settle;
      return settled && elapsed >= JOURNEY.crossMinimum ? 'arriving' : null;
    }
    case 'arriving':
      return elapsed >= JOURNEY.arrive ? 'idle' : null;
    default:
      return null;
  }
}

/** How much of the view the vortex covers, from 0 to 1. */
export function coverAt(phase: TravelPhase, elapsed: number, previous: number, dt: number): number {
  switch (phase) {
    case 'departing':
      return smoothstep(COVER_FROM, 1, elapsed / JOURNEY.depart);
    case 'crossing':
      return 1;
    case 'arriving':
      return 1 - smoothstep(0, 0.7, elapsed / JOURNEY.arrive);
    default:
      // Reached directly only if a journey fails, so it clears gently.
      return moveTowards(previous, 0, dt * 2);
  }
}

/** How far the camera has been drawn from its framing towards the portal. */
export const pullAt = (elapsed: number) => clamp(elapsed / JOURNEY.depart, 0, 1) ** 2.6;
