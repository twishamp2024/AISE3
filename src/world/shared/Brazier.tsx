import { CylinderCollider } from '@react-three/rapier';
import { useState } from 'react';
import { CylinderGeometry } from 'three';
import { merge, paint, place, roughen, type FacetColor } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { Interactable } from '@/systems/interaction/Interactable';
import { Flames } from './Flames';

const HEIGHT = 1;

interface BrazierProps {
  id: string;
  position: readonly [number, number, number];
  color: FacetColor;
}

/** A stone fire bowl the explorer can light and put out. */
export function Brazier({ id, position, color }: BrazierProps) {
  const [lit, setLit] = useState(false);
  const geometry = useDisposable(() =>
    merge([
      place(paint(roughen(new CylinderGeometry(0.2, 0.36, 0.72, 6), 0.03, 4), color), { at: [0, 0.36, 0] }),
      place(paint(roughen(new CylinderGeometry(0.5, 0.24, 0.3, 8), 0.02, 5), color), { at: [0, 0.86, 0] }),
      place(paint(new CylinderGeometry(0.38, 0.38, 0.03, 8), PALETTE.ink), { at: [0, HEIGHT + 0.01, 0] }),
    ]),
  );
  return (
    <Interactable
      id={id}
      prompt={lit ? 'Put out the brazier' : 'Light the brazier'}
      position={position}
      focusOffset={[0, HEIGHT + 0.15, 0]}
      markerOffset={0.85}
      sound={lit ? 'hush' : 'spark'}
      onInteract={() => setLit(!lit)}
    >
      <mesh geometry={geometry} material={facetMaterial} castShadow receiveShadow />
      <group position-y={HEIGHT - 0.08}>
        <Flames lit={lit} intensity={9} reach={12} />
      </group>
      <CylinderCollider
        args={[HEIGHT / 2, 0.42]}
        position={[0, HEIGHT / 2, 0]}
        collisionGroups={ColliderGroup.solid}
      />
    </Interactable>
  );
}
