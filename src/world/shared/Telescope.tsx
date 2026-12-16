import { CylinderCollider } from '@react-three/rapier';
import { CylinderGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { Inspectable } from '@/systems/interaction/Inspectable';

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

interface TelescopeProps {
  id: string;
  position: readonly [number, number, number];
  /** Direction it points: zero looks down -Z, and positive turns left. */
  rotation: number;
  /** What the explorer sees through it. */
  text: string[];
}

/** A brass telescope on a tripod. */
export function Telescope({ id, position, rotation, text }: TelescopeProps) {
  const geometry = useDisposable(telescopeGeometry);
  return (
    <Inspectable
      id={id}
      prompt="Look through the telescope"
      position={position}
      rotation={rotation}
      focusOffset={[0, 1.35, 0]}
      inspection={{ title: 'Through the telescope', text }}
    >
      <mesh geometry={geometry} material={facetMaterial} castShadow receiveShadow />
      <CylinderCollider
        args={[0.7, 0.35]}
        position={[0, 0.7, 0]}
        collisionGroups={ColliderGroup.solid}
      />
    </Inspectable>
  );
}
