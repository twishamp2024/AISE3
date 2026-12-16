import { useFrame } from '@react-three/fiber';
import { CuboidCollider } from '@react-three/rapier';
import { useRef } from 'react';
import { BoxGeometry, CylinderGeometry, TorusGeometry, type Group, type Mesh } from 'three';
import { merge, paint, place, taperedBox } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { damp } from '@/lib/math';
import { SoundSource } from '@/systems/audio/SoundSource';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { CONVEYOR, FIRST_CASTING, FLOOR } from './factoryLayout';

/** The engine lies along x, with its flywheel at the eastern end. */
const WHEEL = { x: -4.6, y: 1.95, z: -3.9, radius: 1.6 };
const CRANK = 0.5;
const ROD = 2.1;
/** The rod and piston move in front of the flywheel. */
const ROD_Z = WHEEL.z + 0.5;

const GEARS = [
  { x: -7.6, y: 4.15, radius: 0.9, teeth: 16 },
  { x: -6.35, y: 4.91, radius: 0.5625, teeth: 10 },
] as const;
const GEAR_Z = -5.42;

/** Turns the small gear so its teeth fall between those of the big one. */
const GEAR_PHASE = (() => {
  const [a, b] = GEARS;
  const contact = Math.atan2(b.y - a.y, b.x - a.x);
  const ratio = a.teeth / b.teeth;
  return contact * (1 + ratio) + Math.PI + Math.PI / b.teeth;
})();

/** At full power, in radians and metres per second. Deliberately unhurried. */
const WHEEL_SPEED = 1.3;
const BELT_SPEED = 0.32;

const RAILING = { front: -2.2, east: -2.5, west: -11.6, back: -5.6 };

const rail = (x: readonly [number, number], z: readonly [number, number], y: number) =>
  blockSpanning([x[0] - 0.035, x[1] + 0.035], [y, y + 0.07], [z[0] - 0.035, z[1] + 0.035], {
    color: PALETTE.petalGold, solid: false,
  });

const ENGINE: Block[] = [
  // Bed, cylinder and guides
  { at: [-8, FLOOR, ROD_Z], size: [3.6, 1.1, 0.9], color: PALETTE.gateShade },
  { at: [-9, 1.2, ROD_Z], size: [1.7, 1.5, 1.1], color: PALETTE.gate },
  { at: [-9, 2.7, ROD_Z], size: [1.2, 0.2, 0.8], color: PALETTE.brass, solid: false },
  { at: [-7.2, 1.2, ROD_Z + 0.22], size: [1.9, 0.5, 0.1], color: PALETTE.steel, solid: false },
  { at: [-7.2, 1.2, ROD_Z - 0.22], size: [1.9, 0.5, 0.1], color: PALETTE.steel, solid: false },
  // Bearings on either side of the flywheel
  { at: [WHEEL.x, FLOOR, WHEEL.z + 0.95], size: [0.75, WHEEL.y, 0.3], taper: 0.6, color: PALETTE.gateShade },
  { at: [WHEEL.x, FLOOR, WHEEL.z - 0.55], size: [0.75, WHEEL.y, 0.3], taper: 0.6, color: PALETTE.gateShade },
  // Boiler, with its flue going out through the roof
  { at: [-10.5, FLOOR, -4.6], size: [1.9, 3.4, 0], sides: 10, color: PALETTE.rustedSteel },
  { at: [-10.5, FLOOR + 3.4, -4.6], size: [1.9, 0.55, 0], sides: 10, taper: 0.35, color: PALETTE.rustedSteel },
  { at: [-10.5, 3.9, -4.6], size: [0.55, 3.4, 0], sides: 8, color: PALETTE.steelDark, solid: false },
  ...[0.9, 2.1, 3.2].map((y): Block => ({
    at: [-10.5, y, -4.6], size: [2, 0.12, 0], sides: 10, color: PALETTE.steelDark, solid: false,
  })),
  { at: [-10.2, 0.45, -3.68], size: [0.75, 0.6, 0.16], color: PALETTE.iron, solid: false },
  // Steam pipe
  { at: [-9, 2.9, ROD_Z], size: [0.2, 0.75, 0.2], sides: 6, color: PALETTE.brass, solid: false },
  blockSpanning([-9.1, -8.9], [3.55, 3.75], [-4.6, ROD_Z + 0.1], { color: PALETTE.brass, solid: false }),
  blockSpanning([-9.9, -8.9], [3.55, 3.75], [-4.7, -4.5], { color: PALETTE.brass, solid: false }),
  // Plate on the back wall that carries the gears
  blockSpanning([-8.2, -5.9], [3.9, 4.35], [-5.6, GEAR_Z - 0.08], { color: PALETTE.steelDark, solid: false }),
  // Railing
  ...[0.55, 1.02].flatMap((y) => [
    rail([RAILING.west, RAILING.east], [RAILING.front, RAILING.front], y),
    rail([RAILING.east, RAILING.east], [RAILING.back, RAILING.front], y),
  ]),
  ...[-11.4, -9.2, -7, -4.8, RAILING.east].map((x): Block => ({
    at: [x, FLOOR, RAILING.front], size: [0.09, 1, 0.09], color: PALETTE.petalGold, solid: false,
  })),
  ...[-5.4, -3.8].map((z): Block => ({
    at: [RAILING.east, FLOOR, z], size: [0.09, 1, 0.09], color: PALETTE.petalGold, solid: false,
  })),
];

