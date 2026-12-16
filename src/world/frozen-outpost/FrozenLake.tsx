import { CylinderCollider } from '@react-three/rapier';
import { CylinderGeometry } from 'three';
import { paint } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { LAKE } from './terrain';

const THICKNESS = 0.3;
/** Reaches under the banks, so no gap shows at the shore. */
const REACH = LAKE.radius + 2.5;

function iceGeometry() {
  const slab = new CylinderGeometry(REACH, REACH, THICKNESS, 22, 1);
  const position = slab.getAttribute('position');
  // Off-centre cracks: move the middle of the fan away from the middle.
  for (let i = 0; i < position.count; i++) {
    if (Math.hypot(position.getX(i), position.getZ(i)) < 0.01) {
      position.setX(i, 2.6);
      position.setZ(i, -1.8);
    }
  }
  return paint(
    slab,
    ({ center }) => (hashPoint(center.x, 0, center.z, 4) > 0.1 ? PALETTE.ice : PALETTE.iceLight),
    0.02,
  );
}

/** Solid enough to walk across. */
export function FrozenLake() {
  const geometry = useDisposable(iceGeometry);
  return (
    <group position={[LAKE.x, LAKE.height - THICKNESS / 2, LAKE.z]}>
      <mesh geometry={geometry} material={facetMaterial} receiveShadow />
      <CylinderCollider args={[THICKNESS / 2, REACH]} collisionGroups={ColliderGroup.solid} />
    </group>
  );
}
