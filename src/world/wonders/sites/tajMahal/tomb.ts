import type { FacetColor } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { blockSpanning, type Block } from '@/world/shared/Blocks';
import { allTurns, carve, rect, span, turn, type Rect, type Span } from '../../carve';
import {
  CORNER_FROM, CRYPT, CRYPT_STAIR, cryptStep, DECK, DRUM, MINARET, PLINTH, ROOMS, STAIRS, STOREY, TOMB,
} from './layout';

/*
 * The mausoleum, measured from its floor and its middle: the plinth with the
 * crypt in it, the tomb's two storeys of rooms round the octagonal hall, the
 * stairs to the upper rooms and the roof, the double dome with the hollow
 * between its shells, and the four minarets with stairs winding up them.
 */

const MARBLE = PALETTE.marble;
const SHADE = PALETTE.marbleShade;
const floorColor: FacetColor = ({ normal }) => (normal.y > 0.6 ? SHADE : MARBLE);

const H = TOMB.half;
const C = TOMB.centre;
const ENTRANCE = 2;

/** A box set tangentially on a circle round a point: a piece of a wall, a balcony, a ring. */
export const ringPiece = (cx: number, cz: number, angle: number, r: Span, width: number, y: Span, look: Pick<Block, 'color' | 'solid' | 'wear'>): Block => {
  const mid = (r[0] + r[1]) / 2;
  return {
    at: [cx + Math.cos(angle) * mid, y[0], cz + Math.sin(angle) * mid],
    size: [width, y[1] - y[0], r[1] - r[0]],
    yaw: -angle - Math.PI / 2,
    ...look,
  };
};

/** A ring of pieces, wide enough to meet. */
const ring = (cx: number, cz: number, count: number, r: Span, y: Span, look: Pick<Block, 'color' | 'solid'>, skip: (index: number) => boolean = () => false, turnBy = 0): Block[] =>
  Array.from({ length: count }, (_, index) => index)
    .filter((index) => !skip(index))
    .map((index) => ringPiece(cx, cz, turnBy + (index / count) * Math.PI * 2, r, 2 * r[1] * Math.tan(Math.PI / count) + 0.04, y, look));

/* ------------------------------------------------------------------------------------------ */
/* The plinth and the crypt                                                                   */
/* ------------------------------------------------------------------------------------------ */

const below = -PLINTH.height;

