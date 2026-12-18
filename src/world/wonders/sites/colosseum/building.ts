import type { FacetColor } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import type { Block } from '@/world/shared/Blocks';
import {
  A1, A2, across, arc, ARCHES, archAngle, archBroken, archSpan, ATTIC_TOP, bayKind, BOXES, CORRIDOR_2, FILL, FLIGHTS, GATES,
  IMUM, L0, L1, L2, L3, LEDGE, middleOf, PASSAGE_CEILING, PIT, PODIUM, PODIUM_TOP, PRAECINCTIO_1, PRAECINCTIO_2, PRIMUM,
  ring, rowsOf, SEAT_BAYS, seatAngle, seatSpan, SLAB, SUMMUM, UNDER_PODIUM, VOMITORIUM_1, VOMITORIUM_2, W0, W1, WALL_2, wellOf,
  type Rows, type Span,
} from './layout';

/*
 * The amphitheatre's stone: the outer arcade, the two vaulted corridors behind
 * it on each storey, the stairs between the storeys, and the seating, with the
 * passages through it to the gates, the boxes and the seats.
 */

const TRAVERTINE = PALETTE.travertine;
const SHADE = PALETTE.travertineShade;
const MARBLE = PALETTE.marble;
/** The vaults and walls inside are brick and tufa, faced in travertine only outside. */
const brick: FacetColor = ({ normal, center }) =>
  normal.y > 0.6 ? SHADE : Math.round(center.y * 1.5) % 2 ? PALETTE.romanBrick : PALETTE.romanBrickShade;
const floor: FacetColor = ({ normal }) => (normal.y > 0.6 ? SHADE : PALETTE.romanBrickShade);
const seat: FacetColor = ({ normal, center }) =>
  normal.y > 0.6 ? (Math.round(center.y * 3.4) % 2 ? MARBLE : PALETTE.marbleShade) : TRAVERTINE;

/** How each storey of an arcade is opened: arch, then the wall over it, with a parapet on the upper storeys. */
const STOREYS = [
  { floor: L0, arch: [L0, 4.6] as Span, sill: 0 },
  { floor: L1, arch: [L1, 10.2] as Span, sill: 1.1 },
  { floor: L2, arch: [L2, 15.7] as Span, sill: 1.1 },
];
const PARAPET = 1.1;
const SILL = 0.06;

/** Whether the pier at the end of arch bay `i` stands to full height: if either bay beside it is whole. */
const pierWhole = (i: number) => !archBroken(i) || !archBroken(i + 1);

