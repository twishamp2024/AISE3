import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { ConeGeometry, IcosahedronGeometry, Matrix4, type InstancedMesh } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { damp, lerp } from '@/lib/math';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { playerState } from '@/systems/player/playerState';
import type { Point2 } from './structuresLayout';
import { height } from './terrain';

/** The first one grows beside the pod, where the crew wrote about it. */
export const BLOOMS: readonly Point2[] = [
  [3.1, -8.2], [-4.6, 8.6], [-6.2, -9.5], [10.5, 19.2], [-19.5, 12.5], [2, 3.5],
];

const PETALS = 7;
const STEM = 0.62;
/** Closer than this, only someone standing still is trusted. */
const WARY_DISTANCE = 5;
const SHUT = 0.12;
const OPEN = 1.12;

const stemsGeometry = () =>
  merge(
    BLOOMS.flatMap(([x, z]) => {
      const ground = height(x, z);
      return [
        place(paint(new ConeGeometry(0.1, STEM + 0.3, 5), PALETTE.alienRock), { at: [x, ground + STEM / 2 - 0.1, z] }),
        ...[0, 1, 2].map((index) =>
          place(
            place(paint(new ConeGeometry(0.16, 0.7, 3), PALETTE.alienRockLight), {
              at: [0, 0.3, 0.18], rotate: [0.85, 0, 0], scale: [1, 1, 0.4],
            }),
            { at: [x, ground, z], rotate: [0, (index / 3) * Math.PI * 2 + x, 0] },
          ),
        ),
      ];
    }),
  );

const heartsGeometry = () =>
  merge(
    BLOOMS.map(([x, z]) =>
      place(paint(new IcosahedronGeometry(0.13, 0), PALETTE.alienGlow, 0.05), {
        at: [x, height(x, z) + STEM + 0.12, z],
      }),
    ),
  );

/** Pale flowers that shut when someone hurries up, and open for anyone who waits. */
export function ShyBlooms() {
  const petals = useRef<InstancedMesh>(null);
  const stems = useDisposable(stemsGeometry);
  const hearts = useDisposable(heartsGeometry);
  // Grows up from its own base, which is the hinge.
  const petal = useDisposable(() =>
    place(
      paint(new ConeGeometry(0.2, 0.78, 4, 2), ({ center }) =>
        center.y < -0.1 ? PALETTE.alienCapLight : PALETTE.builderPearl,
      ),
      { at: [0, 0.36, 0], scale: [1, 1, 0.3] },
    ),
  );
  const { openness, hinge, turn } = useMemo(
    () => ({ openness: BLOOMS.map(() => -1), hinge: new Matrix4(), turn: new Matrix4() }),
    [],
  );

  useFrame((_, dt) => {
    const mesh = petals.current;
    if (!mesh) return;
    const { position, speed } = playerState;
    BLOOMS.forEach(([x, z], bloom) => {
      const alarmed = speed > 0.4 && Math.hypot(position.x - x, position.z - z) < WARY_DISTANCE;
      const target = alarmed ? 0 : 1;
      const before = openness[bloom];
      if (Math.abs(before - target) < 0.001) return;
      // Quick to shut and slow to trust. The first frame starts them open.
      openness[bloom] = before < 0 ? target : damp(before, target, alarmed ? 6 : 0.9, dt);
      for (let index = 0; index < PETALS; index++) {
        turn.makeRotationY((index / PETALS) * Math.PI * 2 + bloom);
        turn.setPosition(x, height(x, z) + STEM, z);
        hinge.makeRotationX(lerp(SHUT, OPEN, openness[bloom]));
        hinge.setPosition(0, 0, 0.07);
        mesh.setMatrixAt(bloom * PETALS + index, turn.multiply(hinge));
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  });

  const [x, z] = BLOOMS[0];
  return (
    <>
      <mesh geometry={stems} material={facetMaterial} castShadow receiveShadow />
      <mesh geometry={hearts} material={radiantMaterial} />
      <instancedMesh
        ref={petals}
        args={[petal, facetMaterial, BLOOMS.length * PETALS]}
        castShadow
        frustumCulled={false}
      />
      <Inspectable
        id="unknown-planet.shy-bloom"
        prompt="Look at the pale flower"
        position={[x, height(x, z), z]}
        focusOffset={[0, 0.8, 0]}
        inspection={{
          title: 'A shy flower',
          text: [
            'It folds shut when anyone hurries past, and opens again once they have been still for a moment.',
            'There is a flattened patch beside it, just the right size for someone to sit.',
          ],
        }}
      >
        {null}
      </Inspectable>
    </>
  );
}
