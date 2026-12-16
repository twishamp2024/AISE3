import type { BufferGeometry } from 'three';
import { facetMaterial } from '@/art/materials';
import { useDisposable } from '@/art/useDisposable';
import { Instances, type Instance } from './Instances';
import { RockColliders, TreeColliders, type TreeKind } from './plantColliders';

interface GroveProps {
  geometry: () => BufferGeometry;
  items: readonly Instance[];
  /** What to collide with. Leave out for small plants to walk through. */
  solid?: TreeKind | 'rock';
  castShadow?: boolean;
}

/** One kind of plant or rock: instanced, shadowed and solid where needed. */
export function Grove({ geometry: create, items, solid, castShadow = true }: GroveProps) {
  const geometry = useDisposable(create);
  return (
    <>
      <Instances
        geometry={geometry}
        material={facetMaterial}
        items={items}
        castShadow={castShadow}
        receiveShadow
      />
      {solid === 'rock' && <RockColliders items={items} geometry={geometry} />}
      {solid && solid !== 'rock' && <TreeColliders items={items} kind={solid} />}
    </>
  );
}
