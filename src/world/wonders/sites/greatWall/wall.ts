import type { Block } from '@/world/shared/Blocks';
import { hollowTower, platformTower, ruinedTower, scrub, wallRun } from './forms';
import { JOINTS, RUNS, type RunId } from './layout';

/*
 * The Great Wall itself: every stretch from the far west to the far east,
 * and the tower or platform at each joint. The fort's corners are joints too,
 * but the fort builds those itself.
 */

export function wall(): Block[] {
  const blocks: Block[] = [];
  for (const id of Object.keys(RUNS) as RunId[]) blocks.push(...wallRun(id));
  for (const joint of Object.values(JOINTS)) {
    if (joint.kind === 'hollow') blocks.push(...hollowTower(joint));
    if (joint.kind === 'platform') blocks.push(...platformTower(joint));
    if (joint.kind === 'ruin') blocks.push(...ruinedTower(joint));
  }
  blocks.push(...scrub(RUNS.wild, 26, 1), ...scrub(RUNS.farEast, 14, 2));
  return blocks;
}