/** The outer wall: three storeys of arches between half-columns, under a solid attic, broken on the south. */
function outerWall(): Block[] {
  const blocks: Block[] = [];
  for (let i = 0; i < ARCHES; i++) {
    const span = archSpan(i);
    const [, a1] = span;
    const broken = archBroken(i);
    const stub = 1.6 + hashPoint(i, 0, 3, 11) * 3.6;
    blocks.push(
      across(a1, 1.1, W0, [-SLAB, pierWhole(i) ? ATTIC_TOP : stub], { color: TRAVERTINE }),
      // A threshold a little above the ground, so the paving outside never meets the floor inside
      arc(span, W0, [-SLAB, SILL], { color: SHADE }),
    );
    if (broken) {
      if (hashPoint(i, 1, 0, 12) > 0.55) blocks.push(arc(span, W0, [-SLAB, 0.4 + hashPoint(i, 2, 0, 13)], { color: SHADE, wear: 0.15 }));
      continue;
    }
    for (const [storey, { arch, sill }] of STOREYS.entries()) {
      const next = storey < 2 ? STOREYS[storey + 1].floor : L3;
      if (sill) blocks.push(arc(span, W0, [arch[0], arch[0] + sill], { color: TRAVERTINE }));
      blocks.push(arc(span, W0, [arch[1], next], { color: TRAVERTINE }));
      // Half-columns: Doric, then Ionic, then Corinthian, here alike
      const [cx, cz] = ring(a1, -0.2);
      blocks.push({ at: [cx, arch[0], cz], size: [0.55, next - arch[0] - 0.4, 0.55], sides: 8, color: SHADE, solid: false });
      blocks.push(arc(span, [-0.25, 0], [next - 0.4, next], { color: SHADE, solid: false }));
    }
    blocks.push(arc(span, W0, [L3, ATTIC_TOP], { color: TRAVERTINE }));
    // The attic: pilasters, a window in every other bay, the corbels that held the awning's masts, and the masts
    const [px, pz] = ring(a1, -0.12);
    blocks.push({ at: [px, L3, pz], size: [0.45, ATTIC_TOP - L3, 0.45], yaw: -a1, color: SHADE, solid: false });
    if (i % 2 === 0) blocks.push(across(archAngle(i), 0.9, [-0.03, 0.02], [L3 + 2.4, L3 + 3.6], { color: PALETTE.ink, solid: false }));
    for (const k of [-1, 0, 1]) {
      blocks.push(across(archAngle(i + k / 3), 0.3, [-0.35, 0], [L3 + 4.6, L3 + 4.9], { color: SHADE, solid: false }));
    }
    const [mx, mz] = ring(archAngle(i), 0.4);
    blocks.push({ at: [mx, ATTIC_TOP, mz], size: [0.16, 3.2, 0.16], color: PALETTE.woodDark, solid: false });
    // Numbers over the ground-floor arches, from I to LXXVI; the four on the axes had none
    if (i % 20 !== 0) {
      const ticks = 1 + (i % 4);
      for (let t = 0; t < ticks; t++) {
        blocks.push(across(archAngle(i) + (t - (ticks - 1) / 2) * 0.004, 0.08, [-0.03, 0.01], [4.7, 5.15], { color: PALETTE.ink, solid: false }));
      }
    }
  }
  // The buttresses that shore up the ends of the surviving outer ring: Stern's to the east (1806)
  // and Valadier's to the west (1820s)
  for (const end of [3.5, 36.5]) {
    const angle = archAngle(end) + (end < 10 ? 1 : -1) * 0.02;
    for (const [k, [height, depth]] of [[ATTIC_TOP - 2, 1.6], [15, 3.2], [8, 4.8]].entries()) {
      blocks.push(across(angle + (end < 10 ? 1 : -1) * k * 0.016, 2.4, [-depth + 1.2, 1.2], [-SLAB, height], { color: k ? PALETTE.romanBrick : TRAVERTINE }));
    }
  }
  return blocks;
}

