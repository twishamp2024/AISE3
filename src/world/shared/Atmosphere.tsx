import { useFrame } from '@react-three/fiber';
import { FrameOrder } from '@/config/frameOrder';
import { playerState } from '@/systems/player/playerState';
import { Sky, type CelestialBody } from './Sky';
import { SunLight } from './SunLight';

/** Everything that gives a place its light and air. */
export interface AtmosphereSpec {
  sky: { top: string; middle: string; horizon: string };
  /** Distance haze: its colour, and where it starts and becomes total. */
  haze: { color: string; near: number; far: number };
  sun: { color: string; intensity: number };
  /** Soft light from above and bounced from the ground. */
  ambient: { sky: string; ground: string; intensity: number };
  /** How far indoors a point is, from 0 to 1. Light and sound change to match. */
  shelter?: (x: number, y: number, z: number) => number;
  /**
   * How far a point is from any daylight, from 0 to 1. At 1 every place is lit
   * the same, so one can give way to another unseen.
   */
  gloom?: (x: number, y: number, z: number) => number;
  bodies?: readonly CelestialBody[];
  stars?: number;
}

export function Atmosphere({ spec }: { spec: AtmosphereSpec }) {
  useFrame(() => {
    const { x, y, z } = playerState.position;
    playerState.shelter = spec.shelter?.(x, y, z) ?? 0;
    playerState.gloom = spec.gloom?.(x, y, z) ?? 0;
  }, FrameOrder.surroundings);

  return (
    <>
      <fog attach="fog" args={[spec.haze.color, spec.haze.near, spec.haze.far]} />
      <SunLight sun={spec.sun} ambient={spec.ambient} />
      <Sky colors={spec.sky} bodies={spec.bodies} stars={spec.stars} />
    </>
  );
}
