import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { CylinderGeometry, OctahedronGeometry, type Group } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { FrameOrder } from '@/config/frameOrder';
import { createGear, type GearGeometry, type ItemRegistration, type WornMotion } from '@/systems/inventory/equipment';
import { WornGear } from '@/systems/inventory/WornGear';

/** A crown of down above a hanging seed, like a dandelion's but half a metre wide. */
function seed(): GearGeometry {
  const SPOKES = 9;
  const spokes = Array.from({ length: SPOKES }, (_, index) => {
    const turn = (index / SPOKES) * Math.PI * 2;
    const lean = index % 3 ? 1 : 0.45;
    const length = 0.26;
    const tip: [number, number, number] = [Math.sin(lean) * length, Math.cos(lean) * length, 0];
    const around = { rotate: [0, turn, 0] as const };
    return {
      stalk: place(
        place(paint(new CylinderGeometry(0.004, 0.006, length, 3), PALETTE.builderPearl), {
          at: [tip[0] / 2, tip[1] / 2, 0], rotate: [0, 0, -lean],
        }),
        around,
      ),
      down: place(
        place(paint(new OctahedronGeometry(0.055), PALETTE.builderPearl, 0.06), {
          at: tip, rotate: [0, 0, -lean], scale: [1, 0.45, 1],
        }),
        around,
      ),
      spark: place(place(paint(new OctahedronGeometry(0.014), PALETTE.alienGlow), { at: [tip[0], tip[1] + 0.035, 0] }), around),
    };
  });
  return {
    solid: merge([
      ...spokes.flatMap(({ stalk, down }) => [stalk, down]),
      place(paint(new CylinderGeometry(0.007, 0.007, 0.26, 4), PALETTE.alienStem), { at: [0, -0.13, 0] }),
    ]),
    glow: merge([
      place(paint(new OctahedronGeometry(0.045), PALETTE.alienGlow, 0.06), { at: [0, -0.29, 0], scale: [1, 1.5, 1] }),
      ...spokes.map(({ spark }) => spark),
    ]),
  };
}

function WornSeed({ motion }: { motion: WornMotion }) {
  const gear = useDisposable(() => createGear('seed'));
  const crown = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!crown.current) return;
    const { speed, fall } = motion;
    const time = clock.elapsedTime;
    crown.current.position.y = 1.17 + Math.sin(time * 1.4) * 0.03 + Math.min(0.12, Math.max(0, fall) * 0.06);
    crown.current.rotation.set(-speed * 0.04, time * 0.3, 0);
  }, FrameOrder.character);
  return (
    <group ref={crown} position={[0, 1.17, 0.26]}>
      <WornGear gear={gear} />
    </group>
  );
}

export const SEED: ItemRegistration = {
  id: 'seed',
  name: 'Drifting seed',
  does: 'Lets you float gently down.',
  prompt: 'Reach for the seed',
  text: [
    'A seed as light as a breath, hanging in the air at the top of the stair. It leans towards you as you come closer.',
    'When you take hold of the stalk, your boots hardly seem to touch the stone.',
  ],
  model: seed,
  Worn: WornSeed,
  effects: ['drift'],
};
