import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import { IcosahedronGeometry, TorusGeometry, type Group, type PointLight } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { damp, lerp } from '@/lib/math';
import { CATALOGUE, DIMENSION_IDS } from '@/systems/dimensions/catalogue';
import { Interactable } from '@/systems/interaction/Interactable';
import { Blocks, type Block } from '@/world/shared/Blocks';

const PLINTH: Block[] = [
  { at: [0, 0, 0], size: [1.9, 0.18, 0], sides: 8, taper: 0.92, color: PALETTE.builderPearl },
  { at: [0, 0.18, 0], size: [1.1, 0.62, 0], sides: 8, taper: 0.75, color: PALETTE.builder },
  { at: [0, 0.8, 0], size: [1.2, 0.14, 0], sides: 8, color: PALETTE.builderPearl },
];

/** The five worlds around the Nexus, each in the colour of its own portal. */
const chartGeometry = () =>
  merge([
    paint(new IcosahedronGeometry(0.17, 0), PALETTE.rune, 0.06),
    ...DIMENSION_IDS.map((id, index) => {
      const angle = (index / DIMENSION_IDS.length) * Math.PI * 2;
      const reach = 0.75 + (index % 2) * 0.32;
      return place(paint(new IcosahedronGeometry(0.14, 0), CATALOGUE[id].accent, 0.08), {
        at: [Math.cos(angle) * reach, Math.sin(index * 2.1) * 0.16, Math.sin(angle) * reach],
      });
    }),
    ...[0.75, 1.07].map((radius) =>
      place(paint(new TorusGeometry(radius, 0.009, 3, 20), PALETTE.alienGlow, 0), { rotate: [Math.PI / 2, 0, 0] }),
    ),
  ]);

/** A small model of every place the portals lead. It wakes at a touch. */
export function WorldChart() {
  const [awake, setAwake] = useState(false);
  const worlds = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const shown = useRef(0);
  const chart = useDisposable(chartGeometry);

  useFrame(({ clock }, dt) => {
    if (!worlds.current || !light.current) return;
    shown.current = damp(shown.current, awake ? 1 : 0, 2.2, dt);
    const bob = Math.sin(clock.elapsedTime * 0.8) * 0.04;
    worlds.current.position.y = lerp(1.2, 1.75, shown.current) + bob;
    worlds.current.scale.setScalar(lerp(0.3, 1, shown.current));
    worlds.current.rotation.y += dt * lerp(0.08, 0.35, shown.current);
    light.current.intensity = lerp(9, 17, shown.current);
  });

  return (
    <Interactable
      id="unknown-planet.chart"
      prompt={awake ? 'Fold the chart away' : 'Wake the chart'}
      sound="hologram"
      onInteract={() => setAwake(!awake)}
      focusOffset={[0, 1.2, 0]}
      bodyRadius={0.8}
      markerOffset={0.95}
    >
      <Blocks blocks={PLINTH} />
      <group ref={worlds}>
        <mesh geometry={chart} material={radiantMaterial} />
      </group>
      <pointLight ref={light} color={PALETTE.alienGlow} intensity={9} distance={15} position-y={1.9} />
    </Interactable>
  );
}
