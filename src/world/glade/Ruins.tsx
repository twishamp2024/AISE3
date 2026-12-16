import { CylinderCollider } from '@react-three/rapier';
import { useMemo, useState } from 'react';
import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { merge, paint, place, roughen } from '@/art/geometry';
import { facetMaterial, flameMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { Interactable } from '@/systems/interaction/Interactable';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { weatheredStone } from '@/world/shared/weatheredStone';
import { RUINS } from './layout';

const stone = weatheredStone(PALETTE.stone, PALETTE.stoneDark, PALETTE.moss);

/** The roofed corridor along the back of the courtyard. */
const CORRIDOR = { z: -6.6, halfLength: 5.6, innerWidth: 2.5, wall: 0.6, height: 2.7, roof: 0.4 };

function corridorBlocks(): Block[] {
  const { z, halfLength, innerWidth, wall, height, roof } = CORRIDOR;
  const offset = innerWidth / 2 + wall / 2;
  const doorway = 1.1;
  const sideLength = halfLength - doorway;
  const wallBlock = (x: number, zAt: number, width: number): Block => ({
    at: [x, -0.5, zAt], size: [width, height + 0.5, wall], color: stone, wear: 0.05,
  });

  const slabWidth = (halfLength * 2) / 6;
  const slabs = Array.from({ length: 6 }, (_, index) => index)
    // One slab has fallen in and lets daylight through.
    .filter((index) => index !== 4)
    .map((index): Block => ({
      at: [-halfLength + slabWidth * (index + 0.5), height, z],
      size: [slabWidth - 0.03, roof, innerWidth + wall * 2 + 0.3],
      color: stone,
      wear: 0.04,
    }));

  return [
    wallBlock(0, z - offset, halfLength * 2),
    wallBlock(-(doorway + sideLength / 2), z + offset, sideLength),
    wallBlock(doorway + sideLength / 2, z + offset, sideLength),
    ...slabs,
  ];
}

const RUIN_BLOCKS: Block[] = [
  ...corridorBlocks(),
  // Entrance arch
  { at: [-2.1, -0.5, 7.4], size: [1, 4, 1], color: stone, wear: 0.07, taper: 0.9 },
  { at: [2.1, -0.5, 7.4], size: [1, 4, 1], color: stone, wear: 0.07, taper: 0.9 },
  { at: [0, 3.5, 7.4], size: [5.8, 0.7, 1.15], color: stone, wear: 0.08 },
  // Broken courtyard walls
  { at: [-5.6, -0.5, 7.4], size: [4.4, 1.9, 0.7], color: stone, wear: 0.12 },
  { at: [5.3, -0.5, 7.4], size: [3.6, 1.4, 0.7], color: stone, wear: 0.12 },
  { at: [-8, -0.5, 3.6], size: [0.7, 2.6, 5.6], color: stone, wear: 0.12 },
  { at: [8, -0.5, 1.2], size: [0.7, 3.1, 7], color: stone, wear: 0.12 },
  // Dais with two steps
  { at: [0, -0.2, 0.4], size: [4.6, 0.5, 4], color: stone, wear: 0.03 },
  { at: [0, 0.3, 0.1], size: [3.2, 0.3, 2.6], color: stone, wear: 0.03 },
  // Fallen blocks that climb to the corridor roof
  { at: [-9.7, -0.6, -5], size: [1.7, 1.4, 1.7], yaw: 0.2, color: stone, wear: 0.06 },
  { at: [-9.1, -0.6, -7.4], size: [1.7, 2.3, 1.7], yaw: -0.15, color: stone, wear: 0.06 },
  { at: [-7, -0.6, -9.1], size: [1.7, 3.1, 1.7], yaw: 0.1, color: stone, wear: 0.06 },
  // Rubble
  { at: [3.3, -0.1, -2.9], size: [1.5, 0.45, 1.1], yaw: 0.5, color: stone, wear: 0.06 },
  { at: [5.6, -0.1, 4.6], size: [0.8, 0.7, 0.8], yaw: 0.9, color: stone, wear: 0.06 },
];

const COLUMNS: readonly [x: number, z: number, height: number][] = [
  [-5, 4.2, 3.4],
  [-5, 0.4, 1.5],
  [-5, -3.2, 3.4],
  [5, 4.2, 0.9],
  [5, 0.4, 3.4],
  [5, -3.2, 2.3],
];
const COLUMN_RADIUS = 0.42;
const FULL_COLUMN = 3.4;

function buildColumnsAndFloor() {
  const random = createRandom(31);
  const parts = COLUMNS.flatMap(([x, z, height], index) => {
    const shaft = new CylinderGeometry(COLUMN_RADIUS * 0.88, COLUMN_RADIUS, height, 8);
    const base = new CylinderGeometry(0.56, 0.62, 0.24, 8);
    const cap = new CylinderGeometry(0.64, 0.46, 0.3, 8);
    return [
      place(paint(roughen(shaft, 0.035, index), stone), { at: [x, height / 2, z] }),
      place(paint(base, stone), { at: [x, 0.12, z] }),
      ...(height === FULL_COLUMN ? [place(paint(cap, stone), { at: [x, height + 0.15, z] })] : []),
    ];
  });

  const tile = 1.7;
  for (let x = -4; x <= 4; x++) {
    for (let z = -2; z <= 3; z++) {
      if (random() < 0.2) continue;
      const slab = roughen(new CylinderGeometry(1.1, 1.14, 0.14, 4).rotateY(Math.PI / 4), 0.04, x * 9 + z);
      parts.push(
        place(paint(slab, random() < 0.25 ? PALETTE.stoneDark : PALETTE.stone), {
          at: [x * tile, 0.0 + random() * 0.03, z * tile + 1.3],
        }),
      );
    }
  }
  return merge(parts);
}

function StandingStone() {
  const openInspection = useInteractionStore((state) => state.openInspection);
  const geometry = useDisposable(() =>
    merge([
      paint(roughen(place(new CylinderGeometry(0.42, 0.56, 1.7, 5), { scale: [1, 1, 0.5] }), 0.04), stone),
      ...[0.5, 0.2, -0.1].map((y, index) =>
        place(paint(new CylinderGeometry(0.07, 0.07, 0.03, index + 3), PALETTE.rune, 0), {
          at: [index % 2 ? 0.07 : -0.06, y, 0.252 - y * 0.022],
          rotate: [Math.PI / 2 - 0.04, 0, 0],
        }),
      ),
    ]),
  );
  return (
    <Interactable
      id="glade.standing-stone"
      prompt="Read the standing stone"
      position={[0, 0.6, -0.1]}
      focusOffset={[0, 1, 0]}
      reach={2.8}
      onInteract={() =>
        openInspection({
          title: 'The standing stone',
          text: [
            'Three shapes are cut into the face: a triangle, a square and a pentagon. Each has one more side than the last, as if someone was counting.',
            'The edges are still sharp. Moss covers everything else here, but nothing has ever grown on the carvings.',
          ],
        })
      }
    >
      <mesh geometry={geometry} material={facetMaterial} position-y={0.85} castShadow receiveShadow />
      <CylinderCollider
        args={[0.85, 0.4]}
        position={[0, 0.85, 0]}
        collisionGroups={ColliderGroup.solid}
      />
    </Interactable>
  );
}

/** Hangs in the corridor, which is dim enough for the light to matter. */
function CorridorLantern() {
  const [lit, setLit] = useState(false);
  const { z, innerWidth } = CORRIDOR;
  const geometry = useDisposable(() =>
    merge([
      place(paint(new CylinderGeometry(0.015, 0.015, 0.5, 4), PALETTE.iron), { at: [0, 0.45, 0] }),
      place(paint(new CylinderGeometry(0.05, 0.17, 0.12, 6), PALETTE.brass), { at: [0, 0.2, 0] }),
      place(paint(new CylinderGeometry(0.15, 0.12, 0.06, 6), PALETTE.brass), { at: [0, -0.17, 0] }),
      ...[0, 1, 2].map((index) => {
        const angle = (index / 3) * Math.PI * 2;
        return place(paint(new CylinderGeometry(0.012, 0.012, 0.32, 3), PALETTE.brass), {
          at: [Math.cos(angle) * 0.12, 0, Math.sin(angle) * 0.12],
        });
      }),
    ]),
  );
  const core = useDisposable(() => new IcosahedronGeometry(0.085, 0));

  return (
    <Interactable
      id="glade.corridor-lantern"
      prompt={lit ? 'Put out the lantern' : 'Light the lantern'}
      position={[-3, 2, z - innerWidth / 2 + 0.45]}
      focusOffset={[0, 0, 0]}
      bodyRadius={0.3}
      onInteract={() => setLit(!lit)}
    >
      <mesh geometry={geometry} material={facetMaterial} castShadow />
      <mesh geometry={core} material={flameMaterial} visible={lit} />
      {/* Always present: adding or removing lights would recompile shaders. */}
      <pointLight color={PALETTE.ember} intensity={lit ? 14 : 0} distance={11} position-z={0.2} />
    </Interactable>
  );
}

export function Ruins() {
  const columns = useDisposable(buildColumnsAndFloor);
  const position = useMemo(() => [RUINS.x, RUINS.height, RUINS.z] as const, []);

  return (
    <group position={position}>
      <Blocks blocks={RUIN_BLOCKS} />
      <mesh geometry={columns} material={facetMaterial} castShadow receiveShadow />
      {COLUMNS.map(([x, z, height]) => (
        <CylinderCollider
          key={`${x},${z}`}
          args={[height / 2, COLUMN_RADIUS + 0.04]}
          position={[x, height / 2, z]}
          collisionGroups={ColliderGroup.solid}
        />
      ))}
      <StandingStone />
      <CorridorLantern />
    </group>
  );
}
