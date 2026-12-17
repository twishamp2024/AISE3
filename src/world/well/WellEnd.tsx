import { useFrame } from '@react-three/fiber';
import { TrimeshCollider } from '@react-three/rapier';
import { useState } from 'react';
import { MeshBasicMaterial } from 'three';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { FrameOrder } from '@/config/frameOrder';
import { smoothstep } from '@/lib/math';
import { Climbable } from '@/systems/climbing/Climbable';
import { playerState } from '@/systems/player/playerState';
import { SHAFT, WELL_CLIMB } from './passage';
import { endOfShaft, ropeGeometry, shaftGeometry } from './wellGeometry';

const shaftMaterial = new MeshBasicMaterial({ vertexColors: true, fog: false });

const lightMaterial = () => new MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, depthWrite: false });

/**
 * One end of the well: its shaft, its rope, and the way along it.
 *
 * Each world has only its own half of the view. The light at the far end stands
 * in for the other, and closes over this end as it falls out of sight. At the seam
 * both are closed, so the two worlds look exactly alike.
 */
export function WellEnd({ end }: { end: 'top' | 'bottom' }) {
  const { origin } = WELL_CLIMB[end];
  const shaft = useDisposable(shaftGeometry);
  const rope = useDisposable(ropeGeometry);
  const daylight = useDisposable(() => endOfShaft(SHAFT.neck + 0.1, PALETTE.desertHorizon, PALETTE.cloud, 'down'));
  const below = useDisposable(() => endOfShaft(SHAFT.radius, PALETTE.mereRock, PALETTE.mereMossLight, 'up'));
  const daylightMaterial = useDisposable(lightMaterial);
  const belowMaterial = useDisposable(lightMaterial);
  const [wall] = useState(() => {
    const vertices = Float32Array.from(shaft.getAttribute('position').array);
    return { vertices, indices: Uint32Array.from({ length: vertices.length / 3 }, (_, index) => index) };
  });

  useFrame(() => {
    const height = playerState.position.y - origin[1];
    daylightMaterial.opacity = end === 'bottom' ? 1 : 1 - smoothstep(-8.6, -5.2, height);
    belowMaterial.opacity = end === 'top' ? 1 : smoothstep(-13.5, -10.4, height);
    daylightMaterial.visible = daylightMaterial.opacity > 0;
    belowMaterial.visible = belowMaterial.opacity > 0;
  }, FrameOrder.surroundings);

  return (
    <>
      <group position={origin as [number, number, number]}>
        <mesh geometry={shaft} material={shaftMaterial} />
        <TrimeshCollider args={[wall.vertices, wall.indices]} collisionGroups={ColliderGroup.solid} />
        <mesh geometry={rope} material={facetMaterial} castShadow />
        <mesh geometry={daylight} material={daylightMaterial} position-y={-0.15} />
        <mesh geometry={below} material={belowMaterial} position-y={SHAFT.bottom + 0.4} />
      </group>
      <Climbable
        id={`${WELL_CLIMB[end].place}.rope`}
        climb={WELL_CLIMB}
        leads={end === 'top' ? 'down' : 'up'}
        catches={end === 'top' ? SHAFT.neck : undefined}
      />
    </>
  );
}