/** The inner arcade, between the two ring corridors, and the floors of both corridors on every storey. */
function corridors(): Block[] {
  const blocks: Block[] = [];
  const wells = new Map(FLIGHTS.map((flight) => [flight.id, new Set(wellOf(flight))]));
  for (let i = 0; i < ARCHES; i++) {
    const span = archSpan(i);
    const broken = archBroken(i);
    blocks.push(
      across(span[1], 1.0, W1, [-SLAB, L3], { color: brick }),
      arc(span, W1, [-SLAB, L0], { color: floor }),
      arc(span, W1, [4.6, L1], { color: brick }),
      arc(span, W1, [10.2, L2], { color: brick }),
      // Both corridors' floors on the ground, and the second's on the storeys above
      arc(span, A1, [-SLAB, L0], { color: floor }),
      arc(span, A2, [-SLAB, L0], { color: floor }),
      arc(span, A2, [L1 - SLAB, L1], { color: floor }),
      arc(span, A2, [L2 - SLAB, L2], { color: floor }),
    );
    // A parapet in the inner arches wherever there is no floor beyond: over the broken south and the stairwells
    if (broken || wells.get('up-1')!.has(i)) blocks.push(arc(span, W1, [L1, L1 + PARAPET], { color: brick }));
    if (broken) {
      // Where the outer ring has gone, the inner arcade is the outside wall, standing to the third storey
      blocks.push(arc(span, [W1[0], WALL_2[1]], [L2, L3], { color: brick }), arc(span, [W1[0] - 0.2, WALL_2[1]], [L3, L3 + 0.5], { color: SHADE, wear: 0.1 }));
      continue;
    }
    if (!wells.get('up-1')!.has(i)) blocks.push(arc(span, A1, [L1 - SLAB, L1], { color: floor }));
    if (!wells.get('up-2')!.has(i)) blocks.push(arc(span, A1, [L2 - SLAB, L2], { color: floor }));
    // The gallery floor at the top, with the third flight's stairwell in its outer half
    if (!wells.get('up-3')!.has(i)) blocks.push(arc(span, [A1[0], 3.0], [L3 - SLAB, L3], { color: floor }));
    blocks.push(arc(span, [3.0, CORRIDOR_2[1]], [L3 - SLAB, L3], { color: floor }));
    // The wall behind the top seats, standing above the gallery floor as its parapet
    const vom = bayKind(Math.round(i / 2)) === 'vomitorium-2' && i % 2 === 0;
    blocks.push(arc(span, WALL_2, [vom ? VOMITORIUM_2.ceiling : L2, L3 + PARAPET], { color: brick }));
    // The colonnade along the gallery, and its roof
    const [cx, cz] = ring(span[1], 4.6);
    blocks.push(
      { at: [cx, L3, cz], size: [0.5, 4.5, 0.5], sides: 8, color: MARBLE },
      arc(span, [W0[1], CORRIDOR_2[1] + 0.4], [L3 + 4.5, L3 + 5], { color: PALETTE.terracotta, solid: false }),
      // Wooden benches for the women and the poor, at the very top
      arc(span, [3.3, 3.7], [L3, L3 + 0.4], { color: PALETTE.wood, solid: false }),
      arc(span, [2.0, 2.4], [L3, L3 + 0.4], { color: PALETTE.wood, solid: false }),
    );
  }
  // Walls across the corridors where they reach the broken south side
  for (const end of [3.5, 36.5]) {
    const angle = archAngle(end) + (end < 10 ? 1 : -1) * 0.006;
    blocks.push(
      across(angle, 0.5, A1, [L1, L2 - SLAB], { color: brick }),
      across(angle, 0.5, CORRIDOR_2, [L2, L3 - SLAB], { color: brick }),
      across(angle, 0.5, CORRIDOR_2, [L3, L3 + PARAPET], { color: brick }),
    );
  }
  return blocks;
}

/** The stairs between storeys, each in its stairwell with a parapet round the open sides. */
function flights(): Block[] {
  const blocks: Block[] = [];
  for (const flight of FLIGHTS) {
    const { from, to, d, y: [y0, y1], steps } = flight;
    for (let k = 0; k < steps; k++) {
      const a0 = archAngle(from + ((to - from) * k) / steps);
      const a1 = archAngle(from + ((to - from) * (k + 1)) / steps);
      blocks.push(arc([a0, a1], d, [y0 - SLAB, y0 + ((y1 - y0) * (k + 1)) / steps], { color: floor }));
    }
    // Across the corridor above, at the stairwell's lower end
    const width: Span = flight.id === 'up-3' ? [A1[0], 3.0] : A1;
    blocks.push(across(archAngle(from) - 0.004, 0.3, width, [y1, y1 + PARAPET], { color: brick }));
    // Along its inner side, where the floor above goes on beside it
    if (flight.id === 'up-2') blocks.push(arc([archAngle(from), archAngle(to)], [3.8, 4.0], [y1 - SLAB, y1 + PARAPET], { color: brick }));
    if (flight.id === 'up-3') blocks.push(arc([archAngle(from), archAngle(to)], [3.0, 3.2], [y1, y1 + PARAPET], { color: brick }));
  }
  return blocks;
}

