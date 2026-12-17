import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group, Mesh } from 'three';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { FrameOrder } from '@/config/frameOrder';
import { damp } from '@/lib/math';
import { explorerGlowMaterial, explorerMaterial } from '@/systems/player/explorerMaterial';
import { playerState } from '@/systems/player/playerState';
import { useBagStore } from './bagStore';
import { createGear, scarfLoop, scarfTail } from './gearGeometry';

const LAMPLIGHT = { intensity: 8, distance: 14 };
const shared = { material: explorerMaterial, castShadow: true, receiveShadow: true } as const;

/**
 * Whatever is in use, worn where it belongs. Positions are relative to the
 * explorer's hips: the face looks down -Z and the pack is on +Z.
 */
export function ExplorerGear() {
  const inUse = useBagStore((state) => state.inUse);
  const lamp = useDisposable(() => createGear('lamp'));
  const bells = useDisposable(() => createGear('bells'));
  const compass = useDisposable(() => createGear('compass'));
  const seed = useDisposable(() => createGear('seed'));
  const loop = useDisposable(scarfLoop);
  const tail = useDisposable(() => scarfTail(7));
  const shortTail = useDisposable(() => scarfTail(5));

  const hanging = useRef<(Group | null)[]>([]);
  const tails = useRef<(Mesh | null)[]>([]);
  const crown = useRef<Group>(null);
  const motion = useMemo(() => ({ speed: 0, fall: 0 }), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = clock.elapsedTime;
    motion.speed = damp(motion.speed, playerState.speed, 5, dt);
    motion.fall = damp(motion.fall, playerState.grounded ? 0 : -playerState.verticalSpeed, 5, dt);
    const { speed, fall } = motion;

    hanging.current.forEach((group, index) => {
      if (group) group.rotation.x = Math.sin(time * 5.2 + index * 2) * 0.035 * speed + speed * 0.03;
    });
    // The ends trail behind with speed, and lift on the way down.
    tails.current.forEach((mesh, index) => {
      if (!mesh) return;
      const flutter = Math.sin(time * (3.2 + index) + index) * (0.04 + speed * 0.025);
      mesh.rotation.x = Math.max(-2.4, -0.3 - speed * 0.16 - Math.max(0, fall) * 0.22 + flutter);
      mesh.rotation.z = (index ? -0.16 : 0.14) + flutter * 0.6;
    });
    if (crown.current) {
      crown.current.position.y = 1.17 + Math.sin(time * 1.4) * 0.03 + Math.min(0.12, Math.max(0, fall) * 0.06);
      crown.current.rotation.set(-speed * 0.04, time * 0.3, 0);
    }
  }, FrameOrder.character);

  const lit = inUse.includes('lamp');
  return (
    <>
      {lit && (
        <group ref={(group) => void (hanging.current[0] = group)} position={[-0.25, 0.3, 0.24]}>
          <mesh geometry={lamp.solid} {...shared} />
          <mesh geometry={lamp.glow} material={explorerGlowMaterial} />
        </group>
      )}
      {/* Always present: adding or removing lights would recompile shaders. */}
      <pointLight
        color={PALETTE.ember}
        intensity={lit ? LAMPLIGHT.intensity : 0}
        distance={LAMPLIGHT.distance}
        // Ahead of the explorer, so that it falls on the world more than on them
        position={[-0.35, 1.1, -1.15]}
      />
      {inUse.includes('bells') && (
        <group ref={(group) => void (hanging.current[1] = group)} position={[0.21, 0.34, 0.3]} rotation-y={0.5}>
          <mesh geometry={bells.solid} {...shared} />
        </group>
      )}
      {inUse.includes('compass') && (
        <mesh geometry={compass.solid} position={[0.13, 0.07, -0.15]} rotation={[-Math.PI / 2, 0, 0]} scale={0.8} {...shared} />
      )}
      {inUse.includes('scarf') && (
        <group position={[0, 0.49, 0]}>
          <mesh geometry={loop} {...shared} />
          <mesh ref={(mesh) => void (tails.current[0] = mesh)} geometry={tail} position={[0.1, 0.03, 0.2]} {...shared} />
          <mesh ref={(mesh) => void (tails.current[1] = mesh)} geometry={shortTail} position={[-0.07, 0.03, 0.21]} {...shared} />
        </group>
      )}
      {inUse.includes('seed') && (
        <group ref={crown} position={[0, 1.17, 0.26]}>
          <mesh geometry={seed.solid} {...shared} />
          <mesh geometry={seed.glow} material={explorerGlowMaterial} />
        </group>
      )}
    </>
  );
}
