import { PALETTE } from '@/art/palette';
import { blockSpanning, type Block } from '@/world/shared/Blocks';
import { gable } from '../../build';
import {
  AX, CORRIDOR, COURSES, ENTRANCE, GALLERY_FOOT, HALL, ISLAND, KINGS, KINGS_ROOM, PIT, QUEENS, reachAt, RELIEVING,
  RELIEVING_HEIGHT, ROBBERS, UNDER, VOID_FLOOR, VYSE_SHAFT, CHANNEL_STRIPS, type Point, type Span,
} from './layout';

/*
 * What gives each space its character, in the pyramid's own coordinates. Most
 * of it is decoration the explorer passes through; what they stand on or bump
 * into is solid.
 */

const at = (from: number, to: number): Span => [AX + from, AX + to];
const mark = (x: Span, y: Span, z: Span, color: string = PALETTE.ink): Block => blockSpanning(x, y, z, { color, solid: false });

/** The modern ways up the north face: to the robbers' tunnel, and on up to the original entrance. */
function approach(): Block[] {
  const flight = (x: Span, from: number, count: number) =>
    Array.from({ length: count }, (_, index) =>
      blockSpanning(x, [0, 0.25 * (index + 1)], [from + 0.5 * index, from + 0.5 * (index + 1)], {
        color: index % 2 ? PALETTE.limestone : PALETTE.casing, wear: 0.02,
      }),
    );
  return [
    ...flight([-1.1, 1.1], -62, 12),
    // Each landing reaches the face, where the course it meets carries on as the floor inside
    blockSpanning([-1.1, 1.1], [0, ROBBERS], [-56, -reachAt(ROBBERS - 1)], { color: PALETTE.limestone, wear: 0.02 }),
    ...flight(at(-0.9, 0.9), -70, 32),
    blockSpanning(at(-0.9, 0.9), [0, ENTRANCE], [-54, -reachAt(ENTRANCE - 1)], { color: PALETTE.limestone, wear: 0.02 }),
  ];
}

/** The entrance's gabled chevrons, and the gap above them that leads into the North Face Corridor. */
function northFace(): Block[] {
  return [
    ...gable([AX, ENTRANCE + 2.95, -50.1], 1.6, 3.4, 1.2, PALETTE.limestoneShade, 'z'),
    ...gable([AX, ENTRANCE + 3.35, -49.7], 1.6, 4.4, 1.6, PALETTE.limestone, 'z'),
    // Fallen chips at the corridor's mouth: imagined
    { at: [AX - 0.4, CORRIDOR, -48.2], size: [0.5, 0.3, 0.4], color: PALETTE.limestoneShade, wear: 0.08, solid: false },
    { at: [AX + 0.5, CORRIDOR, -47.6], size: [0.35, 0.22, 0.3], color: PALETTE.limestone, wear: 0.08, solid: false },
  ];
}

/** The unfinished Subterranean Chamber: rough ridges of rock left in the west, and the grated pit. */
function underground(): Block[] {
  const ridge = (x: Span, height: number, z: Span = [1.5, 8.2]): Block =>
    blockSpanning(x, [UNDER, UNDER + height], z, { color: PALETTE.bedrockShade, wear: 0.12 });
  return [
    ridge([-6.9, -5.3], 3.1),
    ridge([-5.3, -4.5], 0.9, [1.5, 6.8]),
    ridge([-4.5, -3.0], 1.9, [2.2, 8.2]),
    ridge([-3.0, -2.2], 0.4, [1.5, 7.4]),
    ridge([-2.2, -0.9], 1.2, [3.0, 9]),
    // A grate over the pit, as there is today, of bars too close to fall between
    ...Array.from({ length: 9 }, (_, index) => {
      const x = PIT.x[0] + 0.1 + index * ((PIT.x[1] - PIT.x[0] - 0.2) / 8);
      return blockSpanning([x - 0.04, x + 0.04], [UNDER - 0.06, UNDER], [PIT.z[0] - 0.04, PIT.z[1] + 0.04], { color: PALETTE.basalt });
    }),
    // The bars' ends rest under the two crossbars, which overhang the pit's edges a little
    ...([[PIT.z[0] - 0.06, PIT.z[0] + 0.01], [PIT.z[1] - 0.01, PIT.z[1] + 0.06]] as const).map((z) =>
      blockSpanning([PIT.x[0] - 0.1, PIT.x[1] + 0.1], [UNDER - 0.08, UNDER + 0.02], z, { color: PALETTE.basalt }),
    ),
    // Loose spoil against the dead end's west wall, leaving room to walk past to the face, and the
    // block worked out of that face: imagined
    { at: [1.125, UNDER, 16.5], size: [0.25, 0.3, 0.8], color: PALETTE.bedrockShade, wear: 0.1 },
    { at: [1.6, UNDER, 22.4], size: [0.4, 0.3, 0.5], color: PALETTE.bedrock, wear: 0.1, solid: false },
  ];
}

