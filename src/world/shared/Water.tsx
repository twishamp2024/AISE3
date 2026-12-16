import { useFrame } from '@react-three/fiber';
import { MeshLambertMaterial, PlaneGeometry } from 'three';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';

const SIZE = 460;
const SEGMENTS = 76;
const SWELL = 0.13;

/** A faceted sea that rises and falls slowly. */
export function Water({ level }: { level: number }) {
  const geometry = useDisposable(() => {
    const plane = new PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2);
    const position = plane.getAttribute('position');
    const jitter = (SIZE / SEGMENTS) * 0.3;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      position.setX(i, x + hashPoint(x, 0, z, 21) * jitter);
      position.setZ(i, z + hashPoint(x, 0, z, 22) * jitter);
    }
    return plane;
  });
  const material = useDisposable(
    () =>
      new MeshLambertMaterial({
        color: PALETTE.water,
        // Facets come from the moving surface itself, so no normals to update.
        flatShading: true,
        transparent: true,
        opacity: 0.84,
      }),
  );

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      position.setY(
        i,
        (Math.sin(x * 0.21 + time * 0.7) + Math.cos(z * 0.27 - time * 0.55 + x * 0.06)) * SWELL,
      );
    }
    position.needsUpdate = true;
  });

  return <mesh geometry={geometry} material={material} position-y={level} receiveShadow />;
}
