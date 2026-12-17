import { CylinderCollider } from '@react-three/rapier';
import { useMemo } from 'react';
import { CylinderGeometry } from 'three';
import { paint, place, roughen } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { Instances, type Instance } from '@/world/shared/Instances';
import { steppingStones } from './steppingStones';
import { STEPPING_STONE } from './layout';

const TALL = 1.3;

/** A dry way across the lake, with the island in the middle. */
export function Crossing() {
  const stones = useMemo(
    () => steppingStones().map(([x, z], index): Instance => ({
      position: [x, STEPPING_STONE.top, z], yaw: index * 1.1, scale: 1, tint: 0.96 + (index % 3) * 0.05,
    })),
    [],
  );
  const stone = useDisposable(() =>
    place(
      paint(roughen(new CylinderGeometry(STEPPING_STONE.radius, STEPPING_STONE.radius * 1.35, TALL, 7), 0.05, 6), ({ normal }) =>
        normal.y > 0.7 ? PALETTE.merePath : PALETTE.mereRock),
      { at: [0, -TALL / 2, 0] },
    ),
  );
  return (
    <>
      <Instances geometry={stone} material={facetMaterial} items={stones} castShadow receiveShadow />
      {stones.map(({ position: [x, y, z] }, index) => (
        <CylinderCollider
          key={index}
          args={[TALL / 2, STEPPING_STONE.radius]}
          position={[x, y - TALL / 2, z]}
          collisionGroups={ColliderGroup.solid}
        />
      ))}
    </>
  );
}