function plinth(): Block[] {
  const outline = rect([-PLINTH.half, PLINTH.half], [-PLINTH.half, PLINTH.half]);
  const crypt = rect([-CRYPT.half, CRYPT.half], [-CRYPT.half, CRYPT.half]);
  const channel = rect(CRYPT_STAIR.x, [CRYPT_STAIR.from, -CRYPT.half]);
  const opening = rect(CRYPT_STAIR.x, [CRYPT_STAIR.from, ROOMS.axial.z[0] * -1]);
  const blocks: Block[] = [
    ...carve(outline, [], [below, CRYPT.floor], { color: MARBLE }),
    ...carve(outline, [crypt, channel], [CRYPT.floor, CRYPT.ceiling], { color: MARBLE }),
    ...carve(outline, [opening], [CRYPT.ceiling, 0], { color: floorColor }),
  ];
  // The stair down from the entrance room, under its pointed vault
  const tread = (CRYPT_STAIR.to - CRYPT_STAIR.from) / CRYPT_STAIR.steps;
  for (let k = 0; k < CRYPT_STAIR.steps; k++) {
    const z0 = CRYPT_STAIR.from + tread * k;
    blocks.push(blockSpanning(CRYPT_STAIR.x, [below, cryptStep(k)], [z0, z0 + tread], { color: SHADE }));
  }
  // A rail round the opening in the floor, open at its head
  for (const side of [-1, 1]) {
    const x: Span = side < 0 ? [CRYPT_STAIR.x[0] - 0.12, CRYPT_STAIR.x[0]] : [CRYPT_STAIR.x[1], CRYPT_STAIR.x[1] + 0.12];
    blocks.push(blockSpanning(x, [0, 1], [CRYPT_STAIR.from + 0.4, -ROOMS.axial.z[0]], { color: PALETTE.goldShade }));
  }
  // The graves: Mumtaz Mahal's in the middle, Shah Jahan's beside it to the west
  blocks.push(
    blockSpanning([-0.5, 0.5], [CRYPT.floor, CRYPT.floor + 0.7], [-1.1, 1.1], { color: MARBLE }),
    blockSpanning([1.2, 2.3], [CRYPT.floor, CRYPT.floor + 0.8], [-1.2, 1.2], { color: MARBLE }),
    ...[-0.5, 0, 0.5].map((dz) => blockSpanning([-0.15, 0.15], [CRYPT.floor + 0.7, CRYPT.floor + 0.72], [dz - 0.15, dz + 0.15], { color: PALETTE.coral, solid: false })),
  );
  // The plinth's faces: a dado of blind arches, and the stairs up its front
  const steps = 12;
  const rise = PLINTH.height / steps;
  for (let k = 0; k < steps; k++) {
    const z1 = -PLINTH.half - 0.45 * k;
    blocks.push(blockSpanning([-3, 3], [below - 0.3, -rise * k], [z1 - 0.45, z1], { color: SHADE }));
  }
  for (const side of [-1, 1]) {
    blocks.push(blockSpanning(side < 0 ? [-3.6, -3] : [3, 3.6], [below - 0.3, 0.6], [-PLINTH.half - 0.45 * steps, -PLINTH.half], { color: MARBLE }));
  }
  for (const quarter of [0, 1, 2, 3]) {
    for (let k = -5; k <= 5; k++) {
      if (quarter === ENTRANCE && Math.abs(k) < 1) continue;
      const panel = turn(rect([k * 4.4 - 1.5, k * 4.4 + 1.5], [PLINTH.half, PLINTH.half + 0.03]), quarter);
      blocks.push(span(panel, [below + 0.5, -0.6], { color: PALETTE.marbleShade, solid: false }));
    }
  }
  return blocks;
}

/* ------------------------------------------------------------------------------------------ */
/* The tomb's storeys                                                                         */
/* ------------------------------------------------------------------------------------------ */

const centre = rect([-C, C], [-C, C]);
const corner: Rect = rect(ROOMS.corner, ROOMS.corner);
const outline = rect([-H, H], [-H, H]);
/** The corners beyond the chamfers, built by the chamfer blocks instead. */
const cutCorners = [rect([CORNER_FROM, H], [CORNER_FROM, H]), rect([-H, -CORNER_FROM], [CORNER_FROM, H]), rect([CORNER_FROM, H], [-H, -CORNER_FROM]), rect([-H, -CORNER_FROM], [-H, -CORNER_FROM])];

/** The rooms of every quarter, as rectangles. */
const quarters = (shape: Rect) => allTurns(shape);
const ROOMS_EVERYWHERE: Rect[] = [
  ...quarters(rect(ROOMS.axial.x, ROOMS.axial.z)),
  ...quarters(corner),
  ...quarters(rect(ROOMS.passage.x, ROOMS.passage.z)),
  ...quarters(rect([-ROOMS.passage.x[1], -ROOMS.passage.x[0]], ROOMS.passage.z)),
  ...quarters(rect(ROOMS.iwan.x, ROOMS.iwan.z)),
];
const ARCHES = quarters(rect(ROOMS.arch.x, ROOMS.arch.z));
const DOOR = turn(rect(ROOMS.back.x, ROOMS.back.z), ENTRANCE);
/** Each corner room's stairwells: up to the upper floor along x, on to the roof along z. Drawn for the +x, +z corner. */
const firstWell = rect(STAIRS.strip, STAIRS.first);
const secondWell = rect(STAIRS.second, STAIRS.strip);