/** Herodotus's island: the channel of water round it, a bier with a granite chest, and pillars of rock. */
function island(): Block[] {
  const surface = ISLAND - 0.18;
  return [
    ...CHANNEL_STRIPS.flatMap(({ x, z }) => [
      blockSpanning(x, [ISLAND - 0.75, ISLAND - 0.4], z, { color: PALETTE.bedrockShade }),
      mark(x, [surface - 0.04, surface], z, PALETTE.nileWater),
    ]),
    // Where the water comes in through the east wall
    mark([HALL.x[1] - 0.02, HALL.x[1]], [ISLAND - 0.4, ISLAND + 1.4], [29.3, 30.7]),
    // The bier and the chest on it
    blockSpanning([0.1, 2.1], [ISLAND, ISLAND + 0.7], [28.6, 31.4], { color: PALETTE.limestone, wear: 0.03 }),
    blockSpanning([0.4, 1.8], [ISLAND + 0.7, ISLAND + 1.5], [28.9, 31.1], { color: PALETTE.granite, wear: 0.02 }),
    mark([0.55, 1.65], [ISLAND + 1.5, ISLAND + 1.52], [29.05, 30.95], PALETTE.graniteShade),
    // Four pillars of rock left standing, outside the water
    ...[HALL.x[0] + 1, HALL.x[1] - 1].flatMap((x) =>
      [HALL.z[0] + 1.1, HALL.z[1] - 1.1].map((z) => blockSpanning([x - 0.5, x + 0.5], [ISLAND, ISLAND + 5.75], [z - 0.5, z + 0.5], { color: PALETTE.bedrock, wear: 0.06 })),
    ),
  ];
}

/** The robbers' tunnel and cave: hacked rock and spoil heaped against the walls. */
function robbers(): Block[] {
  return [
    { at: [-0.8, ROBBERS, -36], size: [0.7, 0.35, 1.6], color: PALETTE.limestoneShade, wear: 0.12 },
    { at: [-0.7, ROBBERS, -42.4], size: [0.8, 0.3, 1.2], color: PALETTE.limestone, wear: 0.12 },
    { at: [0.75, ROBBERS, -46], size: [0.4, 0.2, 0.9], color: PALETTE.limestoneShade, wear: 0.1 },
  ];
}

/** The Queen's Chamber: its gabled roof, the shafts' small mouths, the niche, and the hunters' spoil. */
function queens(): Block[] {
  const roof = QUEENS + 4.5;
  return [
    ...gable([AX, roof, 0], 5.2, 5.6, 1.5, PALETTE.limestone, 'x'),
    mark(at(-0.2, 0.2), [QUEENS + 1.8, QUEENS + 2.1], [-2.8, -2.78]),
    mark(at(-0.2, 0.2), [QUEENS + 1.8, QUEENS + 2.1], [2.78, 2.8]),
    { at: [AX + 8.5, QUEENS, 0.6], size: [0.9, 0.5, 0.9], color: PALETTE.limestoneShade, wear: 0.12 },
  ];
}

