import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { CylinderGeometry, OctahedronGeometry, TorusGeometry, type Group } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { FrameOrder } from '@/config/frameOrder';
import { createGear, type GearGeometry, type ItemRegistration, type WornMotion } from '@/systems/inventory/equipment';
import { swing, WornGear } from '@/systems/inventory/WornGear';

function lamp(): GearGeometry {
  const posts = [0, 1, 2, 3].map((index) => {
    const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
    return place(paint(new CylinderGeometry(0.008, 0.008, 0.16, 3), PALETTE.brass), {
      at: [Math.cos(angle) * 0.075, -0.21, Math.sin(angle) * 0.075],
    });
  });
  return {
    solid: merge([
      place(paint(new TorusGeometry(0.04, 0.009, 4, 7), PALETTE.brass), { at: [0, -0.035, 0] }),
      place(paint(new CylinderGeometry(0.03, 0.105, 0.06, 6), PALETTE.brass), { at: [0, -0.1, 0] }),
      place(paint(new CylinderGeometry(0.09, 0.1, 0.05, 6), PALETTE.brass), { at: [0, -0.315, 0] }),
      ...posts,
    ]),
    glow: place(paint(new OctahedronGeometry(0.05), PALETTE.ember, 0.04), { at: [0, -0.21, 0], scale: [1, 1.4, 1] }),
  };
}

function WornLamp({ motion }: { motion: WornMotion }) {
  const gear = useDisposable(() => createGear('lamp'));
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.x = swing(motion, clock.elapsedTime, 0);
  }, FrameOrder.character);
  return (
    <group ref={group} position={[-0.25, 0.3, 0.24]}>
      <WornGear gear={gear} />
    </group>
  );
}

export const LAMP: ItemRegistration = {
  id: 'lamp',
  name: 'Traveller’s lamp',
  does: 'Lights the way around you.',
  prompt: 'Pick up the lamp',
  text: [
    'A small brass lamp, left on a fallen stone where the daylight reaches it. The glass has been wiped clean.',
    'A scrap of cloth is tied to the handle: “For whoever comes next. Leave it burning as long as you like.”',
  ],
  model: lamp,
  Worn: WornLamp,
  effects: ['light'],
};