function storeys(): Block[] {
  const stone = { color: MARBLE };
  const blocks: Block[] = [
    // The ground storey, with the door on the entrance side and arches into the hall
    ...carve(outline, [centre, ...ROOMS_EVERYWHERE, ...ARCHES, DOOR, ...cutCorners], [0, STOREY.ground], stone),
    // The floor of the upper storey, open over the hall, the great arches and the first flights
    ...carve(outline, [centre, ...quarters(rect(ROOMS.iwan.x, ROOMS.iwan.z)), ...quarters(firstWell), ...cutCorners], [STOREY.ground, STOREY.upper], { color: floorColor }),
    // The upper rooms, looking down into the hall through openings over the arches
    ...carve(outline, [centre, ...ROOMS_EVERYWHERE, ...ARCHES, ...quarters(secondWell), ...cutCorners], [STOREY.upper, STOREY.spring], stone),
    ...carve(outline, [centre, ...ROOMS_EVERYWHERE, ...quarters(secondWell), ...cutCorners], [STOREY.spring, STOREY.roofUnder], stone),
    // The roof, open where the stairs come up and inside the drum
    ...carve(outline, [rect([-4, 4], [-4, 4]), ...quarters(secondWell), ...cutCorners], [STOREY.roofUnder, STOREY.roof], { color: floorColor }),
  ];
  // Lintels over the arches and doorways, so they read as openings
  for (const arch of ARCHES) blocks.push(span(arch, [3.4, STOREY.ground], stone));
  blocks.push(span(DOOR, [3, STOREY.ground], stone));
  for (const passage of [...quarters(rect(ROOMS.passage.x, ROOMS.passage.z)), ...quarters(rect([-ROOMS.passage.x[1], -ROOMS.passage.x[0]], ROOMS.passage.z))]) {
    blocks.push(span(passage, [2.8, STOREY.ground], stone), span(passage, [STOREY.upper + 2.8, STOREY.roofUnder], stone));
  }
  // Jali screens in the openings over the arches, waist high
  for (const quarter of [0, 1, 2, 3]) {
    blocks.push(span(turn(rect(ROOMS.arch.x, [C, C + 0.25]), quarter), [STOREY.upper, STOREY.upper + 1.1], { color: SHADE }));
  }
  // The hall's diagonal walls, making the square an octagon, up to the roof
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const d = C + 1.05;
      blocks.push({ at: [sx * d * Math.SQRT1_2, 0, sz * d * Math.SQRT1_2], size: [4.3, STOREY.roofUnder, 2.1], yaw: sx * sz > 0 ? -Math.PI / 4 : Math.PI / 4, color: MARBLE });
      // A blind arch on each, as there are doors to the corner rooms in the building
      const face = C - 0.02;
      blocks.push({ at: [sx * face * Math.SQRT1_2, 0.4, sz * face * Math.SQRT1_2], size: [1.6, 3.6, 0.05], yaw: sx * sz > 0 ? -Math.PI / 4 : Math.PI / 4, color: SHADE, solid: false });
    }
  }
  // The chamfered corners, with a pair of arched recesses on each storey
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const yaw = sx * sz > 0 ? Math.PI / 4 : -Math.PI / 4;
      const mid = (H + CORNER_FROM) / 2;
      const inward = 1.75 * Math.SQRT1_2;
      blocks.push({ at: [sx * (mid - inward), 0, sz * (mid - inward)], size: [TOMB.chamfer * Math.SQRT2 + 0.1, STOREY.roof, 3.5], yaw, color: MARBLE });
      for (const y of [0.5, STOREY.upper + 0.5]) {
        blocks.push({ at: [sx * (mid + 0.02), y, sz * (mid + 0.02)], size: [3.4, 3.4, 0.05], yaw, color: SHADE, solid: false });
      }
      blocks.push({ at: [sx * (mid - 0.2 * Math.SQRT1_2), STOREY.roof, sz * (mid - 0.2 * Math.SQRT1_2)], size: [TOMB.chamfer * Math.SQRT2, STOREY.parapet - STOREY.roof, 0.4], yaw, color: MARBLE });
    }
  }
  return blocks;
}

