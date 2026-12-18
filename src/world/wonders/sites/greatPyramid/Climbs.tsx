import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { Climbable } from '@/systems/climbing/Climbable';
import type { Climb } from '@/systems/climbing/climbPath';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { CLIMBS, CORRIDOR_CLIMB, VYSE_CLIMBS, WELL_LOWER, WELL_UPPER } from './layout';

/** The wells have ropes; everything else a ladder, apart from the scramble up the face. */
const isRope = (climb: Climb) => climb === WELL_UPPER || climb === WELL_LOWER;

/** A ladder of two rails and rungs, or a knotted rope, from the top of a climb to its foot. */
function fixture(climb: Climb): Block[] {
  const [x, y, z] = climb.top.origin;
  const foot = climb.path[climb.path.length - 1].at[1];
  if (climb === CORRIDOR_CLIMB) return [];
  const length = -foot + 0.4;
  if (isRope(climb)) {
    const hang = climb.path[2].at[2];
    return [{ at: [x, y + foot, z + hang * 0.35], size: [0.06, length, 0.06], color: PALETTE.rope, solid: false }];
  }
  const side = Math.sign(climb.path[0].at[2]);
  const face = z + side * 0.12;
  return [
    ...[-0.24, 0.24].map((dx): Block => ({ at: [x + dx, y + foot, face], size: [0.07, length, 0.07], color: PALETTE.woodDark, solid: false })),
    ...Array.from({ length: Math.floor(length / 0.35) }, (_, index): Block => ({
      at: [x, y + foot + 0.3 + index * 0.35, face], size: [0.48, 0.05, 0.05], color: PALETTE.wood, solid: false,
    })),
  ];
}

const prompts: Record<string, [down: string, up: string]> = {
  'great-pyramid.corridor': ['Climb down to the entrance', 'Climb up into the gap above the chevrons'],
  'great-pyramid.davison': ['Climb down to the Great Step', 'Climb the ladder to Davison’s hole'],
  'great-pyramid.well-upper': ['Climb down the well shaft', 'Climb up the well shaft'],
  'great-pyramid.well-lower': ['Climb down the lower well', 'Climb up the well to the grotto'],
};

/** Every ladder, rope and scramble inside the pyramid, with a way on at each end. */
export function Climbs() {
  const blocks = useMemo(() => CLIMBS.flatMap(fixture), []);
  return (
    <>
      <Blocks blocks={blocks} />
      {CLIMBS.map((climb) => {
        const [down, up] = prompts[climb.id] ?? ['Climb down the ladder', 'Climb up the ladder'];
        const far = climb === CORRIDOR_CLIMB ? 4.4 : 2.7;
        // In a relieving chamber the way down and the way up are the same shaft: look down into
        // the hole in the floor to climb down, and up into the one in the ceiling to climb up.
        const stacked = VYSE_CLIMBS.includes(climb);
        return [
          <Climbable key={`${climb.id}.top`} id={`${climb.id}.top`} climb={climb} leads="down" prompt={down} reach={far} eyeLevel={stacked ? 0.2 : undefined} />,
          <Climbable key={`${climb.id}.bottom`} id={`${climb.id}.bottom`} climb={climb} leads="up" prompt={up} eyeLevel={stacked ? 2.4 : undefined} />,
        ];
      })}
    </>
  );
}
