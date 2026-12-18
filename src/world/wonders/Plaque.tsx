import { PALETTE } from '@/art/palette';
import { Interactable } from '@/systems/interaction/Interactable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { openHistory } from './HistoryPanel';
import { spaceOf, type Lore } from './lore/lore';

interface PlaqueProps {
  lore: Lore;
  /** Which of the Wonder's spaces it explains. */
  space: string;
  /** On the floor, at the foot of the wall it hangs on, or where its post stands. */
  position: readonly [number, number, number];
  /** The way the plate faces. Zero faces +Z. */
  yaw?: number;
  /** On a wall, or on a post of its own in the open. */
  mount?: 'wall' | 'post';
}

const PLATE_HEIGHT = 1.3;

/**
 * A small brass plate beside a space inside a Wonder. Reading it opens the
 * Wonder's history at that space, with a label saying how much of it is known.
 */
export function Plaque({ lore, space, position, yaw = 0, mount = 'wall' }: PlaqueProps) {
  const found = spaceOf(lore, space);
  if (!found) throw new Error(`${lore.name} has no space called ${space}`);
  const out = mount === 'wall' ? 0.03 : 0.12;
  const blocks: Block[] = [
    ...(mount === 'post'
      ? [
          { at: [0, 0, 0], size: [0.5, 0.15, 0.4], color: PALETTE.stoneDark, wear: 0.02 } as Block,
          { at: [0, 0.15, 0], size: [0.16, PLATE_HEIGHT - 0.35, 0.16], color: PALETTE.bronzeShade, solid: false } as Block,
        ]
      : []),
    { at: [0, PLATE_HEIGHT - 0.24, out], size: [0.52, 0.42, 0.04], color: PALETTE.stoneDark, solid: false },
    { at: [0, PLATE_HEIGHT - 0.2, out + 0.025], size: [0.44, 0.34, 0.02], color: PALETTE.brass, solid: false },
    ...[0.06, -0.02, -0.1].map((line): Block => ({ at: [0, PLATE_HEIGHT + line - 0.05, out + 0.04], size: [0.32, 0.025, 0.01], color: PALETTE.ink, solid: false })),
  ];
  return (
    <Interactable
      id={`${lore.place}.${space}.plaque`}
      prompt={`Read about ${found.name}`}
      position={position}
      rotation={yaw}
      focusOffset={[0, PLATE_HEIGHT - 0.05, out]}
      bodyRadius={0.3}
      markerOffset={0.4}
      onInteract={() => openHistory(lore, space)}
    >
      <Blocks blocks={blocks} />
    </Interactable>
  );
}
