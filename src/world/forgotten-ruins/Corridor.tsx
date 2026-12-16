import { merge, paint, place, taperedBox } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Brazier } from '@/world/shared/Brazier';
import { CORRIDOR, CORRIDOR_FLOOR, PAVING_THICKNESS } from './courtyardLayout';
import { stone } from './stone';

const { x, z, innerWidth, wall, east } = CORRIDOR;
const HEIGHT = 2.9;
const HALF = innerWidth / 2;
const [WEST, EAST] = [x - HALF, x + HALF];
const [NORTH, SOUTH] = [z - HALF, z + HALF];
const END = CORRIDOR_FLOOR.maxZ;

const wallBlock = (across: readonly [number, number], along: readonly [number, number], height = HEIGHT) =>
  blockSpanning(across, [-0.6, height], along, { color: stone, wear: 0.05 });

const roof = (across: readonly [number, number], along: readonly [number, number]) =>
  blockSpanning(across, [HEIGHT, HEIGHT + 0.4], along, { color: stone, wear: 0.035 });

/** Seven slabs along the straight part. The missing one lets daylight in. */
const SLAB = (east - WEST + wall) / 7;
const slabs = [0, 1, 2, 3, 5, 6].map((index) => {
  const start = WEST - wall + index * SLAB;
  return roof([start, start + SLAB], [NORTH - wall - 0.1, SOUTH + wall + 0.1]);
});

const BLOCKS: Block[] = [
  blockSpanning(
    [CORRIDOR_FLOOR.minX, CORRIDOR_FLOOR.maxX], [-PAVING_THICKNESS, 0], [CORRIDOR_FLOOR.minZ, END],
    { color: PALETTE.templeShade },
  ),
  wallBlock([WEST - wall, east], [NORTH - wall, NORTH]),
  wallBlock([EAST, east], [SOUTH, SOUTH + wall]),
  wallBlock([WEST - wall, WEST], [NORTH, END]),
  wallBlock([EAST, EAST + wall], [SOUTH + wall, END]),
  ...slabs,
  roof([WEST - wall - 0.1, EAST + wall + 0.1], [SOUTH + wall + 0.1, END]),
  // What came down with the missing slab
  { at: [4.4, 0, NORTH + 0.5], size: [1.2, 0.5, 0.8], yaw: 0.4, color: stone, wear: 0.06 },
  { at: [5.5, 0, NORTH + 0.35], size: [0.6, 0.35, 0.5], yaw: -0.3, color: stone, wear: 0.05 },
];

/** Five arches in shallow relief, with a traveller walking towards each. */
function carving() {
  const slab = place(paint(taperedBox([3, 0.1], [3, 0.1], 1.5), PALETTE.templeDeep), {});
  const arches = [-1.16, -0.58, 0, 0.58, 1.16].flatMap((across, index) => {
    const piece = (
      size: readonly [number, number, number], at: readonly [number, number], color: string, out = 0.06,
    ) =>
      place(paint(taperedBox([size[0], size[2]], [size[0], size[2]], size[1]), color, 0.01), {
        at: [across + at[0], at[1], out],
      });
    const lean = index % 2 ? 0.02 : -0.02;
    return [
      piece([0.07, 0.72, 0.06], [-0.2, 0.45], PALETTE.templeStone),
      piece([0.07, 0.72, 0.06], [0.2, 0.45], PALETTE.templeStone),
      piece([0.47, 0.09, 0.07], [0, 1.17], PALETTE.templeStone),
      piece([0.1, 0.26, 0.05], [lean, 0.52], PALETTE.path),
      piece([0.08, 0.08, 0.05], [lean, 0.8], PALETTE.path),
      piece([0.06, 0.06, 0.04], [0, 1.31], PALETTE.moss),
    ];
  });
  // Sized to fit between the corridor walls.
  return place(merge([slab, ...arches]), { scale: [0.77, 0.9, 1] });
}

function WallCarving() {
  const geometry = useDisposable(carving);
  return (
    <Inspectable
      id="forgotten-ruins.wall-carving"
      prompt="Study the carving"
      position={[WEST + 0.06, 0.7, z]}
      rotation={Math.PI / 2}
      focusOffset={[0, 0.8, 0.1]}
      bodyRadius={0.3}
      reach={2.8}
      inspection={{
        title: 'The wall carving',
        text: [
          'Five arches stand in a row, and a small figure walks towards each one. Nobody in the picture looks back, and nobody is in a hurry.',
          'The moss above each arch has been brushed away more than once. Someone used to look after this.',
        ],
      }}
    >
      <mesh geometry={geometry} material={facetMaterial} receiveShadow />
    </Inspectable>
  );
}

export function Corridor() {
  return (
    <>
      <Blocks blocks={BLOCKS} />
      <WallCarving />
      <Brazier id="forgotten-ruins.corridor-brazier" position={[WEST + 0.5, 0, -11.6]} color={stone} />
    </>
  );
}