/** Splits a seat bay into its two sides and the middle, where a passage runs. */
const thirds = (j: number): { side: Span[]; middle: Span } => {
  const [a0, a1] = seatSpan(j);
  const middle = middleOf(j);
  return { side: [[a0, middle[0]], [middle[1], a1]], middle };
};

/** Rows of seats over one angular span, standing on `base`, cut open or roofed over a passage. */
function rowsOver(span: Span, rows: Rows, base: (d: Span, top: number) => Span[] | Span): Block[] {
  return rowsOf(rows).flatMap(({ d, top }) => {
    const parts = base(d, top);
    const list = (typeof parts[0] === 'number' ? [parts as Span] : (parts as Span[])).filter(([y0, y1]) => y1 - y0 > 0.05);
    return list.map((y) => arc(span, d, y, { color: seat }));
  });
}

/** Everything inward of the second corridor in one seat bay: the seating, and any passage through it. */
function seatBay(j: number): Block[] {
  const kind = bayKind(j);
  const whole = seatSpan(j);
  const blocks: Block[] = [];
  const solid = (span: Span, d: Span, y: Span, color: FacetColor = brick) => blocks.push(arc(span, d, y, { color }));
  const summum = (span: Span) => blocks.push(...rowsOver(span, SUMMUM, (_, top) => [L2, top]));
  // The parapet at the arena's edge, all round
  blocks.push(arc(whole, [PODIUM[1] - 0.3, PODIUM[1]], [PODIUM_TOP, PODIUM_TOP + 0.95], { color: MARBLE }));

  if (kind === 'gate' || kind === 'box') {
    const box = kind === 'box';
    // The passage from the second corridor, its ceiling, and the seats above it
    solid(whole, FILL, [-SLAB, L0], floor);
    solid(whole, FILL, [PASSAGE_CEILING, L2]);
    solid(whole, PRAECINCTIO_2, [PASSAGE_CEILING, L2]);
    summum(whole);
    if (!box) {
      solid(whole, [FILL[1], PODIUM[1]], [-SLAB, L0], floor);
      blocks.push(...rowsOver(whole, IMUM, (_, top) => [PASSAGE_CEILING, top]));
      solid(whole, PRAECINCTIO_1, [UNDER_PODIUM, L1], seat);
      blocks.push(...rowsOver(whole, PRIMUM, (_, top) => [UNDER_PODIUM, top]));
      solid(whole, PODIUM, [UNDER_PODIUM, PODIUM_TOP], seat);
      // The eastern gate stands over the gladiators' tunnel, so the ledge below it is only a floor
      solid(whole, LEDGE, [j === GATES.libitinensis ? -SLAB : PIT - SLAB, 0.02], floor);
      return blocks;
    }
    // A box: up a stair from the passage to a platform on the podium, roofed at the walkway above
    const stairFrom = 17.0;
    solid(whole, [FILL[1], stairFrom], [-SLAB, L0], floor);
    blocks.push(...rowsOver(whole, IMUM, ([d0], top) => (d0 >= stairFrom - 0.01 ? [L1 - 0.4, top] : [PASSAGE_CEILING, top])));
    const steps = Math.round((PODIUM_TOP - L0) / 0.25);
    const tread = (PODIUM[0] - stairFrom) / steps;
    for (let k = 0; k < steps; k++) solid(whole, [stairFrom + tread * k, stairFrom + tread * (k + 1)], [-SLAB, 0.25 * (k + 1)], seat);
    solid(whole, PODIUM, [-SLAB, PODIUM_TOP], seat);
    solid(whole, [PRAECINCTIO_1[0], 25.0], [L1 - 0.4, L1], floor);
    solid(whole, [24.6, 25.0], [L1, L1 + PARAPET], MARBLE);
    solid(whole, LEDGE, [PIT - SLAB, 0.02], floor);
    if (j === BOXES.pulvinar) {
      // The emperor's box is closed at the sides; the magistrates' box opposite is open to the podium
      for (const edge of whole) blocks.push(across(edge, 0.4, [23.3, PODIUM[1]], [PODIUM_TOP, L1 - 0.4], { color: MARBLE }));
    }
    return blocks;
  }

  const { side, middle } = thirds(j);
  const plain = kind === 'plain' ? [whole] : side;
  for (const span of plain) {
    solid(span, FILL, [-SLAB, L2]);
    solid(span, PRAECINCTIO_2, [-SLAB, L2], seat);
    blocks.push(...rowsOver(span, IMUM, (_, top) => [-SLAB, top]));
    solid(span, PRAECINCTIO_1, [-SLAB, L1], seat);
    blocks.push(...rowsOver(span, PRIMUM, (_, top) => [-SLAB, top]));
    solid(span, PODIUM, [-SLAB, PODIUM_TOP], seat);
    summum(span);
  }
  if (kind === 'plain') {
    solid(whole, LEDGE, [PIT - SLAB, 0.02], floor);
    return blocks;
  }
  solid(whole, LEDGE, [PIT - SLAB, 0.02], floor);
  // The middle of the bay, with a passage at the second storey or the third
  const roofed = (floor: number, ceiling: number) => (_: Span, top: number): Span[] =>
    top - ceiling >= 0.25 ? [[-SLAB, floor], [ceiling, top]] : [[-SLAB, floor]];
  if (kind === 'vomitorium-1') {
    const { floor: f, ceiling } = VOMITORIUM_1;
    solid(middle, FILL, [-SLAB, f]);
    solid(middle, FILL, [ceiling, L2]);
    solid(middle, PRAECINCTIO_2, [-SLAB, f]);
    solid(middle, PRAECINCTIO_2, [ceiling, L2], seat);
    blocks.push(...rowsOver(middle, IMUM, roofed(f, ceiling)));
    summum(middle);
  } else {
    const { ceiling } = VOMITORIUM_2;
    solid(middle, FILL, [-SLAB, L2]);
    solid(middle, PRAECINCTIO_2, [-SLAB, L2], seat);
    blocks.push(...rowsOver(middle, IMUM, (_, top) => [-SLAB, top]));
    blocks.push(...rowsOver(middle, SUMMUM, (_, top) => (top - ceiling >= 0.25 ? [ceiling, top] : [L2, L2])));
  }
  solid(middle, PRAECINCTIO_1, [-SLAB, L1], seat);
  blocks.push(...rowsOver(middle, PRIMUM, (_, top) => [-SLAB, top]));
  solid(middle, PODIUM, [-SLAB, PODIUM_TOP], seat);
  return blocks;
}

/** Stucco panels along the Passage of Commodus: hunting scenes and figures, worn. */
function stucco(): Block[] {
  const blocks: Block[] = [];
  for (const edge of seatSpan(BOXES.pulvinar)) {
    for (let d = 8.8; d < 16.6; d += 1.3) {
      blocks.push(across(edge + (edge > seatAngle(BOXES.pulvinar) ? -0.004 : 0.004), 0.06, [d, d + 1.0], [1.0, 3.6], { color: PALETTE.limewash, solid: false }));
      blocks.push(across(edge + (edge > seatAngle(BOXES.pulvinar) ? -0.005 : 0.005), 0.04, [d + 0.2, d + 0.8], [1.8, 2.6], { color: PALETTE.skyMiddle, solid: false }));
    }
  }
  return blocks;
}

export function building(): { outer: Block[]; inner: Block[]; seats: Block[] } {
  return {
    outer: outerWall(),
    inner: [...corridors(), ...flights(), ...stucco()],
    seats: Array.from({ length: SEAT_BAYS }, (_, j) => seatBay(j)).flat(),
  };
}
