import { useLayoutEffect, useRef } from 'react';
import { Color, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { BufferGeometry, InstancedMesh, Material } from 'three';

export interface Instance {
  position: readonly [number, number, number];
  /** Rotation about the vertical axis. */
  yaw: number;
  scale: number;
  /** Lightness multiplier, so copies do not look identical. */
  tint: number;
}

interface InstancesProps {
  geometry: BufferGeometry;
  material: Material;
  items: readonly Instance[];
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/** Draws many copies of one geometry in a single draw call. */
export function Instances({ geometry, material, items, castShadow, receiveShadow }: InstancesProps) {
  const mesh = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    const matrix = new Matrix4();
    const rotation = new Quaternion();
    const tint = new Color();
    items.forEach((item, index) => {
      rotation.setFromEuler(new Euler(0, item.yaw, 0));
      matrix.compose(new Vector3(...item.position), rotation, new Vector3().setScalar(item.scale));
      mesh.current!.setMatrixAt(index, matrix);
      mesh.current!.setColorAt(index, tint.setScalar(item.tint));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [items]);

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  );
}
