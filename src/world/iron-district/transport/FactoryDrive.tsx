import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import type { PointLight } from 'three';
import { PALETTE } from '@/art/palette';
import { SoundSource } from '@/systems/audio/SoundSource';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { HALL } from '../factoryLayout';
import { YARD_HEIGHT } from '../terrain';
import { driveAt } from './drive';
import { factoryBuilt, stepDrive } from './driver';
import { drive, useFactoryStore } from './factoryStore';

const MIDDLE: [number, number, number] = [HALL.x, YARD_HEIGHT + 3.2, HALL.z];

/** What moves the factory: the journey itself, its glow and its sound. */
export function FactoryDrive() {
  const [builtIn] = useState(() => usePlaceStore.getState().current);
  const phase = useFactoryStore((state) => state.phase);
  const glow = useRef<PointLight>(null);

  useEffect(factoryBuilt, []);

  useFrame(({ clock }, delta) => {
    if (builtIn) stepDrive(builtIn, Math.min(delta, 0.05), clock.elapsedTime);
    if (!glow.current) return;
    const { phase: now } = useFactoryStore.getState();
    const shine = driveAt(now, drive.elapsed, drive.changed);
    glow.current.intensity = shine * (26 + Math.sin(clock.elapsedTime * 7) * 6);
  });

  return (
    <>
      <pointLight ref={glow} color={PALETTE.rune} intensity={0} distance={26} decay={1.6} position={MIDDLE} />
      <SoundSource loop="portal" active={phase === 'rising' || phase === 'landing'} position={MIDDLE} level={0.22} reach={40} ease={1.5} />
      <SoundSource loop="vortex" active={phase === 'travelling'} position={MIDDLE} level={0.32} reach={40} ease={2} />
    </>
  );
}
