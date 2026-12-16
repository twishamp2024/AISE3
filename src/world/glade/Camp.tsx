import { useFrame } from '@react-three/fiber';
import { ConvexHullCollider, CuboidCollider, CylinderCollider } from '@react-three/rapier';
import { useMemo, useRef, useState } from 'react';
import { BufferAttribute, BufferGeometry, CylinderGeometry, IcosahedronGeometry, OctahedronGeometry } from 'three';
import type { Group, PointLight } from 'three';
import { merge, paint, place, roughen, taperedBox } from '@/art/geometry';
import { facetMaterial, flameMaterial, sheetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { damp } from '@/lib/math';
import { Interactable } from '@/systems/interaction/Interactable';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { CAMP } from './layout';

const TENT = { halfWidth: 1.5, height: 1.95, halfLength: 1.7 };

/** A ridge tent: two sloping sides, a closed back and parted front flaps. */
function tentGeometry(): BufferGeometry {
  const { halfWidth: w, height: h, halfLength: l } = TENT;
  const surface = (points: number[], color: string) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    return paint(geometry, color, 0.015);
  };
  return merge([
    surface([-w, 0, l, 0, h, l, 0, h, -l, -w, 0, l, 0, h, -l, -w, 0, -l], PALETTE.canvas),
    surface([w, 0, l, w, 0, -l, 0, h, -l, w, 0, l, 0, h, -l, 0, h, l], PALETTE.canvas),
    surface([-w, 0, -l, 0, h, -l, w, 0, -l], PALETTE.canvasShade),
    surface([-w, 0, l, -0.45, 0, l + 0.28, 0, h, l], PALETTE.canvasShade),
    surface([w, 0, l, 0, h, l, 0.45, 0, l + 0.28], PALETTE.canvasShade),
    // Bedroll on a groundsheet
    place(paint(taperedBox([2.4, 3], [2.4, 3], 0.04), PALETTE.packShade), {}),
    place(paint(taperedBox([0.8, 2], [0.7, 1.9], 0.14), PALETTE.scarf), { at: [-0.4, 0.04, -0.3] }),
    place(paint(new CylinderGeometry(0.035, 0.035, h + 0.2, 5), PALETTE.wood), {
      at: [0, h / 2 + 0.06, l],
    }),
  ]);
}

function Tent() {
  const geometry = useDisposable(tentGeometry);
  const { halfWidth: w, height: h, halfLength: l } = TENT;
  const hull = useMemo(
    () => new Float32Array([-w, 0, l, w, 0, l, 0, h, l, -w, 0, -l, w, 0, -l, 0, h, -l]),
    [w, h, l],
  );
  return (
    <group position={[-4.3, 0, 0.6]} rotation-y={0.75}>
      <mesh geometry={geometry} material={sheetMaterial} castShadow receiveShadow />
      <ConvexHullCollider args={[hull]} collisionGroups={ColliderGroup.solid} />
    </group>
  );
}

function Campfire() {
  const [lit, setLit] = useState(true);
  const flames = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const strength = useRef(1);

  const hearth = useDisposable(() =>
    merge([
      ...Array.from({ length: 8 }, (_, index) => {
        const angle = (index / 8) * Math.PI * 2;
        return place(
          paint(roughen(new IcosahedronGeometry(0.17, 0), 0.04, index), PALETTE.stoneDark, 0.06),
          { at: [Math.cos(angle) * 0.58, 0.06, Math.sin(angle) * 0.58], rotate: [0, angle, 0] },
        );
      }),
      ...[0, 1, 2].map((index) =>
        place(paint(new CylinderGeometry(0.06, 0.075, 0.8, 5), PALETTE.woodDark, 0.04), {
          at: [0, 0.12 + index * 0.03, 0],
          rotate: [Math.PI / 2 - 0.16, (index / 3) * Math.PI, 0],
        }),
      ),
    ]),
  );
  const flame = useDisposable(() => new OctahedronGeometry(0.2).scale(1, 1.9, 1));

  useFrame(({ clock }, delta) => {
    strength.current = damp(strength.current, lit ? 1 : 0, 6, delta);
    const time = clock.elapsedTime;
    const flicker = 0.9 + Math.sin(time * 9) * 0.06 + Math.sin(time * 15.7) * 0.05;
    if (light.current) light.current.intensity = 7 * strength.current * flicker;
    flames.current?.children.forEach((child, index) => {
      const sway = Math.sin(time * (5 + index) + index * 2);
      child.visible = strength.current > 0.02;
      child.scale.setScalar(Math.max(0.001, strength.current * (0.85 - index * 0.2 + sway * 0.1)));
      child.rotation.y = time * (0.9 + index * 0.4);
    });
  });

  return (
    <Interactable
      id="glade.campfire"
      prompt={lit ? 'Put out the campfire' : 'Light the campfire'}
      position={[-0.4, 0, -1.6]}
      focusOffset={[0, 0.5, 0]}
      onInteract={() => setLit(!lit)}
    >
      <mesh geometry={hearth} material={facetMaterial} castShadow receiveShadow />
      <group ref={flames}>
        <mesh geometry={flame} material={flameMaterial} position={[0, 0.42, 0]} />
        <mesh geometry={flame} material={flameMaterial} position={[0.15, 0.32, 0.08]} />
        <mesh geometry={flame} material={flameMaterial} position={[-0.13, 0.3, -0.09]} />
      </group>
      <pointLight ref={light} color={PALETTE.flame} distance={9} position-y={0.7} />
      <CylinderCollider
        args={[0.14, 0.62]}
        position={[0, 0.14, 0]}
        collisionGroups={ColliderGroup.solid}
      />
    </Interactable>
  );
}

