import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { BufferGeometry, type Group } from 'three';
import { useDisposable } from '@/art/useDisposable';
import { FrameOrder } from '@/config/frameOrder';
import { createGear, type GearGeometry, type ItemRegistration, type WornMotion } from '@/systems/inventory/equipment';
import { swing, WornGear } from '@/systems/inventory/WornGear';
import type { ItemData } from '../formats/item';
import { radians } from '../formats/shared';
import { modelGeometry } from './model';

function wornComponent(id: string, { at, turn, size, swings }: NonNullable<ItemData['worn']>) {
  const rest = radians(turn[0]);
  return function Worn({ motion }: { motion: WornMotion }) {
    const gear = useDisposable(() => createGear(id));
    const group = useRef<Group>(null);
    useFrame(({ clock }) => {
      if (swings && group.current) group.current.rotation.x = rest + swing(motion, clock.elapsedTime, at[0] * 9);
    }, FrameOrder.character);
    return (
      <group ref={group} position={at} rotation={[rest, radians(turn[1]), radians(turn[2])]} scale={size}>
        <WornGear gear={gear} />
      </group>
    );
  };
}

export function itemFrom(id: string, data: ItemData): ItemRegistration {
  const { name, does, prompt, text, model, worn, effects, stepSound } = data;
  return {
    id, name, does, prompt, text, effects, stepSound,
    model: (): GearGeometry => {
      const { solid, glow } = modelGeometry(model);
      return { solid: solid ?? glow ?? new BufferGeometry(), glow: solid && glow ? glow : undefined };
    },
    Worn: worn && wornComponent(id, worn),
  };
}
