import type { ComponentType } from 'react';
import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import type { PlaceId } from './catalogue';

/** Where the explorer stands, and which way they face. */
export interface Pose {
  position: readonly [x: number, y: number, z: number];
  heading: number;
}

export interface PortalPlacement {
  position: readonly [x: number, y: number, z: number];
  /** Rotation about the vertical axis. Zero faces +Z. */
  rotation: number;
  /** Set in the Nexus, where each portal belongs to a single dimension. */
  leadsTo?: PlaceId;
}

/** The default export of every module in `src/world/<place>/index.ts`. */
export interface PlaceDefinition {
  World: ComponentType;
  /** One per dimension, five in the Nexus, and none in a world beneath another. */
  portals: readonly PortalPlacement[];
  /** Where a new game begins, and the way out of a place with no portal. Without it, arrivals use the portal. */
  start?: Pose;
  waterLevel?: number;
  /** Falling below this height returns the explorer to where they came in. Without it, `PLAYER.respawnBelow`. */
  respawnBelow?: number;
  /** Height of the ground. Without it, nothing can be added here by other extensions. */
  height?: (x: number, z: number) => number;
  /** The wind, music and life of this place, and what its ground is made of. */
  soundscape: SoundscapeSpec;
}

/** How the explorer came to be here. */
export type Arrival =
  | { by: 'start' }
  | { by: 'portal'; from: PlaceId }
  /** On foot, along a climb that joins two places. The pose is where that climb ends. */
  | { by: 'passage'; pose: Pose }
  | { by: 'resume'; pose: Pose };

/** Distance in front of the portal at which travellers step out. */
const EMERGE_DISTANCE = 1.25;

/** A portal's outward direction is +Z, while a heading of zero looks down -Z. */
export const portalHeading = (portal: PortalPlacement) => portal.rotation + Math.PI;

export function emergePose(portal: PortalPlacement): Pose {
  const [x, y, z] = portal.position;
  return {
    position: [
      x + Math.sin(portal.rotation) * EMERGE_DISTANCE,
      y + 0.4,
      z + Math.cos(portal.rotation) * EMERGE_DISTANCE,
    ],
    heading: portalHeading(portal),
  };
}

/** Decides where the explorer appears. */
export function resolveArrival(place: PlaceDefinition, arrival: Arrival): Pose {
  if (arrival.by === 'resume' || arrival.by === 'passage') return arrival.pose;
  if (arrival.by === 'start' && place.start) return place.start;
  const { from } = arrival.by === 'portal' ? arrival : { from: null };
  // In the Nexus, step out of the portal that belongs to the place you left.
  const portal = place.portals.find(({ leadsTo }) => leadsTo === from) ?? place.portals[0];
  if (portal) return emergePose(portal);
  if (place.start) return place.start;
  throw new Error('A place needs a portal or a start position.');
}
