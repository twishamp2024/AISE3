import { useFrame } from '@react-three/fiber';
import { CylinderCollider } from '@react-three/rapier';
import { useRef } from 'react';
import { BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, MeshBasicMaterial, OctahedronGeometry, type Group } from 'three';
import { merge, paint, place, roughen, taperedBox } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { CATALOGUE, DIMENSION_IDS } from '@/systems/dimensions/catalogue';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Find } from '@/systems/inventory/Find';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Brazier } from '@/world/shared/Brazier';
import { Grove } from '@/world/shared/Grove';
import { bushGeometry } from '@/world/shared/plantGeometry';
import { SUN_DIRECTION } from '@/world/shared/SunLight';
import { CHAMBER, CHAMBER_DEPTH, PAVING_THICKNESS, SKYLIGHT, STAIRS } from './courtyardLayout';
import { deepStone, stone } from './stone';

const FLOOR = -CHAMBER_DEPTH;
const CEILING = -PAVING_THICKNESS;
const THICK = 0.5;
const { minX, maxX, minZ, maxZ } = CHAMBER;

const wall = (x: readonly [number, number], z: readonly [number, number]) =>
  blockSpanning(x, [FLOOR - 0.2, CEILING], z, { color: deepStone });

const pillar = (x: number, z: number, height = CEILING - FLOOR): Block => ({
  at: [x, FLOOR, z],
  size: [0.8, height, 0.8],
  sides: 6,
  taper: 0.85,
  color: deepStone,
  wear: 0.02,
});

const steps = Array.from({ length: STAIRS.steps - 1 }, (_, index): Block => {
  const near = STAIRS.top + index * STAIRS.tread;
  return blockSpanning(
    [STAIRS.minX, STAIRS.maxX],
    [FLOOR - 0.2, -(index + 1) * STAIRS.rise],
    [near, near + STAIRS.tread],
    { color: stone, wear: 0.012 },
  );
});

const BLOCKS: Block[] = [
  blockSpanning([minX - THICK, maxX + THICK], [FLOOR - 0.3, FLOOR], [minZ - THICK, maxZ + THICK], {
    color: PALETTE.templeShade,
  }),
  wall([minX - THICK, minX], [minZ - THICK, maxZ + THICK]),
  wall([minX, maxX], [maxZ, maxZ + THICK]),
  wall([maxX, maxX + THICK], [STAIRS.top, maxZ + THICK]),
  wall([minX, STAIRS.minX], [minZ - THICK, minZ]),
  wall([STAIRS.minX - THICK, STAIRS.minX], [STAIRS.top, minZ - THICK]),
  ...steps,
  pillar(-3, -1.5),
  pillar(-3, 4.5),
  pillar(0.9, -1.5),
  pillar(0.2, 4.7, 1.3),
  // Ceiling beams, clear of the skylight
  ...[-1.5, 1.5, 5].map((z) =>
    blockSpanning([minX, maxX], [CEILING - 0.3, CEILING], [z - 0.22, z + 0.22], { color: deepStone, wear: 0.02 }),
  ),
  // The fallen ceiling, with plants that followed the light
  { at: [2.5, FLOOR, 3.6], size: [1.5, 0.55, 1.2], yaw: 0.4, color: stone, wear: 0.08 },
  { at: [3.3, FLOOR, 2.6], size: [0.8, 0.4, 0.7], yaw: -0.5, color: stone, wear: 0.06 },
  { at: [2.2, FLOOR + 0.5, 3.8], size: [0.8, 0.38, 0.7], yaw: -0.3, color: stone, wear: 0.06 },
  { at: [1.6, FLOOR, 2.9], size: [0.5, 0.3, 0.45], yaw: 0.9, color: stone, wear: 0.05 },
];

/** Where sunlight lands after falling through the skylight. */
const PLINTH = { x: -0.5, z: 1.6 };

