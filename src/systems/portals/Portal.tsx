import { useFrame } from '@react-three/fiber';
import { CuboidCollider } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import { Color, type Mesh } from 'three';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { damp } from '@/lib/math';
import { SoundSource } from '@/systems/audio/SoundSource';
import { placeInfo, type PlaceId } from '@/systems/dimensions/catalogue';
import type { PortalPlacement } from '@/systems/dimensions/place';
import { Interactable } from '@/systems/interaction/Interactable';
import { createEnergyMaterial } from './energyMaterial';
import { Hologram } from './Hologram';
import { JOURNEY, pullAt } from './journey';
import { energyGeometry, gateGeometry, gateStonesGeometry } from './portalGeometry';
import { PORTAL } from './portalLayout';
import { travelState } from './travelState';
import { useTravelStore } from './travelStore';

interface PortalProps {
  id: string;
  /** The place this portal stands in. */
  place: PlaceId;
  placement: PortalPlacement;
}

const WHITE = new Color('#ffffff');

/** A gate to other worlds. Walk up to it and press E. */
export function Portal({ id, place, placement }: PortalProps) {
  const { position, rotation, leadsTo } = placement;
  const choosing = useTravelStore((state) => state.phase === 'choosing' && state.portal?.id === id);
  const restingAccent = placeInfo(leadsTo ?? place).accent;

  const gate = useDisposable(gateGeometry);
  const stones = useDisposable(gateStonesGeometry);
  const surface = useDisposable(energyGeometry);
  const material = useDisposable(() => createEnergyMaterial(restingAccent));
  const swirl = useRef<Mesh>(null);
  const accent = useMemo(() => new Color(restingAccent), [restingAccent]);
  const nextAccent = useMemo(() => new Color(), []);

  /** How excited the surface should be, and in which colour. */
  function target(): { energy: number; color: string } {
    const { phase, portal, selected } = useTravelStore.getState();
    if (portal?.id === id) {
      const color = selected ? placeInfo(selected).accent : restingAccent;
      if (phase === 'choosing') return { energy: 0.35, color };
      if (phase === 'departing') return { energy: 0.45 + 0.55 * pullAt(travelState.elapsed), color };
    }
    const isExit = phase === 'arriving' && (!leadsTo || leadsTo === portal?.place);
    return {
      energy: isExit ? 1 - travelState.elapsed / JOURNEY.arrive : 0,
      color: restingAccent,
    };
  }

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { energy, color } = target();
    const { uniforms } = material;
    uniforms.energy.value = damp(uniforms.energy.value, energy, 6, dt);
    uniforms.time.value += dt * (1 + uniforms.energy.value * 2);
    accent.lerp(nextAccent.set(color), 1 - Math.exp(-5 * dt));
    uniforms.accent.value.copy(accent);
    uniforms.deep.value.copy(accent).multiplyScalar(0.22);
    uniforms.glow.value.copy(accent).lerp(WHITE, 0.75);
    if (swirl.current) swirl.current.rotation.z += dt * (0.25 + uniforms.energy.value * 3);
  });

  const { centerHeight } = PORTAL;

  return (
    <Interactable
      id={id}
      prompt={leadsTo ? `Activate the portal to ${placeInfo(leadsTo).name}` : 'Activate the portal'}
      position={position}
      rotation={rotation}
      focusOffset={[0, centerHeight - 0.2, 0.35]}
      reach={3.6}
      bodyRadius={0.8}
      markerOffset={1.9}
      onInteract={() => useTravelStore.getState().open({ id, place, placement })}
    >
      <mesh geometry={gate} material={facetMaterial} castShadow receiveShadow />
      <mesh geometry={stones} material={radiantMaterial} />
      <mesh ref={swirl} geometry={surface} material={material} position-y={centerHeight} />
      <SoundSource loop="portal" position={[0, centerHeight, 0]} level={0.07} reach={10} />
      {choosing && <Hologram place={place} leadsTo={leadsTo} />}

      <CuboidCollider
        args={[2.25, 0.1, 1.36]}
        position={[0, 0.1, 0]}
        collisionGroups={ColliderGroup.solid}
      />
      <CuboidCollider
        args={[1.72, 0.09, 0.97]}
        position={[0, 0.29, 0]}
        collisionGroups={ColliderGroup.solid}
      />
      <CuboidCollider
        args={[1.95, 2, 0.3]}
        position={[0, 2, 0]}
        collisionGroups={ColliderGroup.solid}
      />
    </Interactable>
  );
}