/** The stairs in each corner room, and rails round their wells. */
function stairs(): Block[] {
  const blocks: Block[] = [];
  const [up, on] = STAIRS.steps;
  const rail = { color: PALETTE.goldShade };
  for (const quarter of [0, 1, 2, 3]) {
    const put = (r: Rect, y: Span, look: Pick<Block, 'color' | 'solid'>) => blocks.push(span(turn(r, quarter), y, look));
    // Up the outer side of the room, towards the corner...
    const firstTread = (STAIRS.first[1] - STAIRS.first[0]) / up;
    for (let k = 0; k < up; k++) {
      const z0 = STAIRS.first[0] + firstTread * k;
      put(rect(STAIRS.strip, [z0, z0 + firstTread]), [-0.3, (STOREY.upper * (k + 1)) / up], { color: SHADE });
    }
    // ...and from the corner back along the other side, to the roof
    const secondTread = (STAIRS.second[1] - STAIRS.second[0]) / on;
    const rise = (STOREY.roof - STOREY.upper) / on;
    for (let k = 0; k < on; k++) {
      const x1 = STAIRS.second[1] - secondTread * k;
      put(rect([x1 - secondTread, x1], STAIRS.strip), [STOREY.ground, STOREY.upper + rise * (k + 1)], { color: SHADE });
    }
    // Rails: beside the first well upstairs, and round the second on the roof
    const [s0, s1] = STAIRS.strip;
    const [w0, w1] = STAIRS.second;
    put(rect([s0 - 0.15, s0], [STAIRS.first[0], STAIRS.first[1] - 1]), [STOREY.upper, STOREY.upper + 1.05], rail);
    put(rect([w0 + 0.8, w1 + 0.15], [s0 - 0.15, s0]), [STOREY.roof, STOREY.roof + 1.05], rail);
    put(rect([w0 + 0.8, w1 + 0.15], [s1, s1 + 0.15]), [STOREY.roof, STOREY.roof + 1.05], rail);
    put(rect([w1, w1 + 0.15], [s0, s1]), [STOREY.roof, STOREY.roof + 1.05], rail);
  }
  return blocks;
}

/* ------------------------------------------------------------------------------------------ */
/* The faces: great arches, parapets and inlay                                                */
/* ------------------------------------------------------------------------------------------ */

function faces(): Block[] {
  const blocks: Block[] = [];
  const frame = 4.6;
  for (const quarter of [0, 1, 2, 3]) {
    const put = (r: Rect, y: Span, look: Pick<Block, 'color' | 'solid'>) => blocks.push(span(turn(r, quarter), y, look));
    // The pishtaq: the frame of the great arch, rising above the parapet
    for (const [x0, x1] of [[-frame, ROOMS.iwan.x[0]], [ROOMS.iwan.x[1], frame]] as const) put(rect([x0, x1], [H - 1.2, H]), [STOREY.roof, 14.6], { color: MARBLE });
    put(rect([ROOMS.iwan.x[0], ROOMS.iwan.x[1]], [H - 1.2, H]), [STOREY.roofUnder, 14.6], { color: MARBLE });
    // Its band of calligraphy, and the arch's dark depth
    put(rect([-frame + 0.2, frame - 0.2], [H, H + 0.03]), [14, 14.3], { color: PALETTE.ink, solid: false });
    for (const x of [-frame + 0.35, frame - 0.35]) put(rect([x - 0.15, x + 0.15], [H, H + 0.03]), [0.6, 14.3], { color: PALETTE.ink, solid: false });
    put(rect([-2.4, 2.4], [ROOMS.iwan.z[0], ROOMS.iwan.z[0] + 0.03]), [4.6, 9.4], { color: SHADE, solid: false });
    // The parapet between the pishtaq and the chamfers
    for (const [x0, x1] of [[-CORNER_FROM, -frame], [frame, CORNER_FROM]] as const) put(rect([x0, x1], [H - 0.4, H]), [STOREY.roof, STOREY.parapet], { color: MARBLE });
    // Two storeys of recessed arches either side of the pishtaq
    for (const [x0, x1] of [[-11.2, -5.8], [5.8, 11.2]] as const) {
      put(rect([x0, x1], [H, H + 0.03]), [0.6, 3.8], { color: SHADE, solid: false });
      put(rect([x0, x1], [H, H + 0.03]), [5.1, 9.1], { color: SHADE, solid: false });
    }
    // Inlaid flowers in the dado
    for (const x of [-9, -6, 6, 9]) put(rect([x - 0.25, x + 0.25], [H, H + 0.04]), [0.3, 0.7], { color: PALETTE.coral, solid: false });
  }
  return blocks;
}

