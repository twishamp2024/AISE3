import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Matrix4, MeshBasicMaterial, TetrahedronGeometry, Vector3, type InstancedMesh } from 'three';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { smoothstep } from '@/lib/math';
import { playerState } from '@/systems/player/playerState';

const RANGE = 26;
const HEIGHT = 8;
/** Motes shrink away near the camera, where they would look like shards. */
const CLEAR_OF_CAMERA = 3;

const wrap = (value: number, center: number, range: number) =>
  center + ((((value - center + range / 2) % range) + range) % range) - range / 2;

interface MotesProps {
  color: string;
  count?: number;
  size?: number;
  /** Metres per second. Snow falls, dust blows sideways, spores rise. */
  drift?: readonly [x: number, y: number, z: number];
  sway?: number;
  /** How far indoors a point is. Nothing drifts where this is above zero. */
  shelter?: (x: number, y: number, z: number) => number;
}

/** Small facets adrift in the air, always around the explorer. */
export function Motes({
  color, count = 46, size = 0.028, drift = [0.25, 0, 0], sway = 0.4, shelter,
}: MotesProps) {
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useDisposable(() => new TetrahedronGeometry(size));
  const material = useDisposable(() => new MeshBasicMaterial({ color }));
  const { matrix, point, scale } = useMemo(
    () => ({ matrix: new Matrix4(), point: new Vector3(), scale: new Vector3() }),
    [],
  );
  const seeds = useMemo(() => {
    const random = createRandom(5);
    return Array.from({ length: count }, () => ({
      x: random() * RANGE,
      y: random() * HEIGHT,
      z: random() * RANGE,
      pace: 0.6 + random() * 0.8,
      phase: random() * 10,
    }));
  }, [count]);

  useFrame(({ clock, camera }) => {
    if (!mesh.current) return;
    const time = clock.elapsedTime;
    const { position } = playerState;
    seeds.forEach(({ x, y, z, pace, phase }, index) => {
      const travelled = time * pace;
      point.set(
        wrap(x + travelled * drift[0] + Math.sin(travelled * 0.5 + phase) * sway, position.x, RANGE),
        wrap(y + travelled * drift[1], position.y + HEIGHT * 0.4, HEIGHT),
        wrap(z + travelled * drift[2] + Math.cos(travelled * 0.4 + phase) * sway, position.z, RANGE),
      );
      const near = point.distanceTo(camera.position);
      matrix.makeRotationY(travelled + phase);
      const indoors = shelter && shelter(point.x, point.y, point.z) > 0;
      matrix.scale(scale.setScalar(indoors ? 0 : smoothstep(CLEAR_OF_CAMERA / 2, CLEAR_OF_CAMERA, near)));
      matrix.setPosition(point);
      mesh.current!.setMatrixAt(index, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />;
}
