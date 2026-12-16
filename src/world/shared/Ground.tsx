import { TrimeshCollider } from '@react-three/rapier';
import { useEffect, useState } from 'react';
import { facetMaterial } from '@/art/materials';
import { ColliderGroup } from '@/config/collisionGroups';
import { buildTerrainMesh, type TerrainSpec } from './terrainMesh';

/** Walkable ground whose collider matches its visible facets exactly. */
export function Ground({ spec }: { spec: TerrainSpec }) {
  const [terrain] = useState(() => buildTerrainMesh(spec));
  useEffect(() => () => terrain.geometry.dispose(), [terrain]);

  return (
    <>
      <mesh geometry={terrain.geometry} material={facetMaterial} receiveShadow />
      <TrimeshCollider
        args={[terrain.vertices, terrain.indices]}
        collisionGroups={ColliderGroup.solid}
      />
    </>
  );
}
