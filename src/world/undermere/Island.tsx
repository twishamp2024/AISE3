import { useFrame } from '@react-three/fiber';
import { CylinderCollider } from '@react-three/rapier';
import { useMemo, useRef, type RefObject } from 'react';
import {
  CircleGeometry, CylinderGeometry, IcosahedronGeometry, MeshBasicMaterial, RingGeometry, TorusGeometry,
  type Group, type Mesh, type PointLight,
} from 'three';
import { merge, paint, place, roughen } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { damp } from '@/lib/math';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Interactable } from '@/systems/interaction/Interactable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { ISLAND } from './layout';
import { BOWL_NOTES } from './sounds';
import { ceiling } from './terrain';

/* Here y = 0 is the ground of the island. */

const MOON = { height: 8.2, radius: 1.25 };
const BOWL_REACH = 2.7;
const RIM = 0.78;
/** Seconds for a ripple to cross the water in a bowl. */
const RIPPLE = 1.4;

interface BowlProps {
  index: number;
  note: number;
  /** Raised each time a bowl sounds, and felt by the moon. */
  warmth: RefObject<number>;
}

function Bowl({ index, note, warmth }: BowlProps) {
  const angle = (index / BOWL_NOTES.length) * Math.PI * 2 + 0.3;
  const size = 1.12 - index * 0.09;
  const ripple = useRef<Mesh>(null);
  const since = useRef(Infinity);
  const body = useDisposable(() =>
    merge([
      place(paint(roughen(new CylinderGeometry(0.2, 0.34, 0.5, 7), 0.03, index + 2), PALETTE.mereRock), { at: [0, 0.2, 0] }),
      place(paint(new CylinderGeometry(0.5, 0.26, 0.36, 9), index % 2 ? PALETTE.mereClay : PALETTE.mereClayShade), { at: [0, 0.6, 0] }),
      place(paint(new CylinderGeometry(0.43, 0.43, 0.02, 9), PALETTE.mereWater), { at: [0, RIM + 0.005, 0] }),
    ]),
  );
  const ring = useDisposable(() => new RingGeometry(0.78, 1, 9).rotateX(-Math.PI / 2));
  const light = useDisposable(() => new MeshBasicMaterial({ color: PALETTE.mereGlow, transparent: true, depthWrite: false }));

  useFrame((_, dt) => {
    if (!ripple.current || since.current > RIPPLE) return;
    since.current += dt;
    const age = Math.min(1, since.current / RIPPLE);
    ripple.current.scale.setScalar(0.06 + age * 0.36);
    light.opacity = 1 - age;
    ripple.current.visible = age < 1;
  });

  return (
    <Interactable
      id={`undermere.bowl-${index + 1}`}
      prompt="Touch the water"
      position={[Math.sin(angle) * BOWL_REACH, 0, Math.cos(angle) * BOWL_REACH]}
      focusOffset={[0, 0.85, 0]}
      reach={2}
      bodyRadius={0.6}
      sound={`waterBowl${note}`}
      onInteract={() => {
        since.current = 0;
        warmth.current = Math.min(1, warmth.current + 0.45);
      }}
    >
      <group scale={size}>
        <mesh geometry={body} material={facetMaterial} castShadow receiveShadow />
        <mesh ref={ripple} geometry={ring} material={light} position-y={RIM + 0.03} visible={false} />
      </group>
      <CylinderCollider args={[0.42, 0.42]} position={[0, 0.4, 0]} collisionGroups={ColliderGroup.solid} />
    </Interactable>
  );
}

/** A great lamp that hangs over the lake. It brightens a little at the sound of the bowls. */
function LowMoon({ warmth }: { warmth: RefObject<number> }) {
  const group = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const up = ceiling(ISLAND.x, ISLAND.z) - ISLAND.height - MOON.height;
  const globe = useDisposable(() =>
    paint(roughen(new IcosahedronGeometry(MOON.radius, 1), 0.06, 3), ({ center }) =>
      center.y > 0.2 ? PALETTE.mereMoon : PALETTE.mereAmber, 0.05),
  );
  const cage = useDisposable(() =>
    merge([
      ...[0, 1, 2].map((index) =>
        place(paint(new TorusGeometry(MOON.radius * 1.16, 0.04, 4, 14), PALETTE.brass), { rotate: [0, (index / 3) * Math.PI, 0] }),
      ),
      place(paint(new TorusGeometry(MOON.radius * 1.16, 0.06, 4, 14), PALETTE.brass), { rotate: [Math.PI / 2, 0, 0] }),
      place(paint(new CylinderGeometry(0.045, 0.045, up, 5), PALETTE.iron), { at: [0, up / 2 + MOON.radius, 0] }),
    ]),
  );

  useFrame(({ clock }, dt) => {
    warmth.current = damp(warmth.current, 0, 0.35, dt);
    if (group.current) {
      group.current.rotation.y = clock.elapsedTime * 0.06;
      group.current.position.y = MOON.height + Math.sin(clock.elapsedTime * 0.35) * 0.1;
      group.current.scale.setScalar(1 + warmth.current * 0.05);
    }
    if (light.current) light.current.intensity = 210 + warmth.current * 150;
  });

  return (
    <group ref={group} position-y={MOON.height}>
      <mesh geometry={globe} material={radiantMaterial} />
      <mesh geometry={cage} material={facetMaterial} />
      <pointLight ref={light} color={PALETTE.mereMoon} intensity={210} distance={44} />
    </group>
  );
}

const WINCH: Block[] = [
  { at: [0, -0.3, 0], size: [2.3, 0.42, 0], sides: 8, taper: 0.94, color: PALETTE.mereClayShade },
  ...[-0.42, 0.42].map((x): Block => ({ at: [x, 0.1, 0], size: [0.14, 0.95, 0.3], color: PALETTE.woodDark })),
  { at: [0, 0.6, 0], size: [0.72, 0.34, 0.34], color: PALETTE.wood },
  { at: [0.62, 0.62, 0], size: [0.28, 0.06, 0.06], color: PALETTE.iron, solid: false },
  { at: [0.74, 0.62, 0], size: [0.06, 0.34, 0.06], color: PALETTE.iron, solid: false },
];

/** The middle of the lake, under the lamp that stands in for a moon. */
export function Island() {
  const warmth = useRef(0);
  const pool = useDisposable(() => place(paint(new CircleGeometry(1.5, 10), PALETTE.merePath), { rotate: [-Math.PI / 2, 0, 0], at: [0, 0.03, 0] }));
  const at = useMemo((): [number, number, number] => [ISLAND.x, ISLAND.height, ISLAND.z], []);
  return (
    <group position={at}>
      <mesh geometry={pool} material={facetMaterial} receiveShadow />
      <LowMoon warmth={warmth} />
      {BOWL_NOTES.map((note, index) => <Bowl key={note} index={index} note={note} warmth={warmth} />)}
      <Inspectable
        id="undermere.moon"
        prompt="Look at the winch"
        focusOffset={[0, 0.85, 0]}
        reach={2.2}
        bodyRadius={0.7}
        inspection={{
          title: 'The low moon',
          text: [
            'A winch with a handle worn smooth. Its chain runs up into the dark and comes down again at the great lamp over the lake. Somebody winds the moon up every evening.',
            'A small calendar is scratched into the frame. It follows the real moon, and it has never missed a night.',
          ],
        }}
      >
        <Blocks blocks={WINCH} />
      </Inspectable>
    </group>
  );
}
