import { CuboidCollider } from '@react-three/rapier';
import { ColliderGroup } from '@/config/collisionGroups';

const SIDES = 40;

/** An unseen ring that stops the explorer, but not the camera. */
export function Boundary({ radius }: { radius: number }) {
  const halfSide = radius * Math.tan(Math.PI / SIDES) + 0.3;
  return Array.from({ length: SIDES }, (_, index) => {
    const angle = (index / SIDES) * Math.PI * 2;
    return (
      <CuboidCollider
        key={index}
        args={[halfSide, 20, 0.5]}
        position={[Math.sin(angle) * (radius + 0.5), 10, Math.cos(angle) * (radius + 0.5)]}
        rotation={[0, angle, 0]}
        collisionGroups={ColliderGroup.playerOnly}
      />
    );
  });
}
