import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { BoxGeometry, OctahedronGeometry, type Mesh } from 'three';
import { paint, place } from '@/art/geometry';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Interactable } from '@/systems/interaction/Interactable';
import { useJournalStore } from '@/systems/journal/journalStore';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { openHistory } from './HistoryPanel';
import { loreId, type Lore } from './lore/lore';

interface DiscoveryProps {
  lore: Lore;
  /** Where the stone stands, on the ground. */
  position: readonly [number, number, number];
  /** The way the plate faces. Zero faces +Z. */
  yaw?: number;
  stone?: string;
}

/**
 * A marker stone with a brass plate, the same at every Wonder so it is easy to
 * spot. Reading it is how a Wonder gets into the journal: arriving is not enough.
 */
export function Discovery({ lore, position, yaw = 0, stone = PALETTE.stone }: DiscoveryProps) {
  const known = useJournalStore((state) => state.entries.some(({ id }) => id === loreId(lore)));
  const blocks: Block[] = [
    { at: [0, 0, 0], size: [1.1, 0.25, 0.8], color: PALETTE.stoneDark, wear: 0.03 },
    { at: [0, 0.25, -0.05], size: [0.8, 0.85, 0.5], taper: 0.85, color: stone, wear: 0.03 },
    { at: [0, 1.02, 0.12], size: [0.74, 0.05, 0.46], tilt: [0.55, 0], color: PALETTE.brass, solid: false },
  ];
  const crystal = useRef<Mesh>(null);
  const shape = useDisposable(() => place(paint(new OctahedronGeometry(0.11), PALETTE.rune, 0), { scale: [1, 1.5, 1] }));
  const lines = useDisposable(() =>
    paint(new BoxGeometry(0.5, 0.02, 0.012), PALETTE.ink, 0),
  );

  useFrame(({ clock }) => {
    if (!crystal.current) return;
    crystal.current.rotation.y = clock.elapsedTime * 0.8;
    crystal.current.position.y = 1.55 + Math.sin(clock.elapsedTime * 1.6) * 0.05;
  });

  return (
    <Interactable
      id={loreId(lore)}
      prompt={known ? `Read about ${lore.name} again` : `Study ${lore.name}`}
      position={position}
      rotation={yaw}
      focusOffset={[0, 1, 0.1]}
      bodyRadius={0.55}
      markerOffset={0.75}
      onInteract={() => openHistory(lore)}
    >
      <Blocks blocks={blocks} />
      {/* Lines of writing, lying on the sloping plate */}
      {[-0.12, 0, 0.12].map((along) => (
        <mesh
          key={along}
          geometry={lines}
          material={radiantMaterial}
          position={[0, 1.085 - along * Math.sin(0.55), 0.12 + along * Math.cos(0.55)]}
          rotation-x={0.55}
        />
      ))}
      <mesh ref={crystal} geometry={shape} material={radiantMaterial} position={[0, 1.55, -0.05]} visible={!known} />
    </Interactable>
  );
}
