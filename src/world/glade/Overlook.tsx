import { CylinderCollider } from '@react-three/rapier';
import { CylinderGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { Interactable } from '@/systems/interaction/Interactable';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { OVERLOOK } from './layout';
import { terrainHeight } from './terrain';

const BENCH: Block[] = [
  { at: [0, 0.42, 0], size: [1.7, 0.1, 0.5], color: PALETTE.wood, wear: 0.015 },
  { at: [-0.6, -0.2, 0], size: [0.24, 0.62, 0.4], color: PALETTE.stoneDark, wear: 0.04 },
  { at: [0.6, -0.2, 0], size: [0.24, 0.62, 0.4], color: PALETTE.stoneDark, wear: 0.04 },
];

function telescopeGeometry() {
  const legs = [0, 1, 2].map((index) => {
    const angle = (index / 3) * Math.PI * 2 + 0.5;
    // Two steps: lean the leg outwards, then turn it into place.
    const leg = place(paint(new CylinderGeometry(0.03, 0.045, 1.28, 5), PALETTE.woodDark), {
      at: [0, 0.6, 0.26],
      rotate: [-0.42, 0, 0],
    });
    return place(leg, { rotate: [0, angle, 0] });
  });
  const tube = [
    place(paint(new CylinderGeometry(0.1, 0.1, 0.75, 8), PALETTE.brass), { at: [0, 0.2, 0] }),
    place(paint(new CylinderGeometry(0.13, 0.13, 0.12, 8), PALETTE.iron), { at: [0, 0.6, 0] }),
    place(paint(new CylinderGeometry(0.11, 0.11, 0.02, 8), PALETTE.glass), { at: [0, 0.67, 0] }),
    place(paint(new CylinderGeometry(0.075, 0.075, 0.45, 8), PALETTE.iron), { at: [0, -0.35, 0] }),
    place(paint(new CylinderGeometry(0.09, 0.06, 0.1, 8), PALETTE.brass), { at: [0, -0.6, 0] }),
  ].map((part) => place(part, { at: [0, 1.36, 0], rotate: [-1.18, 0, 0] }));
  return merge([
    ...legs,
    place(paint(new CylinderGeometry(0.09, 0.11, 0.16, 6), PALETTE.iron), { at: [0, 1.22, 0] }),
    ...tube,
  ]);
}

/** The hilltop: a telescope aimed at the ringed giant, and somewhere to sit. */
export function Overlook() {
  const openInspection = useInteractionStore((state) => state.openInspection);
  const geometry = useDisposable(telescopeGeometry);
  const { x, z } = OVERLOOK;
  const benchAt = [x + 1.9, terrainHeight(x + 1.9, z + 1), z + 1] as const;

  return (
    <>
      <Interactable
        id="glade.telescope"
        prompt="Look through the telescope"
        position={[x, terrainHeight(x, z) - 0.03, z]}
        rotation={-0.24}
        focusOffset={[0, 1.35, 0]}
        onInteract={() =>
          openInspection({
            title: 'Through the telescope',
            text: [
              'The ringed giant fills the lens. Its rings are not dust. They are thousands of small islands, each with its own weather.',
              'On one of them, a point of light blinks slowly. It looks a lot like a campfire.',
            ],
          })
        }
      >
        <mesh geometry={geometry} material={facetMaterial} castShadow receiveShadow />
        <CylinderCollider
          args={[0.7, 0.35]}
          position={[0, 0.7, 0]}
          collisionGroups={ColliderGroup.solid}
        />
      </Interactable>
      <group position={benchAt} rotation-y={0.3}>
        <Blocks blocks={BENCH} />
      </group>
    </>
  );
}
