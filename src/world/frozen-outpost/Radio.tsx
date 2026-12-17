import { useEffect } from 'react';
import { PALETTE } from '@/art/palette';
import { installRadio } from '@/systems/audio/radio';
import { Interactable } from '@/systems/interaction/Interactable';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { CABIN, DESK, FLOOR_LIFT, toWorld } from './cabinLayout';
import { RadioPanel } from './RadioPanel';
import { SONGS } from './songs';

const BLOCKS: Block[] = [
  { at: [0, 0, 0], size: [0.72, 0.4, 0.34], color: PALETTE.steel },
  { at: [-0.14, 0.1, 0.16], size: [0.34, 0.22, 0.04], color: PALETTE.ink, solid: false },
  { at: [0.2, 0.22, 0.16], size: [0.13, 0.05, 0], sides: 8, tilt: [Math.PI / 2, 0], color: PALETTE.brass, solid: false },
  { at: [0.2, 0.08, 0.16], size: [0.08, 0.05, 0], sides: 8, tilt: [Math.PI / 2, 0], color: PALETTE.brass, solid: false },
  { at: [0.3, 0.4, -0.1], size: [0.02, 0.6, 0.02], color: PALETTE.steelDark, solid: false },
];

const AT = { x: DESK.x + 0.55, y: DESK.top, z: DESK.z - 0.07 };

/** On the desk. It plays five songs, and still picks up the weather. */
export function Radio() {
  useEffect(() => {
    const [x, z] = toWorld(AT.x, AT.z);
    return installRadio(SONGS, [x, CABIN.height + FLOOR_LIFT + AT.y + 0.2, z]);
  }, []);

  return (
    <Interactable
      id="frozen-outpost.radio"
      prompt="Use the radio"
      position={[AT.x, AT.y, AT.z]}
      rotation={-0.2}
      focusOffset={[0, 0.25, 0.1]}
      bodyRadius={0.6}
      markerOffset={0.45}
      onInteract={() => useInteractionStore.getState().openControls(RadioPanel)}
    >
      <Blocks blocks={BLOCKS} />
    </Interactable>
  );
}
