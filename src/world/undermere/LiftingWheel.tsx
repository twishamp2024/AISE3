import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  BoxGeometry, CylinderGeometry, Matrix4, OctahedronGeometry, TorusGeometry, type Group, type InstancedMesh,
} from 'three';
import { merge, paint, place, roughen } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { SoundSource } from '@/systems/audio/SoundSource';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { WHEEL } from './layout';
import { ceiling } from './terrain';

/* Here y = 0 is the ground, the lake is towards -X, and the wheel turns about the X axis. */

const AXLE = 2.5;
const RADIUS = 2.05;
const PADDLES = 10;
const TURN_RATE = 0.42;
/** The falling water meets the far side of the wheel. */
const FALL = { x: 0, z: -2.35 };
const CHAIN = { x: -1.55, gap: 0.34, buckets: 18, speed: 0.55, bottom: 1.1 };
const TOP = ceiling(WHEEL.x + CHAIN.x, WHEEL.z) - WHEEL.height + 0.6;
const DROPS = 46;

const FRAME: Block[] = [
  ...[-0.85, 0.85].flatMap((x): Block[] => [
    { at: [x, -0.4, -0.5], size: [0.3, AXLE + 0.5, 0.4], tilt: [0.18, 0], color: PALETTE.mereClayShade, wear: 0.04 },
    { at: [x, -0.4, 0.5], size: [0.3, AXLE + 0.5, 0.4], tilt: [-0.18, 0], color: PALETTE.mereClayShade, wear: 0.04 },
  ]),
  // Basin around the foot of the fall
  { at: [0, -0.4, -3.9], size: [3.4, 0.95, 0.4], color: PALETTE.mereRockLight, wear: 0.06 },
  { at: [1.6, -0.4, -2.4], size: [0.4, 0.9, 3.2], color: PALETTE.mereRock, wear: 0.06 },
  { at: [-1.6, -0.4, -2.9], size: [0.4, 0.9, 2.2], color: PALETTE.mereRock, wear: 0.06 },
  // Trough that the chain dips into
  { at: [CHAIN.x - 0.1, -0.3, 0.2], size: [0.9, 1.05, 1.5], color: PALETTE.mereClay, wear: 0.03 },
  { at: [CHAIN.x - 0.1, 0.76, 0.2], size: [0.72, 0.03, 1.3], color: PALETTE.mereWater, solid: false },
  { at: [0, 0.18, -2.35], size: [2.8, 0.06, 2.7], color: PALETTE.mereWater, solid: false },
];

const wheelGeometry = () =>
  merge([
    ...[-0.5, 0.5].map((x) =>
      place(paint(new TorusGeometry(RADIUS, 0.1, 4, 14), PALETTE.wood), { at: [x, 0, 0], rotate: [0, Math.PI / 2, 0] }),
    ),
    place(paint(new CylinderGeometry(0.15, 0.15, 2.3, 7), PALETTE.woodDark), { rotate: [0, 0, Math.PI / 2] }),
    ...Array.from({ length: PADDLES }, (_, index) => {
      const angle = (index / PADDLES) * Math.PI * 2;
      return place(
        merge([
          place(paint(new BoxGeometry(1.05, 0.5, 0.07), index % 2 ? PALETTE.wood : PALETTE.canvasShade), { at: [0, RADIUS + 0.05, 0] }),
          place(paint(new BoxGeometry(0.09, RADIUS, 0.09), PALETTE.woodDark), { at: [0, RADIUS / 2, 0] }),
        ]),
        { rotate: [angle, 0, 0] },
      );
    }),
  ]);

/** Pale ribbons of water, from a crack in the roof. */
const fallGeometry = () => {
  const tall = ceiling(WHEEL.x + FALL.x, WHEEL.z + FALL.z) - WHEEL.height + 0.5;
  return merge(
    [[-0.28, 0.42, PALETTE.mereMossLight], [0.12, 0.36, PALETTE.mereGlow], [0.4, 0.24, PALETTE.mereWater]].map(([x, width, color], index) =>
      place(paint(roughen(new CylinderGeometry((width as number) * 0.55, width as number, tall, 5, 5), 0.07, index + 5), color as string, 0.07), {
        at: [x as number, tall / 2, index * 0.07], scale: [1, 1, 0.45],
      }),
    ),
  );
};

