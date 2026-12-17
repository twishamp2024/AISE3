import { ConeGeometry, CylinderGeometry, TorusGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { createGear, type GearGeometry, type ItemRegistration } from '@/systems/inventory/equipment';
import { wornMesh } from '@/systems/inventory/WornGear';

const flat: [number, number, number] = [Math.PI / 2, 0, 0];

function compass(): GearGeometry {
  const needle = (color: string, turn: number) =>
    place(place(paint(new ConeGeometry(0.014, 0.062, 4), color), { at: [0, 0.031, 0] }), {
      at: [0, 0.028, 0], rotate: [Math.PI / 2, 0, turn],
    });
  return {
    solid: merge([
      paint(new CylinderGeometry(0.095, 0.09, 0.036, 9), PALETTE.brass, 0.05),
      place(paint(new CylinderGeometry(0.078, 0.078, 0.006, 9), PALETTE.petalWhite), { at: [0, 0.02, 0] }),
      needle(PALETTE.coral, 0.5),
      needle(PALETTE.ink, 0.5 + Math.PI),
      place(paint(new TorusGeometry(0.028, 0.008, 4, 7), PALETTE.brass), { at: [0, 0, -0.118], rotate: flat }),
    ]),
  };
}

function WornCompass() {
  const gear = useDisposable(() => createGear('compass'));
  return (
    <mesh geometry={gear.solid} position={[0.13, 0.07, -0.15]} rotation={[-Math.PI / 2, 0, 0]} scale={0.8} {...wornMesh} />
  );
}

export const COMPASS: ItemRegistration = {
  id: 'compass',
  name: 'Gate compass',
  does: 'Points to the nearest portal.',
  prompt: 'Pick up the compass',
  text: [
    'A brass compass that takes no interest in north. The needle swings round and settles on the portal you came in by.',
    'Engraved on the back: “So that nobody has to worry about the way home.”',
  ],
  model: compass,
  Worn: WornCompass,
  effects: ['compass'],
};