/** The grotto: a natural fissure, and the block of granite that lies in it. */
function grotto(): Block[] {
  return [
    { at: [AX - 4.2, 0, -12], size: [1.1, 0.7, 0.8], yaw: 0.4, color: PALETTE.granite, wear: 0.06 },
    { at: [AX - 1.6, 0, -16], size: [0.7, 0.4, 1.1], color: PALETTE.bedrockShade, wear: 0.12 },
  ];
}

/** The antechamber: granite lining its side walls, the granite leaf in the first slot, and its boss. */
function antechamber(): Block[] {
  const lining = [[3.8, 4.2], [4.6, 5.1], [5.5, 5.8], [6.2, 6.5], [6.9, 7.0]] as const;
  return [
    ...lining.flatMap(([from, to]) => [
      mark(at(-1.25, -1.22), [KINGS, KINGS + 3.75], [from, to], PALETTE.granite),
      mark(at(1.22, 1.25), [KINGS, KINGS + 3.75], [from, to], PALETTE.granite),
    ]),
    blockSpanning(at(-1.5, 1.5), [KINGS + 2.3, KINGS + 3.75], [4.2, 4.6], { color: PALETTE.granite, wear: 0.01 }),
    { at: [AX, KINGS + 2.75, 4.15], size: [0.32, 0.26, 0.1], color: PALETTE.graniteShade, solid: false },
  ];
}

/** The King's Chamber's lidless sarcophagus, at the west end. */
function sarcophagus(): Block[] {
  const x = KINGS_ROOM.x[0] + 1.3;
  return [
    blockSpanning([x - 0.5, x + 0.5], [KINGS, KINGS + 1.05], [9.75, 12.05], { color: PALETTE.granite, wear: 0.02 }),
    mark([x - 0.36, x + 0.36], [KINGS + 1.05, KINGS + 1.06], [9.9, 11.9]),
  ];
}

/**
 * The relieving chambers: uneven granite beams underfoot, and the masons' marks
 * in red ochre. Khufu's name in its oval is painted in several of them.
 */
function relieving(): Block[] {
  const [x0] = KINGS_ROOM.x;
  const south = KINGS_ROOM.z[1];
  const cartouche = (x: number, y: number): Block[] => [
    mark([x - 0.32, x + 0.32], [y, y + 0.05], [south - 0.025, south - 0.01], PALETTE.ochre),
    mark([x - 0.32, x + 0.32], [y + 0.6, y + 0.65], [south - 0.025, south - 0.01], PALETTE.ochre),
    mark([x - 0.37, x - 0.32], [y, y + 0.65], [south - 0.025, south - 0.01], PALETTE.ochre),
    mark([x + 0.32, x + 0.37], [y, y + 0.65], [south - 0.025, south - 0.01], PALETTE.ochre),
    mark([x - 0.18, x + 0.18], [y + 0.28, y + 0.36], [south - 0.025, south - 0.01], PALETTE.ochre),
  ];
  return RELIEVING.flatMap((floor, index) => [
    // The rough tops of the beams of the chamber below
    ...[x0 + 1.5, x0 + 4.6, x0 + 7.6].map((x, beam) =>
      blockSpanning([x - 0.6, x + 0.6], [floor, floor + 0.14 + beam * 0.03], [KINGS_ROOM.z[0] + 1.6, south - 0.2], { color: PALETTE.graniteShade, wear: 0.04 }),
    ),
    // A row of masons' marks, and in some chambers Khufu's cartouche
    ...[0, 1, 2, 3].map((step) => mark([x0 + 1 + step * 0.9, x0 + 1.3 + step * 0.9], [floor + 1.1, floor + 1.45], [south - 0.025, south - 0.01], PALETTE.ochre)),
    ...(index === 0 || index >= 3 ? cartouche(x0 + 6.2, floor + 0.85) : []),
    // A gang's name in a band: in the topmost chamber, "Friends of Khufu"
    ...(index === 4 ? [mark([x0 + 2, x0 + 5.6], [floor + 1.75, floor + 1.83], [south - 0.025, south - 0.01], PALETTE.ochre)] : []),
    // Iron rungs set beside Vyse's shaft
    ...(index < 4
      ? [mark([VYSE_SHAFT.x[0] + 0.4, VYSE_SHAFT.x[1] - 0.4], [floor + RELIEVING_HEIGHT, floor + RELIEVING_HEIGHT + 0.05], [VYSE_SHAFT.z[0] + 0.15, VYSE_SHAFT.z[0] + 0.2], PALETTE.basalt)]
      : []),
  ]);
}

