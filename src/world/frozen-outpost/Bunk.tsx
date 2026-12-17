import { useEffect, useRef } from 'react';
import { PALETTE } from '@/art/palette';
import { Interactable } from '@/systems/interaction/Interactable';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { beginRest } from '@/systems/resting/rester';
import type { Rest } from '@/systems/resting/restState';
import { closePanel } from '@/systems/session/panels';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { LIE, SIT } from './bunkRest';
import { BUNK } from './cabinLayout';
import './cabin.css';

/** With a folded blanket and a pillow. */
const BLOCKS: Block[] = [
  { at: [0, 0, 0], size: [BUNK.width, 0.42, BUNK.length], color: PALETTE.woodDark },
  { at: [0, 0.42, 0], size: [0.98, 0.14, 1.96], color: PALETTE.canvas },
  { at: [0, BUNK.blanket - 0.12, -0.3], size: [1.04, 0.12, 1.3], color: PALETTE.scarf, solid: false },
  { at: [0, 0.56, 0.7], size: [0.75, 0.15, 0.4], color: PALETTE.snowField, solid: false },
];

const CHOICES: readonly { label: string; rest: Rest }[] = [
  { label: 'Sit', rest: SIT },
  { label: 'Lie down', rest: LIE },
];

function BunkChoice() {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  const choose = (rest: Rest) => {
    closePanel();
    beginRest(rest);
  };

  return (
    <section className="cabin-panel bunk" role="dialog" aria-labelledby="bunk-heading">
      <h2 id="bunk-heading">The bunk</h2>
      <div className="bunk-choices">
        {CHOICES.map(({ label, rest }, index) => (
          <button key={label} ref={index === 0 ? first : undefined} type="button" className="action" onClick={() => choose(rest)}>
            {label}
          </button>
        ))}
        <button type="button" className="quiet" onClick={closePanel}>
          Step away <kbd>E</kbd>
        </button>
      </div>
    </section>
  );
}

/** Somewhere to sit for a while, or to lie and listen to the stove. */
export function Bunk() {
  return (
    <Interactable
      id="frozen-outpost.bunk"
      prompt="Rest on the bunk"
      position={[BUNK.x, 0, BUNK.z]}
      focusOffset={[0.2, 0.62, 0.2]}
      // Near enough that nothing stands between the explorer and the way in.
      reach={1.75}
      bodyRadius={0.9}
      markerOffset={0.5}
      onInteract={() => useInteractionStore.getState().openControls(BunkChoice)}
    >
      <Blocks blocks={BLOCKS} />
    </Interactable>
  );
}
