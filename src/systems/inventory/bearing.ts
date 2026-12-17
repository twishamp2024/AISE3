import type { PortalPlacement } from '@/systems/dimensions/place';
import { angleDelta } from '@/lib/math';
import { headingOf } from '@/systems/player/locomotion';

/**
 * How far to turn to face the nearest portal, in radians. Positive is to the
 * right, as on a compass face. Null if this place has no portals.
 */
export function turnToPortal(
  portals: readonly Pick<PortalPlacement, 'position'>[], from: { x: number; z: number }, viewYaw: number,
): number | null {
  let nearest: { x: number; z: number } | null = null;
  for (const { position: [x, , z] } of portals) {
    const offset = { x: x - from.x, z: z - from.z };
    if (!nearest || Math.hypot(offset.x, offset.z) < Math.hypot(nearest.x, nearest.z)) nearest = offset;
  }
  // Headings grow to the left.
  return nearest && -angleDelta(viewYaw, headingOf(nearest));
}
