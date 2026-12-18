import { PALETTE } from '@/art/palette';
import { blockSpanning, type Block } from '@/world/shared/Blocks';
import type { Rect } from '@/lib/geometry2d';
import { HALF, INSET } from './layout';

/*
 * Khufu's complex round the pyramid, in its own coordinates and at the same
 * half scale: the remains of the casing, the mortuary temple and causeway on
 * the east, the boat pits, the three queens' pyramids, rows of mastaba tombs,
 * and beyond the boundary Khafre's and Menkaure's pyramids and the Sphinx.
 */

/** A small pyramid in courses, like the queens' pyramids, which are stepped where their casing has gone. */
function stepped(x: number, z: number, half: number, course: number, cap = false): Block[] {
  const count = Math.floor(half / (course * INSET));
  return Array.from({ length: count }, (_, index) => {
    const reach = half - index * course * INSET;
    return blockSpanning([x - reach, x + reach], [index * course, (index + 1) * course], [z - reach, z + reach], {
      color: cap && index > count * 0.7 ? PALETTE.casing : index % 2 ? PALETTE.limestone : PALETTE.limestoneShade,
      wear: 0.1,
    });
  });
}

/** The queens' pyramids, north to south along the east side. */
export const QUEENS_AT = [[90, 4], [90, 30], [88, 56]] as const;
const QUEEN_HALF = 11;

/** A mastaba: a long, low tomb with sloping sides. */
const mastaba = (x: number, z: number, long = 9, wide = 4.5): Block => ({
  at: [x, 0, z], size: [wide, 3, long], taper: 0.9, color: PALETTE.limestoneShade, wear: 0.12,
});

/** Rows of mastabas in the cemeteries east and west of the pyramid. */
export const MASTABAS: readonly (readonly [number, number])[] = [
  ...[112, 122, 132].flatMap((x) => [-10, 6, 22, 38, 54].map((z) => [x, z] as const)),
  ...[-78, -88, -98, -108].flatMap((x) => [-36, -20, -4, 12, 28].map((z) => [x, z] as const)),
];

/** The mortuary temple's basalt pavement and the stubs of its walls. */
const TEMPLE = { x: [HALF + 1, HALF + 21] as const, z: [-13, 13] as const };

/** The two boat pits along the south side: one still roofed with its limestone beams, one open. */
const BOAT_PITS = [[-9, 8], [9, 8]] as const;

export function surroundings(): Block[] {
  const south = HALF + 7;
  return [
    // What survives of the white casing, at the foot of the north side
    blockSpanning([6, 24], [0, 1.1], [-HALF - 1, -HALF], { color: PALETTE.casing, wear: 0.04 }),
    blockSpanning([-26, -6], [0, 0.9], [-HALF - 1, -HALF], { color: PALETTE.casing, wear: 0.04 }),
    blockSpanning([-HALF - 1, -HALF], [0, 0.8], [-20, -6], { color: PALETTE.casing, wear: 0.04 }),

    // The mortuary temple on the east face, and the causeway down towards the valley
    blockSpanning(TEMPLE.x, [0, 0.15], TEMPLE.z, { color: PALETTE.basalt, wear: 0.01 }),
    ...[TEMPLE.z[0], TEMPLE.z[1] - 1].map((z) => blockSpanning(TEMPLE.x, [0, 1.1], [z, z + 1], { color: PALETTE.limestoneShade, wear: 0.15 })),
    blockSpanning([TEMPLE.x[1] - 1, TEMPLE.x[1]], [0, 1.1], [TEMPLE.z[0], -2], { color: PALETTE.limestoneShade, wear: 0.15 }),
    blockSpanning([TEMPLE.x[1] - 1, TEMPLE.x[1]], [0, 1.1], [2, TEMPLE.z[1]], { color: PALETTE.limestoneShade, wear: 0.15 }),
    blockSpanning([TEMPLE.x[1], 160], [0, 0.45], [-2, 2], { color: PALETTE.limestoneShade, wear: 0.05 }),

    // Boat pits on the east, either side of the temple: boat-shaped hollows lined in dark shadow
    ...[-24, 24].map((z) => blockSpanning([HALF + 4, HALF + 22], [0.01, 0.04], [z - 1.5, z + 1.5], { color: PALETTE.ink, solid: false })),
    // The south boat pits. The western one held Khufu's cedar ship, found in 1954.
    ...BOAT_PITS.flatMap(([x, gap]) =>
      x < 0
        ? [blockSpanning([x - gap, x + gap], [0.01, 0.04], [south - 1.1, south + 1.1], { color: PALETTE.ink, solid: false })]
        : Array.from({ length: 10 }, (_, index) =>
            blockSpanning([x - gap + index * 1.6, x - gap + index * 1.6 + 1.5], [0, 0.6], [south - 1.4, south + 1.4], { color: PALETTE.limestone, wear: 0.06 }),
          ),
    ),

    // The queens' pyramids, and the mastabas
    ...QUEENS_AT.flatMap(([x, z]) => stepped(x, z, QUEEN_HALF, 1)),
    ...MASTABAS.map(([x, z]) => mastaba(x, z)),
  ];
}