/* ------------------------------------------------------------------------------------------ */
/* The hall and its furnishings                                                               */
/* ------------------------------------------------------------------------------------------ */

function hall(): Block[] {
  const blocks: Block[] = [];
  // The inner dome: rings stepping in from the walls, under the hollow
  const tier = (DECK - 0.3 - STOREY.spring) / 4;
  for (let k = 0; k < 4; k++) {
    const inner = C - 0.95 * (k + 1);
    const y: Span = [STOREY.spring + tier * k, STOREY.spring + tier * (k + 1)];
    for (const quarter of [0, 1, 2, 3]) blocks.push(span(turn(rect([-C, C], [inner, C]), quarter), y, { color: k % 2 ? SHADE : MARBLE }));
  }
  blocks.push(blockSpanning([-1.2, 1.2], [STOREY.spring + tier * 3, DECK - 0.3], [-1.2, 1.2], { color: MARBLE }));
  // The octagonal jali screen round the cenotaphs, open towards the entrance
  for (let index = 0; index < 8; index++) {
    if (index === 6) continue;
    const angle = Math.PI / 8 + (index / 8) * Math.PI * 2;
    const r = 3.1;
    blocks.push({
      at: [Math.cos(angle) * r, 0, Math.sin(angle) * r],
      size: [2.5, 1.9, 0.12],
      yaw: -angle - Math.PI / 2,
      color: SHADE,
    });
    blocks.push({ at: [Math.cos(angle) * r, 1.9, Math.sin(angle) * r], size: [2.5, 0.12, 0.22], yaw: -angle - Math.PI / 2, color: PALETTE.gold, solid: false });
  }
  // The cenotaphs: Mumtaz Mahal's on the axis, Shah Jahan's beside it, the one thing off it
  blocks.push(
    blockSpanning([-0.6, 0.6], [0, 0.9], [-1.3, 1.3], { color: MARBLE }),
    blockSpanning([-0.5, 0.5], [0.9, 1.1], [-1.1, 1.1], { color: SHADE, solid: false }),
    blockSpanning([1.1, 2.4], [0, 1], [-1.4, 1.4], { color: MARBLE }),
    blockSpanning([1.2, 2.3], [1, 1.2], [-1.2, 1.2], { color: SHADE, solid: false }),
    ...[-0.6, 0, 0.6].map((dz) => blockSpanning([-0.2, 0.2], [1.1, 1.12], [dz - 0.2, dz + 0.2], { color: PALETTE.coral, solid: false })),
    ...[-0.6, 0, 0.6].map((dz) => blockSpanning([1.55, 1.95], [1.2, 1.22], [dz - 0.2, dz + 0.2], { color: PALETTE.coral, solid: false })),
  );
  // The lamp given by Lord Curzon, on a chain from the dome
  blocks.push(
    { at: [0, 5.2, 0], size: [0.05, DECK - 0.3 - 5.2, 0.05], color: PALETTE.goldShade, solid: false },
    { at: [0, 4.5, 0], size: [0.7, 0.8, 0.7], sides: 8, taper: 0.6, color: PALETTE.gold, solid: false },
  );
  // Calligraphy round the hall's arches, and a dado of carved flowers
  for (const quarter of [0, 1, 2, 3]) {
    blocks.push(span(turn(rect([-2, 2], [C - 0.03, C]), quarter), [3.5, 3.85], { color: PALETTE.ink, solid: false }));
    blocks.push(span(turn(rect([-C + 2.2, C - 2.2], [C - 0.03, C]), quarter), [0.2, 0.9], { color: SHADE, solid: false }));
  }
  return blocks;
}

/* ------------------------------------------------------------------------------------------ */
/* The double dome                                                                            */
/* ------------------------------------------------------------------------------------------ */