/** Imagined: in the Big Void, a builders' sledge with a block still on it, and stone chips. */
function bigVoid(): Block[] {
  return [
    blockSpanning(at(-0.6, 0.6), [VOID_FLOOR, VOID_FLOOR + 0.18], [-17.5, -15.3], { color: PALETTE.woodDark }),
    blockSpanning(at(-0.5, 0.5), [VOID_FLOOR + 0.18, VOID_FLOOR + 1.1], [-17.2, -15.6], { color: PALETTE.limestone, wear: 0.04 }),
    { at: [AX + 1.1, VOID_FLOOR, -9], size: [0.5, 0.18, 0.7], color: PALETTE.limestoneShade, wear: 0.1, solid: false },
    { at: [AX - 1.2, VOID_FLOOR, -19.2], size: [0.6, 0.25, 0.5], color: PALETTE.limestone, wear: 0.1, solid: false },
  ];
}

/** The mast on the summit platform, raised in 1874 to show the pyramid's original height. */
function summit(): Block[] {
  const top = COURSES;
  return [
    { at: [0, top, 0], size: [0.22, 4.3, 0.22], color: PALETTE.woodDark, solid: false },
    ...[0, 2.1, 4.2].map((yaw): Block => ({
      at: [Math.sin(yaw) * 0.9, top, Math.cos(yaw) * 0.9], size: [0.1, 2.4, 0.1], yaw, tilt: [-0.36, 0], color: PALETTE.wood, solid: false,
    })),
  ];
}

export function details(): Block[] {
  return [
    ...approach(), ...northFace(), ...underground(), ...island(), ...robbers(), ...queens(), ...grotto(),
    ...antechamber(), ...sarcophagus(), ...relieving(), ...bigVoid(), ...summit(),
  ];
}

/** Modern electric lamps along the visitors' route, and the light they give where it matters. */
export const LAMPS: readonly Point[] = [
  [AX + 0.75, ROBBERS + 2.2, -38.5],
  [-0.95, ROBBERS + 2.2, -50],
  [AX + 0.75, 12.4, -26],
  [AX - 1.65, GALLERY_FOOT + 6, -15],
  [AX + 1.65, GALLERY_FOOT + 9, -4],
  [AX + 2.55, QUEENS + 2.6, -1.8],
  [AX + 1.8, KINGS + 2.5, 12.8],
  [AX - 1.2, KINGS + 2.6, 5.2],
  [AX + 0.75, -10, -10],
  [4.9, UNDER + 3.5, 2],
];

export interface Glow {
  at: Point;
  color: string;
  intensity: number;
  distance: number;
}

export const GLOWS: readonly Glow[] = [
  { at: [AX - 3.4, KINGS + 4.6, 10.9], color: PALETTE.lamp, intensity: 10, distance: 12 },
  { at: [AX, GALLERY_FOOT + 9, -8], color: PALETTE.lamp, intensity: 9, distance: 15 },
  { at: [AX, QUEENS + 3.6, 0], color: PALETTE.lamp, intensity: 6, distance: 8 },
  { at: [0, UNDER + 3.3, 5], color: PALETTE.lamp, intensity: 6, distance: 11 },
  { at: [1.1, ISLAND + 4.5, 30], color: '#7fd6c8', intensity: 7, distance: 14 },
  { at: [0.4, 7, -38], color: PALETTE.lamp, intensity: 5, distance: 10 },
];
