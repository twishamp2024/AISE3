import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { FrameOrder } from '@/config/frameOrder';
import { angleDelta } from '@/lib/math';
import { cameraState } from '@/systems/camera/cameraState';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { playerState } from '@/systems/player/playerState';
import { turnToPortal } from './bearing';
import { compassDial } from './compassDial';

const PULL = 30;
const DRAG = 5.5;

/** Swings the needle drawn by the interface, a little past and back like a real one. */
export function CompassNeedle() {
  const needle = useMemo(() => ({ angle: 0, speed: 0 }), []);
  useFrame((_, delta) => {
    const { definition } = usePlaceStore.getState();
    if (!compassDial.needle || !definition) return;
    // Where there is no portal, it finds the way out instead.
    const { portals, start } = definition;
    const turn = turnToPortal(portals.length || !start ? portals : [start], playerState.position, cameraState.yaw);
    if (turn === null) return;
    const dt = Math.min(delta, 0.05);
    needle.speed += (angleDelta(needle.angle, turn) * PULL - needle.speed * DRAG) * dt;
    needle.angle += needle.speed * dt;
    compassDial.needle.style.rotate = `${needle.angle}rad`;
  }, FrameOrder.interaction);
  return null;
}