/** The outer dome's profile above the drum: height of each band, and its radius there. */
const ONION: readonly (readonly [number, number])[] = [[17.5, 6.2], [20, 6.7], [23, 6.1], [25.8, 4.4], [28.2, 2.2], [29.6, 0.6]];

function dome(): Block[] {
  const blocks: Block[] = [];
  const doorIndex = 12;
  // The drum, with a hatch into the hollow on the entrance side
  blocks.push(...ring(0, 0, 16, [DRUM.inner, DRUM.outer], [STOREY.roof, DRUM.top], { color: MARBLE }, (index) => index === doorIndex));
  blocks.push(...ring(0, 0, 16, [DRUM.inner, DRUM.outer], [STOREY.roof + DRUM.door, DRUM.top], { color: MARBLE }, (index) => index !== doorIndex));
  blocks.push(...ring(0, 0, 16, [DRUM.outer, DRUM.outer + 0.3], [DRUM.top - 1, DRUM.top - 0.6], { color: SHADE, solid: false }));
  // The deck laid across the back of the inner dome
  blocks.push({ at: [0, DECK - 0.25, 0], size: [DRUM.inner * 2, 0.25, DRUM.inner * 2], sides: 16, color: PALETTE.wood });
  // The outer dome, smooth outside...
  for (let k = 0; k < ONION.length - 1; k++) {
    const [y0, r0] = ONION[k];
    const [y1, r1] = ONION[k + 1];
    blocks.push({ at: [0, y0, 0], size: [r0 * 2, y1 - y0, r0 * 2], sides: 16, taper: r1 / r0, color: MARBLE, solid: false });
  }
  blocks.push(
    { at: [0, 29.6, 0], size: [0.35, 3.6, 0.35], sides: 6, color: PALETTE.gold, solid: false },
    { at: [0, 31, 0], size: [0.8, 0.5, 0.8], sides: 8, color: PALETTE.gold, solid: false },
    { at: [0, 32.3, 0], size: [0.6, 0.5, 0.6], sides: 8, color: PALETTE.gold, solid: false },
  );
  // ...and its inner shell, seen from the hollow
  for (let k = 0; k < ONION.length - 2; k++) {
    const [y0, r0] = ONION[k];
    const [y1] = ONION[k + 1];
    blocks.push(...ring(0, 0, 16, [r0 - 0.7, r0 - 0.4], [y0, y1], { color: SHADE, solid: false }));
  }
  blocks.push({ at: [0, ONION[ONION.length - 2][0], 0], size: [3, 0.4, 3], sides: 16, color: SHADE, solid: false });
  // Four chhatris on the roof round the dome
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const [cx, cz] = [sx * 9.2, sz * 9.2];
      blocks.push(
        { at: [cx, STOREY.roof, cz], size: [3.2, 0.6, 3.2], sides: 8, color: MARBLE },
        ...Array.from({ length: 8 }, (_, index): Block => {
          const angle = (index / 8) * Math.PI * 2;
          return { at: [cx + Math.cos(angle) * 1.2, STOREY.roof + 0.6, cz + Math.sin(angle) * 1.2], size: [0.2, 2.4, 0.2], sides: 6, color: MARBLE, solid: false };
        }),
        { at: [cx, STOREY.roof + 3, cz], size: [3, 0.3, 3], sides: 8, color: SHADE, solid: false },
        { at: [cx, STOREY.roof + 3.3, cz], size: [2.4, 1.8, 2.4], sides: 8, taper: 0.25, color: MARBLE, solid: false },
      );
    }
  }
  return blocks;
}

/* ------------------------------------------------------------------------------------------ */
/* The minarets                                                                               */
/* ------------------------------------------------------------------------------------------ */

const TURN = (Math.PI * 2) / MINARET.perTurn;

/** Where a minaret's door faces: towards the tomb. */
export const doorAngle = (mx: number, mz: number) => Math.atan2(-mz, -mx);
/** The angle of a step of a minaret's stair, from the door. */
export const stepAngle = (door: number, k: number) => door + (k + 1) * TURN;

