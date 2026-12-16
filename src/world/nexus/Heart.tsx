import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { IcosahedronGeometry, OctahedronGeometry, type Group } from 'three';
import { merge, paint, place, roughen } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { SoundSource } from '@/systems/audio/SoundSource';
import { CATALOGUE, DIMENSION_IDS } from '@/systems/dimensions/catalogue';

/** A crystal holding the colours of all five worlds. */
function heartGeometry() {
  let facet = 0;
  return paint(
    roughen(new OctahedronGeometry(0.85, 1).scale(0.85, 1.5, 0.85), 0.08, 9),
    () => CATALOGUE[DIMENSION_IDS[facet++ % DIMENSION_IDS.length]].accent,
    0.07,
  );
}

const shardsGeometry = () =>
  merge(
    DIMENSION_IDS.map((id, index) => {
      const angle = (index / DIMENSION_IDS.length) * Math.PI * 2;
      return place(paint(new OctahedronGeometry(0.15).scale(1, 1.8, 1), CATALOGUE[id].accent, 0.08), {
        at: [Math.sin(angle) * 1.75, Math.sin(index * 2.4) * 0.25, -Math.cos(angle) * 1.75],
      });
    }),
  );

/** The glowing middle of the Nexus. */
export function Heart() {
  const crystal = useRef<Group>(null);
  const shards = useRef<Group>(null);
  const heart = useDisposable(heartGeometry);
  const ring = useDisposable(shardsGeometry);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    if (crystal.current) {
      crystal.current.rotation.y = time * 0.25;
      crystal.current.position.y = 3.35 + Math.sin(time * 0.8) * 0.12;
    }
    if (shards.current) {
      shards.current.rotation.y = -time * 0.35;
      shards.current.position.y = 3.35 + Math.sin(time * 0.8 + 1) * 0.1;
    }
  });

  return (
    <>
      <SoundSource loop="heart" position={[0, 3.35, 0]} level={0.08} reach={16} />
      <group ref={crystal}>
        <mesh geometry={heart} material={radiantMaterial} castShadow />
      </group>
      <group ref={shards}>
        <mesh geometry={ring} material={radiantMaterial} castShadow />
      </group>
    </>
  );
}

/** Broken rock that has drifted off the platform. */
export function DriftingRocks() {
  const group = useRef<Group>(null);
  const geometry = useDisposable(() => {
    const random = createRandom(55);
    return merge(
      Array.from({ length: 34 }, (_, index) => {
        const angle = random() * Math.PI * 2;
        const distance = 27 + random() * 46;
        const size = 0.6 + random() ** 2 * 3.4;
        const rock = roughen(new IcosahedronGeometry(size, 1), size * 0.22, index);
        return place(
          paint(rock, ({ normal }) =>
            normal.y > 0.55 ? PALETTE.nexusTile : normal.y > -0.2 ? PALETTE.nexusRock : PALETTE.nexusRockDark,
          ),
          {
            at: [Math.cos(angle) * distance, -15 + random() * 17, Math.sin(angle) * distance],
            scale: [1, 0.75 + random() * 0.8, 1],
          },
        );
      }),
    );
  });

  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.y = clock.elapsedTime * 0.008;
    group.current.position.y = Math.sin(clock.elapsedTime * 0.25) * 0.5;
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} material={facetMaterial} />
    </group>
  );
}
