import { CylinderGeometry } from 'three';
import { merge, paint, place, roughen } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import type { Instance } from '@/world/shared/Instances';
import { broadleafGeometry, bushGeometry } from '@/world/shared/plantGeometry';
import { COURT_FLOOR, inside, PAVING_THICKNESS, SKYLIGHT, STAIR_OPENING } from './courtyardLayout';
import { stone } from './stone';

const { minX, maxX, minZ, maxZ } = COURT_FLOOR;
const THICK = 0.6;
const ROOF = 3;

/** The paving, in bands that leave the two openings free. */
function pavingBlocks(): Block[] {
  const look = { color: PALETTE.templeShade };
  const slab = (x: readonly [number, number], z: readonly [number, number]) => [
    blockSpanning(x, [-PAVING_THICKNESS, 0], z, look),
    // Shadows are cast by undersides. This hidden one is higher than the real
    // ceiling, which stops sunlight leaking in along the tops of the walls.
    blockSpanning(x, [-0.25, -0.1], z, { ...look, solid: false }),
  ];
  const [stairs, sky] = [STAIR_OPENING, SKYLIGHT];
  return [
    ...slab([minX, maxX], [minZ, stairs.minZ]),
    ...slab([minX, stairs.minX], [stairs.minZ, stairs.maxZ]),
    ...slab([stairs.maxX, maxX], [stairs.minZ, stairs.maxZ]),
    ...slab([minX, maxX], [stairs.maxZ, sky.minZ]),
    ...slab([minX, sky.minX], [sky.minZ, sky.maxZ]),
    ...slab([sky.maxX, maxX], [sky.minZ, sky.maxZ]),
    ...slab([minX, maxX], [sky.maxZ, maxZ]),
  ];
}

const wall = (x: readonly [number, number], z: readonly [number, number], height: number) =>
  blockSpanning(x, [-0.6, height], z, { color: stone, wear: 0.07 });

const column = (x: number, z: number, height: number): Block => ({
  at: [x, 0, z],
  size: [0.72, height, 0.72],
  sides: 8,
  taper: 0.86,
  color: stone,
  wear: 0.035,
});

const roof = (x: readonly [number, number], z: readonly [number, number]) =>
  blockSpanning(x, [ROOF, ROOF + 0.38], z, { color: stone, wear: 0.045 });

const WALLS: Block[] = [
  // North, with a doorway from the corridor
  wall([minX, -4.2], [minZ, minZ + THICK], 3.3),
  wall([-1.8, 3.6], [minZ, minZ + THICK], 3.3),
  wall([3.6, maxX], [minZ, minZ + THICK], 1.7),
  blockSpanning([-4.5, -1.5], [2.5, 3.3], [minZ, minZ + THICK], { color: stone, wear: 0.05 }),
  // West and south, behind the covered walks
  wall([minX, minX + THICK], [minZ + THICK, maxZ], ROOF),
  wall([minX + THICK, 1.5], [maxZ - THICK, maxZ], ROOF),
  wall([1.5, 5], [maxZ - THICK, maxZ], 1.9),
  wall([5, maxX], [maxZ - THICK, maxZ], 1),
  // East, either side of the arch
  wall([maxX - THICK, maxX], [minZ + THICK, -5], 1.2),
  wall([maxX - THICK, maxX], [-5, 1.1], 2.3),
  wall([maxX - THICK, maxX], [4.9, maxZ - THICK], 1.5),
  { at: [7.6, -0.6, 1.5], size: [1, 4, 1], color: stone, wear: 0.06, taper: 0.9 },
  { at: [7.6, -0.6, 4.5], size: [1, 4, 1], color: stone, wear: 0.06, taper: 0.9 },
  { at: [7.6, 3.4, 3], size: [1.15, 0.65, 4.6], color: stone, wear: 0.07 },
];

const WALKS: Block[] = [
  // West walk. One slab has come down, and lies where it fell.
  ...[-7.2, -4.4, -1.6, 1.2, 4, 6.4].map((z, index) => column(-5, z, index === 2 ? 1.5 : ROOF)),
  ...[-8.4, -5.5, 2.4, 5.3].map((z) => roof([-7.95, -4.6], [z - 1.44, z + 1.44])),
  { at: [-6.1, 0.05, -1.5], size: [2.1, 0.34, 2.5], yaw: 0.3, tilt: [0.07, 0.05], color: stone, wear: 0.05 },
  // South walk
  column(-1.8, 6.4, ROOF),
  column(1.4, 6.4, 2.1),
  column(4.6, 6.4, 0.8),
  roof([-7.95, -4.5], [6.75, 9.45]),
  roof([-4.5, -1.4], [6.05, 9.45]),
  { at: [3.1, 0.34, 7.9], size: [0.68, 2.4, 0.68], sides: 8, tilt: [0, Math.PI / 2], yaw: 0, color: stone, wear: 0.04 },
];

const KERB = { color: stone, wear: 0.05 };
const PLANTER = { x: -1.9, z: -1.3 };