function minaret(mx: number, mz: number): Block[] {
  const door = doorAngle(mx, mz);
  const { shaft, wall, balcony, newel, rise, top } = MINARET;
  const steps = Math.round(top / rise);
  const stone = { color: MARBLE };
  const blocks: Block[] = [
    { at: [mx, 0, mz], size: [newel * 2.4, top, newel * 2.4], sides: 8, color: SHADE },
  ];
  // The stair, a step for every sixteenth of a turn
  for (let k = 0; k < steps; k++) {
    const angle = stepAngle(door, k);
    const mid = (newel + shaft) / 2;
    blocks.push({
      at: [mx + Math.cos(angle) * mid, (k + 1) * rise - 0.6, mz + Math.sin(angle) * mid],
      size: [shaft - newel + 0.05, 0.6, 0.68],
      yaw: -angle,
      color: SHADE,
    });
  }
  // The shaft's wall: openings at the door and at each balcony
  for (let index = 0; index < MINARET.perTurn; index++) {
    const angle = door + index * TURN;
    const width = 2 * wall * Math.tan(TURN / 2) + 0.04;
    // Each opening is three pieces of wall wide, so it is easy to find and to pass
    const near = (at: number) => Math.abs(((index - at + MINARET.perTurn / 2) % MINARET.perTurn + MINARET.perTurn) % MINARET.perTurn - MINARET.perTurn / 2) <= 1;
    const gaps = MINARET.balconies.filter((height) => near(Math.round(height / rise) % MINARET.perTurn)).map((height): Span => [height, height + 2.2]);
    if (near(0)) gaps.unshift([0, 2.3]);
    let from = 0;
    for (const [g0, g1] of gaps.sort((a, b) => a[0] - b[0])) {
      if (g0 > from) blocks.push(ringPiece(mx, mz, angle, [shaft, wall], width, [from, g0], stone));
      from = g1;
    }
    blocks.push(ringPiece(mx, mz, angle, [shaft, wall], width, [from, top], stone));
  }
  // Balconies round it, and the open pavilion on top
  for (const height of [...MINARET.balconies, top]) {
    blocks.push(...ring(mx, mz, MINARET.perTurn, [wall, balcony], [height - 0.4, height], { color: SHADE }, () => false, door));
    blocks.push(...ring(mx, mz, MINARET.perTurn, [balcony - 0.2, balcony], [height, height + 1], { color: MARBLE }, () => false, door));
    blocks.push(...ring(mx, mz, MINARET.perTurn, [wall, balcony + 0.2], [height - 0.9, height - 0.4], { color: MARBLE, solid: false }, () => false, door));
  }
  for (let index = 0; index < 8; index++) {
    const angle = door + Math.PI / 8 + (index / 8) * Math.PI * 2;
    blocks.push({ at: [mx + Math.cos(angle) * 2.8, top + 1, mz + Math.sin(angle) * 2.8], size: [0.2, 2.2, 0.2], sides: 6, color: MARBLE, solid: false });
  }
  blocks.push(
    { at: [mx, top + 3.2, mz], size: [6.2, 0.3, 6.2], sides: 8, color: SHADE, solid: false },
    { at: [mx, top + 3.5, mz], size: [5, 2.4, 5], sides: 8, taper: 0.25, color: MARBLE, solid: false },
    { at: [mx, top + 5.7, mz], size: [0.18, 1.2, 0.18], sides: 6, color: PALETTE.gold, solid: false },
  );
  // Black bands of inlay between the storeys
  for (const height of [3.6, 10.8, 17.8]) blocks.push(...ring(mx, mz, MINARET.perTurn, [wall, wall + 0.03], [height, height + 0.25], { color: PALETTE.ink, solid: false }));
  return blocks;
}

export function minarets(): Block[] {
  return [-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => minaret(sx * MINARET.at, sz * MINARET.at)));
}

export function tomb(): { stone: Block[]; inside: Block[] } {
  return {
    stone: [...plinth(), ...storeys(), ...dome()],
    inside: [...stairs(), ...faces(), ...hall()],
  };
}

