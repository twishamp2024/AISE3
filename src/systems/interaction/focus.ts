import type { InteractionTarget } from './interactionRegistry';

interface Point {
  x: number;
  y: number;
  z: number;
}

/** Roughly 55 degrees either side of the view direction. */
const MIN_FACING = 0.57;
/** Keeps the current choice when two objects score almost equally. */
const STICKINESS = 0.12;

/**
 * Chooses what E would act on: the in-reach object nearest the middle of the
 * view, with closeness as the tie-breaker. Returns null when nothing qualifies.
 */
export function chooseFocus(
  targets: Iterable<InteractionTarget>,
  viewer: { feet: Point; eye: Point; direction: Point },
  currentId: string | null,
  isVisible: (target: InteractionTarget) => boolean,
): InteractionTarget | null {
  const candidates: { target: InteractionTarget; score: number }[] = [];

  for (const target of targets) {
    const distance = Math.hypot(target.point.x - viewer.feet.x, target.point.z - viewer.feet.z);
    const climb = Math.abs(target.point.y - viewer.feet.y);
    if (distance > target.reach || climb > target.reach + 1) continue;

    const x = target.point.x - viewer.eye.x;
    const y = target.point.y - viewer.eye.y;
    const z = target.point.z - viewer.eye.z;
    const length = Math.hypot(x, y, z) || 1;
    const { direction } = viewer;
    const facing = (x * direction.x + y * direction.y + z * direction.z) / length;
    if (facing < MIN_FACING) continue;

    const closeness = 1 - distance / target.reach;
    const bonus = target.id === currentId ? STICKINESS : 0;
    candidates.push({ target, score: facing + closeness * 0.4 + bonus });
  }

  candidates.sort((a, b) => b.score - a.score);
  // Visibility needs a physics query, so test only as many as necessary.
  return candidates.find(({ target }) => isVisible(target))?.target ?? null;
}