/** Roots of the tree above, and creepers around the edge of the skylight. */
function rootsAndCreepers() {
  const roots = [
    [-2.2, -0.6, 1.5, 0.12], [-1.5, -0.3, 2, 0.16], [-1.9, 0.3, 1.1, -0.2], [-2.8, 0.2, 1.4, -0.1],
    [-1, -0.9, 0.9, 0.25], [-2.4, 0.8, 0.8, 0.3],
  ].map(([x, z, length, lean], index) =>
    place(paint(roughen(new CylinderGeometry(0.1, 0.02, length, 5, 2), 0.05, index), PALETTE.trunk), {
      at: [x, CEILING - length / 2 + 0.05, z],
      rotate: [lean, index, lean * 0.6],
    }),
  );
  const creepers = [
    [3.35, 2.7, 1.6], [3.35, 3.3, 1], [3.35, 4, 1.9], [3, 4.55, 1.4], [2.3, 4.55, 1.1], [1.6, 4.55, 1.7],
  ].flatMap(([x, z, length], index) => [
    place(paint(taperedBox([0.03, 0.03], [0.05, 0.05], length), PALETTE.jungleDeep), { at: [x, 0.1 - length, z] }),
    ...Array.from({ length: Math.round(length / 0.28) }, (_, leaf) =>
      place(paint(new OctahedronGeometry(0.09).scale(1, 0.5, 0.7), PALETTE.jungleLeafLight), {
        at: [x + (leaf % 2 ? 0.06 : -0.06), -leaf * 0.28, z],
        rotate: [0.4, leaf * 2 + index, 0.5],
      }),
    ),
  ]);
  return merge([...roots, ...creepers]);
}

/** Five stone gates in a ring: a model of somewhere the explorer knows. */
function StoneRing() {
  const gems = useRef<Group>(null);
  const model = useDisposable(() =>
    merge([
      place(paint(roughen(new CylinderGeometry(1.15, 1.25, 0.24, 5), 0.02, 2), stone), { at: [0, 0.12, 0] }),
      place(paint(roughen(new CylinderGeometry(0.7, 0.85, 0.62, 5), 0.02, 3), stone), { at: [0, 0.55, 0] }),
      place(paint(new CylinderGeometry(0.82, 0.76, 0.1, 5), PALETTE.templeStone), { at: [0, 0.91, 0] }),
      ...DIMENSION_IDS.flatMap((_, index) => {
        const yaw = (index / DIMENSION_IDS.length) * Math.PI * 2;
        const part = (across: number, y: number, size: readonly [number, number, number]) =>
          place(
            place(paint(taperedBox([size[0], size[2]], [size[0], size[2]], size[1]), PALETTE.templeShade), {
              at: [across, y, 0.52],
            }),
            { at: [0, 0.96, 0], rotate: [0, yaw, 0] },
          );
        return [
          part(-0.11, 0, [0.06, 0.28, 0.07]),
          part(0.11, 0, [0.06, 0.28, 0.07]),
          part(0, 0.28, [0.32, 0.06, 0.09]),
        ];
      }),
    ]),
  );
  const glow = useDisposable(() =>
    merge(
      DIMENSION_IDS.map((id, index) => {
        const yaw = (index / DIMENSION_IDS.length) * Math.PI * 2;
        return place(paint(new OctahedronGeometry(0.055).scale(1, 1.5, 1), CATALOGUE[id].accent, 0.02), {
          at: [Math.sin(yaw) * 0.52, 0, Math.cos(yaw) * 0.52],
        });
      }),
    ),
  );

  useFrame(({ clock }) => {
    if (gems.current) gems.current.position.y = 1.1 + Math.sin(clock.elapsedTime * 1.3) * 0.012;
  });

  return (
    <Inspectable
      id="forgotten-ruins.stone-ring"
      prompt="Examine the ring of gates"
      position={[PLINTH.x, FLOOR, PLINTH.z]}
      focusOffset={[0, 1.1, 0]}
      bodyRadius={0.95}
      reach={2.8}
      inspection={{
        title: 'The ring of gates',
        text: [
          'Five little stone gates face each other around a circle. In each hangs a bead of light, and you know all five colours.',
          'Whoever lived here had seen the Nexus, or imagined it well. The plinth stands exactly where the sun comes through the roof.',
        ],
      }}
    >
      <mesh geometry={model} material={facetMaterial} castShadow receiveShadow />
      <group ref={gems}>
        <mesh geometry={glow} material={radiantMaterial} />
      </group>
      <CylinderCollider args={[0.12, 1.15]} position={[0, 0.12, 0]} collisionGroups={ColliderGroup.solid} />
      <CylinderCollider args={[0.48, 0.78]} position={[0, 0.48, 0]} collisionGroups={ColliderGroup.solid} />
    </Inspectable>
  );
}

