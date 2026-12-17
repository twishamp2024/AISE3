import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { Suspense, useEffect, useState } from 'react';
import { NeutralToneMapping } from 'three';
import { CAMERA } from '@/config/camera';
import { FrameOrder } from '@/config/frameOrder';
import { PHYSICS_TIMESTEP } from '@/config/player';
import { CameraRig } from '@/systems/camera/CameraRig';
import { SoundDirector } from '@/systems/audio/SoundDirector';
import { InteractionSystem } from '@/systems/interaction/InteractionSystem';
import { useGameInput } from '@/systems/session/useGameInput';
import { PlaceHost } from '@/systems/dimensions/PlaceHost';
import { startGame } from '@/systems/dimensions/startGame';
import { CompassNeedle } from '@/systems/inventory/CompassNeedle';
import { Portraits } from '@/systems/inventory/Portraits';
import { startAutosave } from '@/systems/save/saveGame';
import { Photographer } from '@/systems/photography/Photographer';
import { TravelDirector } from '@/systems/portals/TravelDirector';
import { DevProbe } from './DevProbe';

const MAX_PIXEL_RATIO = 2;
const MIN_PIXEL_RATIO = 1;

/** The 3D half of the game. Loaded lazily, after the title screen is up. */
export default function GameCanvas() {
  const [surface, setSurface] = useState<HTMLCanvasElement | null>(null);
  const [quality, setQuality] = useState(1);
  useGameInput(surface);

  useEffect(() => {
    void startGame();
    return startAutosave();
  }, []);

  const finest = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  const pixelRatio = MIN_PIXEL_RATIO + (finest - MIN_PIXEL_RATIO) * quality;

  return (
    <Canvas
      shadows="percentage"
      dpr={pixelRatio}
      camera={{ near: CAMERA.near, far: CAMERA.far, fov: CAMERA.thirdPerson.fov }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping }}
      onCreated={({ gl }) => setSurface(gl.domElement)}
      fallback={<p className="no-webgl">This game needs WebGL. Turn on hardware acceleration in your browser settings, then reload.</p>}
    >
      {/* Trades resolution for smoothness on slower graphics hardware. */}
      <PerformanceMonitor
        onDecline={() => setQuality((value) => Math.max(0, value - 0.34))}
        onIncline={() => setQuality((value) => Math.min(1, value + 0.34))}
        flipflops={3}
      />
      <Suspense fallback={null}>
        <Physics timeStep={PHYSICS_TIMESTEP} updatePriority={FrameOrder.physics}>
          <PlaceHost />
          <CameraRig />
          <Photographer />
          <InteractionSystem />
        </Physics>
      </Suspense>
      <TravelDirector />
      <Portraits />
      <CompassNeedle />
      <SoundDirector />
      {import.meta.env.DEV && <DevProbe />}
    </Canvas>
  );
}
