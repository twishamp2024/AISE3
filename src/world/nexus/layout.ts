import type { Pose, PortalPlacement } from '@/systems/dimensions/place';
import { DIMENSION_IDS } from '@/systems/dimensions/catalogue';

/** Platform radius, and the edge the explorer cannot step over. */
export const PLATFORM_RADIUS = 21;
export const EDGE_RADIUS = 19.6;
export const PORTAL_DISTANCE = 15.5;

/** Clockwise from north, one fifth of a turn apart. */
export const portalAngle = (index: number) => (index / DIMENSION_IDS.length) * Math.PI * 2;

export const NEXUS_PORTALS: readonly PortalPlacement[] = DIMENSION_IDS.map((leadsTo, index) => {
  const angle = portalAngle(index);
  return {
    position: [Math.sin(angle) * PORTAL_DISTANCE, 0, -Math.cos(angle) * PORTAL_DISTANCE],
    // Every portal faces the middle.
    rotation: -angle,
    leadsTo,
  };
});

/** To one side, so the heart of the Nexus does not hide any portal. */
export const NEXUS_START: Pose = { position: [-3.2, 0.05, 7.4], heading: -0.16 };