const FURNITURE: Block[] = [
  // Low walls around the stairs
  blockSpanning([1.45, 1.9], [0, 0.62], [STAIR_OPENING.minZ + 0.5, STAIR_OPENING.maxZ + 0.4], KERB),
  blockSpanning([4.1, 4.55], [0, 0.62], [STAIR_OPENING.minZ + 0.5, STAIR_OPENING.maxZ + 0.4], KERB),
  blockSpanning([1.9, 4.1], [0, 0.62], [STAIR_OPENING.maxZ, STAIR_OPENING.maxZ + 0.4], KERB),
  // A broken kerb around the skylight, low enough to look over
  blockSpanning([0.75, 1.2], [0, 0.55], [2, 5], KERB),
  blockSpanning([3.4, 3.85], [0, 0.3], [2, 3.7], KERB),
  blockSpanning([1.2, 3.4], [0, 0.5], [1.95, 2.4], KERB),
  blockSpanning([1.2, 2.5], [0, 0.32], [4.6, 5.05], KERB),
  { at: [3.3, 0, 5.3], size: [0.8, 0.5, 0.6], yaw: 0.5, color: stone, wear: 0.06 },
  // Planter
  { at: [PLANTER.x, 0, PLANTER.z], size: [2.9, 0.5, 2.9], color: stone, wear: 0.05 },
  { at: [PLANTER.x, 0.5, PLANTER.z], size: [2.3, 0.08, 2.3], color: PALETTE.jungleDeep, wear: 0.04 },
];

const BLOCKS = [...WALLS, ...WALKS, ...FURNITURE];

/** Uneven flagstones. Purely for show: the slabs underneath are what you stand on. */
function flagstones() {
  const random = createRandom(61);
  const size = 1.32;
  const parts = [];
  for (let x = minX + THICK + size / 2; x < maxX - THICK; x += size) {
    for (let z = minZ + THICK + size / 2; z < maxZ - THICK; z += size) {
      const reach = size / 2;
      const overGap = [STAIR_OPENING, SKYLIGHT].some((gap) =>
        inside(x, z, {
          minX: gap.minX - reach, maxX: gap.maxX + reach, minZ: gap.minZ - reach, maxZ: gap.maxZ + reach,
        }),
      );
      const tone = random();
      const lift = random() * 0.02;
      if (overGap || tone < 0.12) continue;
      const flag = new CylinderGeometry(0.88, 0.92, 0.05, 4).rotateY(Math.PI / 4);
      const color = tone < 0.3 ? PALETTE.moss : tone < 0.45 ? PALETTE.templeShade : PALETTE.templeStone;
      parts.push(place(paint(roughen(flag, 0.035, parts.length), color), { at: [x, 0.005 + lift, z] }));
    }
  }
  return merge(parts);
}

const OLD_TREE: Instance[] = [{ position: [PLANTER.x, 0.5, PLANTER.z], yaw: 0.8, scale: 1.75, tint: 1 }];

const fern = (x: number, z: number, scale: number, y = 0): Instance => ({
  position: [x, y, z],
  yaw: x * 3 + z,
  scale,
  tint: 0.95 + (Math.abs(x * 7 + z) % 1) * 0.1,
});

/** Ferns keep to the edges, where soil has gathered. */
const FERNS: Instance[] = [
  fern(6.7, 8.2, 1.1), fern(5.6, 8.5, 0.7), fern(6.8, -8.9, 1.2), fern(6.5, -7.4, 0.8),
  fern(6.9, -2.5, 0.9), fern(-6.9, -9.3, 0.9), fern(-6.9, 8.4, 0.8), fern(6.9, 6, 0.7),
  fern(-2.7, -0.6, 0.6, 0.55), fern(-1.1, -2, 0.5, 0.55), fern(0.5, 8.4, 0.8), fern(-6.7, 0, 0.7),
];

export function Courtyard() {
  const flags = useDisposable(flagstones);
  return (
    <>
      <Blocks blocks={pavingBlocks()} />
      <Blocks blocks={BLOCKS} />
      <mesh geometry={flags} material={facetMaterial} receiveShadow />
      <Grove
        geometry={() => bushGeometry(PALETTE.jungleLeafLight, PALETTE.jungleDeep)}
        items={FERNS}
      />
      <Inspectable
        id="forgotten-ruins.old-tree"
        prompt="Look at the old tree"
        focusOffset={[PLANTER.x, 1.5, PLANTER.z]}
        reach={3}
        bodyRadius={1.5}
        inspection={{
          title: 'The old tree',
          text: [
            'Somebody planted this here on purpose. The kerb was cut to leave room for a trunk far wider than a sapling.',
            'Its roots have gone down through the paving, looking for water. There must be a space underneath.',
          ],
        }}
      >
        <Grove
          geometry={() => broadleafGeometry(PALETTE.jungleLeafLight, PALETTE.jungleLeaf)}
          items={OLD_TREE}
          solid="broadleaf"
        />
      </Inspectable>
    </>
  );
}
