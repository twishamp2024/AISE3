import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { CylinderGeometry, OctahedronGeometry, TorusGeometry, type Group } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { FrameOrder } from '@/config/frameOrder';
import { createGear, type GearGeometry, type ItemRegistration, type WornMotion } from '@/systems/inventory/equipment';
import { swing, WornGear } from '@/systems/inventory/WornGear';

function bells(): GearGeometry {
  const bell = (x: number, y: number, size: number) => [
    place(paint(new CylinderGeometry(0.018 * size, 0.06 * size, 0.085 * size, 7), PALETTE.brass, 0.05), { at: [x, y, 0] }),
    place(paint(new CylinderGeometry(0.066 * size, 0.066 * size, 0.014 * size, 7), PALETTE.brass, 0.05), {
      at: [x, y - 0.045 * size, 0],
    }),
    place(paint(new OctahedronGeometry(0.018 * size), PALETTE.ink), { at: [x, y - 0.06 * size, 0] }),
  ];
  return {
    solid: merge([
      place(paint(new TorusGeometry(0.035, 0.01, 4, 7), PALETTE.rope), { at: [0, -0.03, 0] }),
      place(paint(new CylinderGeometry(0.01, 0.01, 0.3, 4), PALETTE.rope), { at: [0, -0.2, 0] }),
      place(paint(new CylinderGeometry(0.008, 0.008, 0.14, 4), PALETTE.rope), { at: [0.04, -0.12, 0], rotate: [0, 0, 1] }),
      place(paint(new CylinderGeometry(0.008, 0.008, 0.14, 4), PALETTE.rope), { at: [-0.04, -0.21, 0], rotate: [0, 0, -1] }),
      ...bell(0.095, -0.19, 0.95),
      ...bell(-0.095, -0.28, 1.05),
      ...bell(0, -0.385, 1.2),
    ]),
  };
}

function WornBells({ motion }: { motion: WornMotion }) {
  const gear = useDisposable(() => createGear('bells'));
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.x = swing(motion, clock.elapsedTime, 2);
  }, FrameOrder.character);
  return (
    <group ref={group} position={[0.21, 0.34, 0.3]} rotation-y={0.5}>
      <WornGear gear={gear} />
    </group>
  );
}

export const BELLS: ItemRegistration = {
  id: 'bells',
  name: 'Trail bells',
  does: 'Ring softly as you walk.',
  prompt: 'Take down the bells',
  text: [
    'Three brass bells on a loop of rope, hung where the wind cannot reach them.',
    'Each has a word scratched inside the rim. One says “road”, one says “company”, and the last one only says “nice”.',
  ],
  model: bells,
  Worn: WornBells,
  stepSound: 'bells',
};