/** Sunlight falls this far west and north for every metre down. */
const SLANT = {
  x: SUN_DIRECTION.x / SUN_DIRECTION.y,
  z: SUN_DIRECTION.z / SUN_DIRECTION.y,
};

/** A faint four-sided shaft of light, from the skylight to the floor. */
function LightShaft() {
  const geometry = useDisposable(() => {
    const depth = FLOOR - CEILING;
    // The edges of the paving trim the beam as it passes through.
    const west = SKYLIGHT.minX;
    const north = SKYLIGHT.minZ;
    const east = SKYLIGHT.maxX - SLANT.x * PAVING_THICKNESS;
    const south = SKYLIGHT.maxZ - SLANT.z * PAVING_THICKNESS;
    const rim = [[west, north], [west, south], [east, south], [east, north]];
    const points = rim.flatMap(([x, z], index) => {
      const [nextX, nextZ] = rim[(index + 1) % rim.length];
      const top = [x, CEILING, z];
      const nextTop = [nextX, CEILING, nextZ];
      const bottom = [x + SLANT.x * depth, FLOOR, z + SLANT.z * depth];
      const nextBottom = [nextX + SLANT.x * depth, FLOOR, nextZ + SLANT.z * depth];
      return [...top, ...bottom, ...nextBottom, ...top, ...nextBottom, ...nextTop];
    });
    const shaft = new BufferGeometry();
    shaft.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    return shaft;
  });
  const material = useDisposable(
    () =>
      new MeshBasicMaterial({
        color: PALETTE.sunlight, transparent: true, opacity: 0.11, depthWrite: false, side: DoubleSide,
      }),
  );
  return <mesh geometry={geometry} material={material} />;
}

const skylightX = (SKYLIGHT.minX + SKYLIGHT.maxX) / 2;

export function Chamber() {
  const hanging = useDisposable(rootsAndCreepers);
  return (
    <>
      <Blocks blocks={BLOCKS} />
      <mesh geometry={hanging} material={facetMaterial} castShadow receiveShadow />
      <Grove
        geometry={() => bushGeometry(PALETTE.jungleLeafLight, PALETTE.jungleDeep)}
        items={[
          { position: [skylightX + 0.9, FLOOR, 4.5], yaw: 1, scale: 0.9, tint: 1 },
          { position: [skylightX - 0.9, FLOOR, 3.8], yaw: 2.4, scale: 0.6, tint: 0.96 },
          { position: [skylightX + 0.5, FLOOR + 0.4, 3.2], yaw: 4, scale: 0.5, tint: 1.04 },
        ]}
      />
      <LightShaft />
      <StoneRing />
      {/* On the fallen ceiling, where daylight lands */}
      <Find item="lamp" id="forgotten-ruins.lamp" position={[2.2, FLOOR + 1.21, 3.8]} rotation={0.4} middle={-0.18} />
      <Brazier id="forgotten-ruins.chamber-brazier-west" position={[-3.4, FLOOR, 1.6]} color={deepStone} />
      <Brazier id="forgotten-ruins.chamber-brazier-north" position={[-1, FLOOR, -2]} color={deepStone} />
    </>
  );
}