const { west, east, z: BELT_Z, width: BELT_WIDTH, height: BELT_HEIGHT } = CONVEYOR;
const housing = (from: number, to: number): Block[] => [
  blockSpanning([from, to], [FLOOR, 1.75], [BELT_Z - 0.75, BELT_Z + 0.75], { color: PALETTE.gate }),
  blockSpanning([from + 0.15, to - 0.15], [1.75, 2.1], [BELT_Z - 0.5, BELT_Z + 0.5], { color: PALETTE.gateShade }),
];
/** Dark mouths, so castings seem to come from somewhere. */
const mouth = (x: number): Block => ({
  at: [x, BELT_HEIGHT - 0.05, BELT_Z], size: [0.05, 0.72, 0.95], color: PALETTE.ink, solid: false,
});

const LINE: Block[] = [
  ...housing(west.from, west.to),
  ...housing(east.from, east.to),
  mouth(west.to),
  mouth(east.from),
  blockSpanning([west.to, east.from], [BELT_HEIGHT - 0.16, BELT_HEIGHT], [BELT_Z - BELT_WIDTH / 2, BELT_Z + BELT_WIDTH / 2], {
    color: PALETTE.iron,
  }),
  ...[-1, 1].map((side) =>
    blockSpanning(
      [west.to, east.from], [BELT_HEIGHT - 0.22, BELT_HEIGHT + 0.06],
      [BELT_Z + side * 0.53 - 0.04, BELT_Z + side * 0.53 + 0.04], { color: PALETTE.rustedSteel, solid: false },
    ),
  ),
  ...[-9.2, -7.3, -5.4].map((x): Block => ({
    at: [x, FLOOR, BELT_Z], size: [0.18, BELT_HEIGHT - 0.26, 0.9], color: PALETTE.steelDark,
  })),
];

const upright = (geometry: CylinderGeometry) => geometry.rotateX(Math.PI / 2);

function flywheel() {
  const { radius } = WHEEL;
  return merge([
    paint(new TorusGeometry(radius - 0.14, 0.17, 4, 18), PALETTE.canvasShade),
    ...[0, 1, 2].map((index) =>
      place(paint(new BoxGeometry(radius * 2 - 0.3, 0.16, 0.1), PALETTE.steelDark), {
        rotate: [0, 0, (index / 3) * Math.PI],
      }),
    ),
    paint(upright(new CylinderGeometry(0.28, 0.28, 0.34, 8)), PALETTE.brass),
    place(paint(upright(new CylinderGeometry(0.1, 0.1, 1.7, 7)), PALETTE.steel), { at: [0, 0, 0.2] }),
    // Crank, carrying the end of the rod
    place(paint(new BoxGeometry(CRANK + 0.3, 0.26, 0.12), PALETTE.steel), { at: [CRANK / 2, 0, ROD_Z - WHEEL.z - 0.14] }),
    place(paint(upright(new CylinderGeometry(0.09, 0.09, 0.3, 6)), PALETTE.brass), { at: [CRANK, 0, ROD_Z - WHEEL.z] }),
  ]);
}

function gear(radius: number, teeth: number, color: string) {
  return merge([
    paint(upright(new CylinderGeometry(radius - 0.07, radius - 0.07, 0.14, teeth)), color),
    paint(upright(new CylinderGeometry(0.16, 0.16, 0.26, 7)), PALETTE.steelDark),
    ...Array.from({ length: teeth }, (_, index) => {
      const angle = (index / teeth) * Math.PI * 2;
      return place(paint(new BoxGeometry(0.2, 0.16, 0.14), color), {
        at: [Math.cos(angle) * radius, Math.sin(angle) * radius, 0],
        rotate: [0, 0, angle],
      });
    }),
  ]);
}

