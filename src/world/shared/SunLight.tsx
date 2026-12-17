import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, Vector3, type DirectionalLight, type HemisphereLight } from 'three';
import { damp, lerp } from '@/lib/math';
import { playerState } from '@/systems/player/playerState';
import type { AtmosphereSpec } from './Atmosphere';

const SHADOW_MAP_SIZE = 2048;
const SHADOW_REACH = 28;
const DISTANCE = 70;
const TEXEL = (SHADOW_REACH * 2) / SHADOW_MAP_SIZE;

export const SUN_DIRECTION = new Vector3(0.62, 0.7, 0.42).normalize();

/** Soft light lost when fully indoors. */
const SHELTER_DIMMING = 0.42;
/** How quickly eyes adjust, as an exponential rate. */
const ADJUST_RATE = 2.5;
/** What is left of the light in full gloom, wherever that is. */
const GLOOM = { sky: new Color('#a9b6cf'), ground: new Color('#6f6472'), intensity: 1.25 };

const UP = new Vector3(0, 1, 0);
const lightRight = new Vector3().crossVectors(UP, SUN_DIRECTION).normalize();
const lightUp = new Vector3().crossVectors(SUN_DIRECTION, lightRight).normalize();
const center = new Vector3();

/** Sunlight whose single shadow map follows the explorer. */
export function SunLight({
  sun,
  ambient,
}: Pick<AtmosphereSpec, 'sun' | 'ambient'>) {
  const light = useRef<DirectionalLight>(null);
  const softLight = useRef<HemisphereLight>(null);
  const soft = useRef<number>(ambient.intensity);
  const open = useMemo(() => ({ sky: new Color(ambient.sky), ground: new Color(ambient.ground) }), [ambient]);

  useEffect(() => {
    const { current } = light;
    return () => {
      current?.shadow.dispose();
      current?.target.removeFromParent();
    };
  }, []);

  useFrame(({ scene }, delta) => {
    const { gloom } = playerState;
    if (softLight.current) {
      const target = ambient.intensity * (1 - SHELTER_DIMMING * playerState.shelter);
      soft.current = damp(soft.current, target, ADJUST_RATE, delta);
      softLight.current.intensity = lerp(soft.current, GLOOM.intensity, gloom);
      softLight.current.color.lerpColors(open.sky, GLOOM.sky, gloom);
      softLight.current.groundColor.lerpColors(open.ground, GLOOM.ground, gloom);
    }
    if (!light.current) return;
    light.current.intensity = sun.intensity * (1 - gloom);
    // Moving in whole shadow texels stops shadow edges from shimmering.
    const along = center.copy(playerState.position).dot(SUN_DIRECTION);
    const right = Math.round(playerState.position.dot(lightRight) / TEXEL) * TEXEL;
    const up = Math.round(playerState.position.dot(lightUp) / TEXEL) * TEXEL;
    center
      .set(0, 0, 0)
      .addScaledVector(SUN_DIRECTION, along)
      .addScaledVector(lightRight, right)
      .addScaledVector(lightUp, up);
    light.current.target.position.copy(center);
    light.current.position.copy(center).addScaledVector(SUN_DIRECTION, DISTANCE);
    if (!light.current.target.parent) scene.add(light.current.target);
    light.current.target.updateMatrixWorld();
  });

  return (
    <>
      <hemisphereLight ref={softLight} args={[ambient.sky, ambient.ground, ambient.intensity]} />
      <directionalLight
        ref={light}
        color={sun.color}
        intensity={sun.intensity}
        castShadow
        shadow-mapSize={[SHADOW_MAP_SIZE, SHADOW_MAP_SIZE]}
        shadow-camera-left={-SHADOW_REACH}
        shadow-camera-right={SHADOW_REACH}
        shadow-camera-top={SHADOW_REACH}
        shadow-camera-bottom={-SHADOW_REACH}
        shadow-camera-near={1}
        shadow-camera-far={DISTANCE * 2}
        shadow-normalBias={0.05}
        shadow-bias={-0.0004}
      />
    </>
  );
}
