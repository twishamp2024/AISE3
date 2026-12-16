import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import { BoxGeometry, CylinderGeometry, type Group } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { damp } from '@/lib/math';
import { Interactable } from '@/systems/interaction/Interactable';
import { Blocks, type Block } from '@/world/shared/Blocks';

const PIVOT = 4.1;

const POST: Block[] = [
  { at: [0, -0.2, 0], size: [0.7, 0.4, 0.7], color: PALETTE.steelDark },
  { at: [0, 0, 0], size: [0.2, 4.7, 0.2], taper: 0.7, color: PALETTE.canvas },
  { at: [0, 4.7, 0], size: [0.28, 0.26, 0.28], sides: 6, taper: 0.1, color: PALETTE.canvasShade, solid: false },
  ...[0.8, 1.3, 1.8, 2.3, 2.8, 3.3].map((y): Block => ({
    at: [0, y, -0.16], size: [0.4, 0.05, 0.05], color: PALETTE.steelDark, solid: false,
  })),
  { at: [0.55, -0.1, 0], size: [0.34, 0.45, 0.4], color: PALETTE.steelDark },
];

/** A railway signal, worked by the lever at its foot. No train is coming. */
export function Signal({ position }: { position: readonly [number, number, number] }) {
  const [clear, setClear] = useState(false);
  const arm = useRef<Group>(null);
  const lever = useRef<Group>(null);

  const armShape = useDisposable(() =>
    merge([
      place(paint(new BoxGeometry(1.5, 0.28, 0.06), PALETTE.brick), { at: [-0.75, 0, 0] }),
      place(paint(new BoxGeometry(0.16, 0.285, 0.065), PALETTE.petalWhite), { at: [-1.2, 0, 0] }),
      place(paint(new BoxGeometry(0.3, 0.4, 0.07), PALETTE.iron), { at: [0.2, 0, 0] }),
    ]),
  );
  const leverShape = useDisposable(() =>
    merge([
      place(paint(new BoxGeometry(0.06, 0.9, 0.06), PALETTE.steel), { at: [0, 0.45, 0] }),
      place(paint(new BoxGeometry(0.09, 0.22, 0.09), PALETTE.brass), { at: [0, 0.95, 0] }),
    ]),
  );
  const lamp = (color: string) => () =>
    place(paint(new CylinderGeometry(0.12, 0.12, 0.08, 8).rotateX(Math.PI / 2), color), { at: [0.36, PIVOT, 0.1] });
  const stopLamp = useDisposable(lamp(PALETTE.flame));
  const clearLamp = useDisposable(lamp(PALETTE.rune));

  useFrame((_, delta) => {
    if (arm.current) arm.current.rotation.z = damp(arm.current.rotation.z, clear ? -0.8 : 0, 4, delta);
    if (lever.current) lever.current.rotation.x = damp(lever.current.rotation.x, clear ? 0.5 : -0.4, 8, delta);
  });

  return (
    <group position={position as [number, number, number]}>
      <Blocks blocks={POST} />
      <group ref={arm} position={[0, PIVOT, 0.14]}>
        <mesh geometry={armShape} material={facetMaterial} castShadow />
      </group>
      <mesh geometry={stopLamp} material={radiantMaterial} visible={!clear} />
      <mesh geometry={clearLamp} material={radiantMaterial} visible={clear} />
      <Interactable
        id="iron-district.signal"
        prompt={clear ? 'Lower the signal' : 'Raise the signal'}
        position={[0.55, 0.3, 0]}
        focusOffset={[0, 0.7, 0]}
        bodyRadius={0.5}
        sound="clunk"
        onInteract={() => setClear(!clear)}
      >
        <group ref={lever} rotation-x={-0.4}>
          <mesh geometry={leverShape} material={facetMaterial} castShadow />
        </group>
      </Interactable>
    </group>
  );
}
