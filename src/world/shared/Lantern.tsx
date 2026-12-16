import { useState } from 'react';
import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial, flameMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Interactable } from '@/systems/interaction/Interactable';

interface LanternProps {
  id: string;
  /** Centre of the glass. The chain reaches 0.7 m above it. */
  position: readonly [number, number, number];
  intensity?: number;
  startsLit?: boolean;
}

/** A hanging brass lantern the explorer can light and put out. */
export function Lantern({ id, position, intensity = 14, startsLit = false }: LanternProps) {
  const [lit, setLit] = useState(startsLit);
  const geometry = useDisposable(() =>
    merge([
      place(paint(new CylinderGeometry(0.015, 0.015, 0.5, 4), PALETTE.iron), { at: [0, 0.45, 0] }),
      place(paint(new CylinderGeometry(0.05, 0.17, 0.12, 6), PALETTE.brass), { at: [0, 0.2, 0] }),
      place(paint(new CylinderGeometry(0.15, 0.12, 0.06, 6), PALETTE.brass), { at: [0, -0.17, 0] }),
      ...[0, 1, 2].map((index) => {
        const angle = (index / 3) * Math.PI * 2;
        return place(paint(new CylinderGeometry(0.012, 0.012, 0.32, 3), PALETTE.brass), {
          at: [Math.cos(angle) * 0.12, 0, Math.sin(angle) * 0.12],
        });
      }),
    ]),
  );
  const core = useDisposable(() => new IcosahedronGeometry(0.085, 0));

  return (
    <Interactable
      id={id}
      prompt={lit ? 'Put out the lantern' : 'Light the lantern'}
      position={position}
      focusOffset={[0, 0, 0]}
      bodyRadius={0.3}
      sound={lit ? 'hush' : 'spark'}
      onInteract={() => setLit(!lit)}
    >
      <mesh geometry={geometry} material={facetMaterial} castShadow />
      <mesh geometry={core} material={flameMaterial} visible={lit} />
      {/* Always present: adding or removing lights would recompile shaders. */}
      <pointLight color={PALETTE.ember} intensity={lit ? intensity : 0} distance={11} position-z={0.2} />
    </Interactable>
  );
}
