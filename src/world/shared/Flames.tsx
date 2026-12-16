import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { OctahedronGeometry, type Group, type PointLight } from 'three';
import { flameMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { damp } from '@/lib/math';
import { SoundSource } from '@/systems/audio/SoundSource';

interface FlamesProps {
  lit: boolean;
  intensity: number;
  /** Distance at which the light fades out completely. */
  reach: number;
}

/** A small fire that grows when lit and dies down when put out. */
export function Flames({ lit, intensity, reach }: FlamesProps) {
  const flames = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const strength = useRef(lit ? 1 : 0);
  const flame = useDisposable(() => new OctahedronGeometry(0.2).scale(1, 1.9, 1));

  useFrame(({ clock }, delta) => {
    strength.current = damp(strength.current, lit ? 1 : 0, 6, delta);
    const time = clock.elapsedTime;
    const flicker = 0.9 + Math.sin(time * 9) * 0.06 + Math.sin(time * 15.7) * 0.05;
    if (light.current) light.current.intensity = intensity * strength.current * flicker;
    flames.current?.children.forEach((child, index) => {
      const sway = Math.sin(time * (5 + index) + index * 2);
      child.visible = strength.current > 0.02;
      child.scale.setScalar(Math.max(0.001, strength.current * (0.85 - index * 0.2 + sway * 0.1)));
      child.rotation.y = time * (0.9 + index * 0.4);
    });
  });

  return (
    <>
      <group ref={flames}>
        <mesh geometry={flame} material={flameMaterial} position={[0, 0.42, 0]} />
        <mesh geometry={flame} material={flameMaterial} position={[0.15, 0.32, 0.08]} />
        <mesh geometry={flame} material={flameMaterial} position={[-0.13, 0.3, -0.09]} />
      </group>
      <SoundSource loop="fire" active={lit} position={[0, 0.4, 0]} level={0.2} reach={reach} />
      {/* Always present: adding or removing lights would recompile shaders. */}
      <pointLight ref={light} color={PALETTE.flame} intensity={0} distance={reach} position-y={0.7} />
    </>
  );
}