/** A wheel turned by falling water, sending small buckets up through the roof. */
export function LiftingWheel() {
  const wheel = useRef<Group>(null);
  const chain = useRef<InstancedMesh>(null);
  const spray = useRef<InstancedMesh>(null);
  const wheelShape = useDisposable(wheelGeometry);
  const fall = useDisposable(fallGeometry);
  const bucket = useDisposable(() =>
    merge([
      place(paint(new CylinderGeometry(0.14, 0.1, 0.22, 6), PALETTE.brass), { at: [0, 0, 0] }),
      place(paint(new CylinderGeometry(0.115, 0.115, 0.02, 6), PALETTE.mereWater), { at: [0, 0.11, 0] }),
    ]),
  );
  const ropes = useDisposable(() =>
    merge([-CHAIN.gap, CHAIN.gap].map((z) =>
      place(paint(new CylinderGeometry(0.025, 0.025, TOP - 0.6, 4), PALETTE.rope), { at: [CHAIN.x, TOP / 2 + 0.4, 0.2 + z] }),
    )),
  );
  const drop = useDisposable(() => paint(new OctahedronGeometry(0.06), PALETTE.mereGlow, 0.04));
  const { matrix, drops } = useMemo(() => {
    const random = createRandom(88);
    return {
      matrix: new Matrix4(),
      drops: Array.from({ length: DROPS }, () => ({ x: random() * 1.3 - 0.65, z: random() * 1.1 - 0.5, phase: random(), pace: 0.7 + random() * 0.6 })),
    };
  }, []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    if (wheel.current) wheel.current.rotation.x = -time * TURN_RATE;
    const rise = TOP - CHAIN.bottom;
    if (chain.current) {
      for (let index = 0; index < CHAIN.buckets; index++) {
        // Full buckets go up one side, and empty ones come down the other upside down.
        const along = ((time * CHAIN.speed) / (rise * 2) + index / CHAIN.buckets) % 1;
        const up = along < 0.5;
        matrix.makeRotationX(up ? 0 : Math.PI);
        matrix.setPosition(CHAIN.x, CHAIN.bottom + rise * (up ? along * 2 : 2 - along * 2), 0.2 + (up ? -CHAIN.gap : CHAIN.gap));
        chain.current.setMatrixAt(index, matrix);
      }
      chain.current.instanceMatrix.needsUpdate = true;
    }
    if (spray.current) {
      drops.forEach(({ x, z, phase, pace }, index) => {
        const age = (time * pace + phase) % 1;
        matrix.makeScale(1 - age, 1 - age, 1 - age);
        matrix.setPosition(FALL.x + x * (1 + age), 0.25 + age * (1.6 - age * 1.5) * 1.4, FALL.z + z * (1 + age));
        spray.current!.setMatrixAt(index, matrix);
      });
      spray.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group position={[WHEEL.x, WHEEL.height, WHEEL.z]}>
      <Blocks blocks={FRAME} />
      <group ref={wheel} position-y={AXLE}>
        <mesh geometry={wheelShape} material={facetMaterial} castShadow />
      </group>
      <mesh geometry={fall} material={radiantMaterial} position={[FALL.x, 0, FALL.z]} />
      <mesh geometry={ropes} material={facetMaterial} />
      <instancedMesh ref={chain} args={[bucket, facetMaterial, CHAIN.buckets]} frustumCulled={false} />
      <instancedMesh ref={spray} args={[drop, radiantMaterial, DROPS]} frustumCulled={false} />
      <SoundSource loop="liftingWheel" position={[0, 1.5, -1]} level={0.34} reach={22} />
      <Inspectable
        id="undermere.lifting-chain"
        prompt="Look at the chain of buckets"
        position={[CHAIN.x, 0, 0.2]}
        focusOffset={[0, 1.25, 0]}
        bodyRadius={0.8}
        markerOffset={0.7}
        inspection={{
          title: 'The lifting chain',
          text: [
            'Falling water turns the wheel, and the wheel draws a chain of little brass buckets up through a hole in the roof. They go up full and come back empty.',
            'In the desert overhead, a pump turns in the wind and believes it is doing all the work. Nobody down here has had the heart to say.',
          ],
        }}
      >
        {null}
      </Inspectable>
    </group>
  );
}