/** Ground kept level for the buildings round the pyramid, in the pyramid's coordinates. */
export const LEVELLED: readonly Rect[] = [
  { minX: TEMPLE.x[0] - 2, maxX: 160, minZ: TEMPLE.z[0] - 4, maxZ: TEMPLE.z[1] + 4 },
  { minX: 70, maxX: 110, minZ: -12, maxZ: 72 },
  { minX: 106, maxX: 138, minZ: -20, maxZ: 62 },
  { minX: -116, maxX: -70, minZ: -46, maxZ: 38 },
  { minX: -30, maxX: 30, minZ: HALF, maxZ: HALF + 12 },
];

/** Khafre's and Menkaure's pyramids, beyond the boundary to the south-west. Khafre's keeps its cap of casing. */
export function neighbours(): Block[] {
  return [
    { at: [-150, -1, 180], size: [106, 68, 106], taper: 0, color: ({ center }) => (center.y > 52 ? PALETTE.casing : PALETTE.limestoneShade), wear: 0.3 },
    { at: [-232, -1, 252], size: [51, 33, 51], taper: 0, color: PALETTE.limestone, wear: 0.2 },
  ];
}

/** The Sphinx, south-east of the pyramid, looking east. */
export const SPHINX_AT = { x: 104, z: 76 } as const;

export function sphinx(): Block[] {
  const { x, z } = SPHINX_AT;
  const s = 1.6;
  return [
    // The hollow it was carved from
    { at: [x, -0.4, z], size: [22 * s, 0.4, 11 * s], color: PALETTE.limestoneShade },
    { at: [x - 2 * s, 0, z], size: [14 * s, 4.6 * s, 5 * s], taper: 0.85, color: PALETTE.limestone, wear: 0.25 },
    ...[-1.5, 1.5].map((side): Block => ({ at: [x + 7.5 * s, 0, z + side * s], size: [6 * s, 1.4 * s, 1.4 * s], color: PALETTE.limestone, wear: 0.15 })),
    { at: [x + 4.4 * s, 3 * s, z], size: [3 * s, 4.2 * s, 3.2 * s], color: PALETTE.limestone, wear: 0.2 },
    // The striped headdress
    {
      at: [x + 4.1 * s, 5.6 * s, z], size: [3.4 * s, 2.6 * s, 4.2 * s], taper: 0.7,
      color: ({ center }) => (Math.floor(center.y * 2) % 2 ? PALETTE.limestone : PALETTE.limestoneShade), solid: false,
    },
    { at: [x + 5.7 * s, 5.8 * s, z], size: [0.6 * s, 1.8 * s, 1.8 * s], color: PALETTE.limestoneShade, solid: false },
    { at: [x - 9 * s, 0, z], size: [3 * s, 1 * s, 1 * s], color: PALETTE.limestoneShade, wear: 0.1 },
  ];
}