const CRATE = { width: 1, depth: 0.7, height: 0.55 };

function SupplyCrate() {
  const [open, setOpen] = useState(false);
  const openInspection = useInteractionStore((state) => state.openInspection);
  const lid = useRef<Group>(null);
  const { width, depth, height } = CRATE;

  const geometry = useDisposable(() => {
    const plank = (size: [number, number, number], at: [number, number, number], color: string) =>
      place(paint(taperedBox([size[0], size[2]], [size[0], size[2]], size[1]), color), { at });
    const side = 0.06;
    const chest = merge([
      plank([width - side * 2, height, side], [0, 0, depth / 2 - side / 2], PALETTE.wood),
      plank([width - side * 2, height, side], [0, 0, -depth / 2 + side / 2], PALETTE.wood),
      plank([side, height, depth], [width / 2 - side / 2, 0, 0], PALETTE.woodDark),
      plank([side, height, depth], [-width / 2 + side / 2, 0, 0], PALETTE.woodDark),
      plank([width - side * 2, 0.05, depth - side * 2], [0, 0, 0], PALETTE.woodDark),
      plank([0.12, 0.12, 0.04], [0, height - 0.16, depth / 2], PALETTE.brass),
      // Folded maps, a blanket and a flask
      plank([0.36, 0.3, 0.42], [-0.22, 0.06, 0], PALETTE.canvas),
      plank([0.3, 0.22, 0.46], [0.16, 0.06, 0], PALETTE.canvasShade),
      place(paint(new CylinderGeometry(0.05, 0.06, 0.3, 6), PALETTE.scarf), { at: [0.38, 0.22, 0.05] }),
    ]);
    const cover = merge([
      plank([width + 0.04, 0.08, depth + 0.04], [0, 0, depth / 2], PALETTE.wood),
      plank([0.1, 0.1, depth + 0.06], [-0.32, 0, depth / 2], PALETTE.woodDark),
      plank([0.1, 0.1, depth + 0.06], [0.32, 0, depth / 2], PALETTE.woodDark),
    ]);
    return { chest, cover, dispose: () => [chest, cover].forEach((part) => part.dispose()) };
  });

  useFrame((_, delta) => {
    if (lid.current) lid.current.rotation.x = damp(lid.current.rotation.x, open ? -1.9 : 0, 7, delta);
  });

  return (
    <Interactable
      id="glade.supply-crate"
      prompt={open ? 'Look inside the crate' : 'Open the supply crate'}
      position={[3.3, 0, -0.8]}
      rotation={-0.5}
      focusOffset={[0, 0.55, 0]}
      onInteract={() => {
        if (!open) return setOpen(true);
        openInspection({
          title: 'Supply crate',
          text: [
            'A wool blanket, a flask that is somehow still warm, and a bundle of hand-drawn maps.',
            'No two maps agree on the coastline. Someone has written on the top one: “All of these are right.”',
          ],
        });
      }}
    >
      <mesh geometry={geometry.chest} material={facetMaterial} castShadow receiveShadow />
      <group ref={lid} position={[0, height, -depth / 2]}>
        <mesh geometry={geometry.cover} material={facetMaterial} castShadow receiveShadow />
      </group>
      <CuboidCollider
        args={[width / 2, height / 2 + 0.04, depth / 2]}
        position={[0, height / 2 + 0.04, 0]}
        collisionGroups={ColliderGroup.solid}
      />
    </Interactable>
  );
}

const LOGS: readonly { at: [number, number, number]; yaw: number }[] = [
  { at: [1.2, 0.2, -2.9], yaw: 0.7 },
  { at: [-2.1, 0.2, -2.8], yaw: -0.65 },
];

function LogSeats() {
  const geometry = useDisposable(() =>
    paint(
      roughen(new CylinderGeometry(0.23, 0.25, 1.7, 7).rotateZ(Math.PI / 2), 0.03, 8),
      ({ normal }) => (Math.abs(normal.x) > 0.7 ? PALETTE.rope : PALETTE.trunk),
    ),
  );
  return LOGS.map(({ at, yaw }) => (
    <group key={yaw} position={at} rotation-y={yaw}>
      <mesh geometry={geometry} material={facetMaterial} castShadow receiveShadow />
      <CuboidCollider args={[0.85, 0.22, 0.22]} collisionGroups={ColliderGroup.solid} />
    </group>
  ));
}

export function Camp() {
  return (
    <group position={[CAMP.x, CAMP.height, CAMP.z]}>
      <Tent />
      <Campfire />
      <SupplyCrate />
      <LogSeats />
    </group>
  );
}
