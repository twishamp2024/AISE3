import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, type CSSProperties } from 'react';
import {
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  LineBasicMaterial,
  MeshBasicMaterial,
  type Group,
} from 'three';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { damp } from '@/lib/math';
import { CATALOGUE, type DimensionId, type PlaceId } from '@/systems/dimensions/catalogue';
import { destinationsFrom } from './destinations';
import { emblemGeometry } from './emblems';
import { arrangeCards } from './hologramLayout';
import { PORTAL } from './portalLayout';
import { useTravelStore } from './travelStore';

const CARD_HEIGHT = 0.28;

interface DestinationCardProps {
  id: PlaceId;
  x: number;
  y: number;
  size: number;
  /** Takes keyboard focus when the hologram opens. */
  first: boolean;
}

function DestinationCard({ id, x, y, size, first }: DestinationCardProps) {
  const { name, accent } = CATALOGUE[id];
  const selected = useTravelStore((state) => state.selected === id);
  const select = () => useTravelStore.getState().select(id);

  const card = useRef<Group>(null);
  const emblem = useRef<Group>(null);
  const button = useRef<HTMLButtonElement>(null);

  const model = useDisposable(() => emblemGeometry(id));
  const glass = useDisposable(() =>
    new CylinderGeometry(0.52, 0.52, 0.03, 6).rotateY(Math.PI / 6).rotateX(Math.PI / 2),
  );
  const edges = useDisposable(() => new EdgesGeometry(glass, 30));
  const glassMaterial = useDisposable(
    () => new MeshBasicMaterial({ color: PALETTE.hologramGlass, transparent: true, opacity: 0.62, fog: false }),
  );
  const edgeMaterial = useDisposable(
    () => new LineBasicMaterial({ color: accent, transparent: true, fog: false }),
  );

  // The label mounts a moment after the card. Scrolling is prevented because
  // it may still be outside the view while the camera moves into place.
  useEffect(() => {
    if (!first) return;
    const timer = window.setTimeout(() => button.current?.focus({ preventScroll: true }), 60);
    return () => window.clearTimeout(timer);
  }, [first]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (card.current) {
      const scale = damp(card.current.scale.x, selected ? 1.16 : 1, 9, dt);
      card.current.scale.setScalar(scale);
      card.current.position.y = CARD_HEIGHT + Math.sin(clock.elapsedTime * 1.3 + x * 2) * 0.025;
    }
    if (emblem.current) emblem.current.rotation.y += dt * (selected ? 1.1 : 0.3);
    glassMaterial.opacity = damp(glassMaterial.opacity, selected ? 0.82 : 0.62, 9, dt);
    edgeMaterial.opacity = damp(edgeMaterial.opacity, selected ? 1 : 0.55, 9, dt);
  });

  return (
    <group position={[x, y, 0]} scale={size}>
      <group ref={card} scale={0.01} position-y={CARD_HEIGHT}>
        <mesh geometry={glass} material={glassMaterial} onClick={select} renderOrder={1} />
        <lineSegments geometry={edges} material={edgeMaterial} renderOrder={2} />
        <group ref={emblem} position={[0, -0.24, 0.2]}>
          <mesh geometry={model} material={radiantMaterial} />
        </group>
      </group>
      <Html center position={[0, -0.5, 0.1]} zIndexRange={[4, 0]}>
        <button
          ref={button}
          type="button"
          className="destination"
          style={{ '--accent': accent } as CSSProperties}
          aria-pressed={selected}
          onClick={select}
        >
          {name}
        </button>
      </Html>
    </group>
  );
}

/** The floating destination chooser, projected from the portal's base. */
export function Hologram({ place, leadsTo }: { place: PlaceId; leadsTo?: DimensionId }) {
  const destinations = destinationsFrom(place, leadsTo);
  const aspect = useThree(({ size }) => size.width / size.height);

  const beam = useDisposable(() => new ConeGeometry(1, 1, 5, 1, true).rotateX(Math.PI).translate(0, 0.5, 0));
  const beamMaterial = useDisposable(
    () =>
      new MeshBasicMaterial({
        color: CATALOGUE.nexus.accent,
        transparent: true,
        opacity: 0.13,
        side: DoubleSide,
        depthWrite: false,
        fog: false,
      }),
  );

  const { size, width, cards } = arrangeCards(destinations.length, aspect);

  return (
    <group position={[0, PORTAL.centerHeight, PORTAL.hologramDistance]}>
      <mesh
        geometry={beam}
        material={beamMaterial}
        position-y={-PORTAL.centerHeight + 0.1}
        scale={[width * 0.55, PORTAL.centerHeight + 0.1, 0.5]}
      />
      {destinations.map((id, index) => (
        <DestinationCard
          key={id}
          id={id}
          size={size}
          first={index === 0}
          {...cards[index]}
        />
      ))}
    </group>
  );
}
