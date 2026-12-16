import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { IcosahedronGeometry, type Group } from 'three';
import { paint, roughen } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { damp } from '@/lib/math';

const PUFFS = 5;
const RISE = 3.4;
/** Seconds for a puff to rise and fade. */
const LIFE = 6;

interface SmokeProps {
  /** The top of the chimney. */
  position: readonly [number, number, number];
  rising: boolean;
}

/** Faceted puffs that drift up from a chimney while something burns below. */
export function Smoke({ position, rising }: SmokeProps) {
  const puffs = useRef<Group>(null);
  const strength = useRef(0);
  const geometry = useDisposable(() => paint(roughen(new IcosahedronGeometry(0.42, 0), 0.08, 3), PALETTE.cloud));

  useFrame(({ clock }, delta) => {
    strength.current = damp(strength.current, rising ? 1 : 0, 0.9, delta);
    puffs.current?.children.forEach((puff, index) => {
      const age = (clock.elapsedTime / LIFE + index / PUFFS) % 1;
      const size = strength.current * Math.sin(age * Math.PI) ** 0.7 * (0.5 + age * 0.7);
      puff.visible = size > 0.02;
      puff.scale.setScalar(Math.max(0.001, size));
      puff.position.set(age * age * 1.5, age * RISE, Math.sin(age * 5 + index) * 0.2);
      puff.rotation.y = age * 2 + index;
    });
  });

  return (
    <group ref={puffs} position={position as [number, number, number]}>
      {Array.from({ length: PUFFS }, (_, index) => (
        <mesh key={index} geometry={geometry} material={facetMaterial} visible={false} />
      ))}
    </group>
  );
}