/** Pieces of a portal ring, one after another along the belt. */
function castings() {
  const radius = 0.75;
  const arc = Math.asin(CONVEYOR.castingLength / 2 / radius) * 2;
  return merge(
    Array.from({ length: CONVEYOR.castings }, (_, index) =>
      place(paint(new TorusGeometry(radius, 0.13, 4, 4, arc), PALETTE.gateEdge), {
        at: [FIRST_CASTING + index * CONVEYOR.spacing, BELT_HEIGHT - radius * Math.cos(arc / 2) + 0.12, BELT_Z],
        rotate: [0, 0, Math.PI / 2 - arc / 2],
      }),
    ),
  );
}

/** The engine, its gears and the casting line. All of it eases in and out. */
export function Machinery({ running }: { running: boolean }) {
  const wheel = useRef<Group>(null);
  const rod = useRef<Mesh>(null);
  const piston = useRef<Mesh>(null);
  const gears = useRef<(Mesh | null)[]>([]);
  const line = useRef<Mesh>(null);
  const motion = useRef({ power: 0, angle: 0.7, travel: 0 });

  const wheelShape = useDisposable(flywheel);
  const rodShape = useDisposable(() => paint(taperedBox([0.2, 0.1], [0.14, 0.1], ROD).rotateZ(Math.PI / 2), PALETTE.steel));
  const pistonShape = useDisposable(() =>
    merge([
      place(paint(new BoxGeometry(0.4, 0.4, 0.3), PALETTE.brass), {}),
      place(paint(new BoxGeometry(1.5, 0.12, 0.12), PALETTE.steel), { at: [-0.75, 0, 0] }),
    ]),
  );
  const bigGear = useDisposable(() => gear(GEARS[0].radius, GEARS[0].teeth, PALETTE.brass));
  const smallGear = useDisposable(() => gear(GEARS[1].radius, GEARS[1].teeth, PALETTE.rustedSteel));
  const pieces = useDisposable(castings);
  const fire = useDisposable(() =>
    place(paint(new BoxGeometry(0.5, 0.32, 0.04), PALETTE.ember), { at: [-10.2, 0.78, -3.59] }),
  );

  useFrame((_, delta) => {
    const state = motion.current;
    state.power = damp(state.power, running ? 1 : 0, 0.7, delta);
    state.angle = (state.angle + WHEEL_SPEED * state.power * delta) % (Math.PI * 2 * 5);
    state.travel = (state.travel + BELT_SPEED * state.power * delta) % CONVEYOR.spacing;

    const { angle } = state;
    if (wheel.current) wheel.current.rotation.z = angle;
    // The rod joins the turning crank to a piston that only slides.
    const [crankX, crankY] = [Math.cos(angle) * CRANK, Math.sin(angle) * CRANK];
    const pistonX = crankX - Math.sqrt(ROD ** 2 - crankY ** 2);
    if (piston.current) piston.current.position.x = WHEEL.x + pistonX;
    if (rod.current) {
      rod.current.position.set(WHEEL.x + crankX, WHEEL.y + crankY, ROD_Z);
      rod.current.rotation.z = Math.asin(crankY / ROD);
    }
    const [big, small] = gears.current;
    const turn = angle * 0.4;
    if (big) big.rotation.z = turn;
    if (small) small.rotation.z = -turn * (GEARS[0].teeth / GEARS[1].teeth) + GEAR_PHASE;
    if (line.current) line.current.position.x = state.travel;
  });

  return (
    <>
      <Blocks blocks={ENGINE} />
      <Blocks blocks={LINE} />
      <group ref={wheel} position={[WHEEL.x, WHEEL.y, WHEEL.z]}>
        <mesh geometry={wheelShape} material={facetMaterial} castShadow receiveShadow />
      </group>
      <SoundSource
        loop="engine" active={running} position={[WHEEL.x, WHEEL.y, WHEEL.z]}
        level={0.3} reach={30} ease={4} windsUp
      />
      <mesh ref={rod} geometry={rodShape} material={facetMaterial} castShadow />
      <mesh ref={piston} geometry={pistonShape} material={facetMaterial} position={[0, WHEEL.y, ROD_Z]} castShadow />
      {[bigGear, smallGear].map((geometry, index) => (
        <mesh
          key={index}
          ref={(mesh) => void (gears.current[index] = mesh)}
          geometry={geometry}
          material={facetMaterial}
          position={[GEARS[index].x, GEARS[index].y, GEAR_Z]}
          castShadow
        />
      ))}
      <mesh ref={line} geometry={pieces} material={facetMaterial} castShadow receiveShadow />
      <mesh geometry={fire} material={radiantMaterial} visible={running} />
      {/* The railing keeps everybody clear of the moving parts. */}
      <CuboidCollider
        args={[(RAILING.east - RAILING.west) / 2, 1.1, (RAILING.front - RAILING.back) / 2]}
        position={[(RAILING.east + RAILING.west) / 2, 1.1, (RAILING.front + RAILING.back) / 2]}
        collisionGroups={ColliderGroup.playerOnly}
      />
    </>
  );
}
