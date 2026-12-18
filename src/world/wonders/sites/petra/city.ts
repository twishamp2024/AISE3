import type { Block } from '@/world/shared/Blocks';
import { column } from '../../build';
import { hollow, rect, type Rect, type Room } from '../../carve';
import {
  EAST_ROW, HEIGHTS, HIGH_STAIR, HOR, MONASTERY, MONASTERY_STAIR, ROYAL, STAIR_RISE, STAIR_TREAD, THEATRE, THEATRE_OUTER,
  theatreRowTop, URN, WEST_ROW,
} from './layout';
import {
  box, CREAM, crowSteps, framed, front, MAUVE, OCHRE, rockWithRooms, ROSE, ROSE_DEEP, ROSE_LIGHT, SHADOW, TERRACOTTA, type Frame,
} from './rock';

/*
 * The city beyond the Treasury: the tombs of the Street of Facades, with a
 * burial chamber, a banqueting hall and a tomb the Bdul lived in; the
 * theatre; the Royal Tombs, with the Urn Tomb's hall and the vaults under its
 * terrace; the stair to the High Place of Sacrifice and its altar; and the
 * stair to the Monastery and its hall.
 */

type Span = readonly [number, number];

/* The Street of Facades */

interface FacadeTomb {
  /** Where along the row its front's middle is. */
  z: number;
  width: number;
  height: number;
  door: { width: number; top: number };
  /** Rooms in the tomb's own frame: front at z = 0, rock behind. */
  rooms: { rect: Rect; y: Span }[];
  /** Furniture and finds in its own frame. */
  inside?: Block[];
}

const DOOR_DEPTH = (top: number) => [{ rect: rect([-0.8, 0.8], [0, 0.7]), y: [0.3, top] as Span }];

const WEST: FacadeTomb[] = [
  {
    // A family tomb: niches in its walls for the dead, and graves cut in its floor
    z: 36,
    width: 7,
    height: 10,
    door: { width: 1.8, top: 2.6 },
    rooms: [
      { rect: rect([-0.9, 0.9], [0, 1]), y: [0.3, 2.6] },
      { rect: rect([-3, 3], [1, 7]), y: [0.3, 3.4] },
      ...[rect([-2.4, -0.6], [7, 7.9]), rect([0.6, 2.4], [7, 7.9]), rect([-3.8, -3], [2, 4]), rect([-3.8, -3], [4.6, 6.6]), rect([3, 3.8], [2, 4]), rect([3, 3.8], [4.6, 6.6])].map((loculus) => ({ rect: loculus, y: [0.9, 1.7] as Span })),
      ...[rect([-1.8, -1], [3, 5.2]), rect([1, 1.8], [3, 5.2])].map((grave) => ({ rect: grave, y: [-0.05, 0.3] as Span })),
    ],
    inside: [rect([-1.8, -1], [3, 5.2]), rect([1, 1.8], [3, 5.2])].map((grave) => box(grave.x, [-0.05, -0.03], grave.z, { color: SHADOW, solid: false })),
  },
  { z: 43, width: 5, height: 8, door: { width: 1.6, top: 2.4 }, rooms: DOOR_DEPTH(2.4) },
  {
    // A tomb the Bdul made a home of, with rugs, a hearth and the soot of its fires
    z: 50,
    width: 8,
    height: 11,
    door: { width: 2, top: 2.8 },
    rooms: [
      { rect: rect([-1, 1], [0, 1]), y: [0.3, 2.8] },
      { rect: rect([-3.5, 3.5], [1, 7]), y: [0.3, 3.6] },
    ],
    inside: [
      box([-3.4, -1.3], [0, 1.2], [-0.7, -0.1], { color: ROSE_DEEP }),
      box([-3, 0.6], [0.3, 0.33], [3.6, 6.4], { color: '#9b3d35', solid: false }),
      box([-2.6, 0.2], [0.33, 0.34], [4, 6], { color: OCHRE, solid: false }),
      box([1.2, 3.2], [0.3, 0.33], [4.2, 6.6], { color: '#3f4f6e', solid: false }),
      ...[0, 1, 2, 3, 4, 5].map((k): Block => ({ at: [2 + Math.cos(k) * 0.45, 0.3, 2.4 + Math.sin(k) * 0.45], size: [0.22, 0.16, 0.22], color: ROSE_DEEP, solid: false })),
      box([1.7, 2.3], [0.3, 0.32], [2.1, 2.7], { color: SHADOW, solid: false }),
      box([0.6, 3.4], [3.55, 3.59], [1.2, 3.6], { color: SHADOW, solid: false }),
      { at: [-3.1, 0.3, 1.6], size: [0.5, 0.7, 0.5], sides: 7, taper: 0.6, color: TERRACOTTA, solid: false },
    ],
  },
  { z: 58, width: 5, height: 9, door: { width: 1.6, top: 2.4 }, rooms: DOOR_DEPTH(2.4) },
];

const EAST: FacadeTomb[] = [
  { z: 32, width: 6, height: 9, door: { width: 1.6, top: 2.4 }, rooms: DOOR_DEPTH(2.4) },
  {
    // A banqueting hall, its benches on three sides, where families ate in memory of the dead
    z: 44,
    width: 9,
    height: 12,
    door: { width: 2, top: 3 },
    rooms: [
      { rect: rect([-1, 1], [0, 1.2]), y: [0.3, 3] },
      { rect: rect([-4, 4], [1.2, 9.2]), y: [0.3, 4] },
    ],
    inside: [
      box([-4, -2.6], [0.3, 0.9], [1.6, 9.2], { color: ROSE }),
      box([2.6, 4], [0.3, 0.9], [1.6, 9.2], { color: ROSE }),
      box([-2.6, 2.6], [0.3, 0.9], [7.8, 9.2], { color: ROSE }),
    ],
  },
  { z: 56, width: 6, height: 10, door: { width: 1.6, top: 2.4 }, rooms: DOOR_DEPTH(2.4) },
];

function row(outline: Rect, faceX: number, quarter: number, tombs: FacadeTomb[]): Block[] {
  const rooms: Room[] = [];
  const blocks: Block[] = [];
  for (const tomb of tombs) {
    const frame = framed({ at: [faceX, 0, tomb.z], quarter });
    rooms.push(...tomb.rooms.map(({ rect: r, y }) => frame.room(r, y)));
    blocks.push(
      ...[
        ...front(tomb.width, tomb.height, tomb.door, ROSE_LIGHT, ROSE),
        ...crowSteps(tomb.width, tomb.height, ROSE_LIGHT),
        // Steps up to the threshold
        box([-tomb.door.width / 2 - 0.4, tomb.door.width / 2 + 0.4], [-0.2, 0.15], [-0.5, 0], { color: ROSE_LIGHT }),
        ...(tomb.inside ?? []),
      ].map(frame.block),
    );
  }
  return [...rockWithRooms(outline, rooms, [-1, 22]), ...blocks];
}

/* The theatre */

function theatre(): Block[] {
  const [cx, cz] = THEATRE.at;
  const blocks: Block[] = [];
  const ring = (r0: number, r1: number, y: Span, look: Pick<Block, 'color' | 'solid'>, from = Math.PI / 2, to = (3 * Math.PI) / 2, length = 2.4) => {
    const count = Math.ceil(((to - from) * r1) / length);
    const step = (to - from) / count;
    for (let j = 0; j < count; j++) {
      const angle = from + (j + 0.5) * step;
      const mid = (r0 + r1) / 2;
      blocks.push({
        at: [cx + Math.cos(angle) * mid, y[0], cz + Math.sin(angle) * mid],
        size: [2 * r1 * Math.sin(step / 2) * 1.04, y[1] - y[0], r1 - r0],
        yaw: -angle - Math.PI / 2,
        ...look,
      });
    }
  };
  for (let i = 0; i < THEATRE.rows; i++) {
    const r0 = THEATRE.orchestra + i * THEATRE.tread;
    const top = theatreRowTop(i);
    ring(r0, r0 + THEATRE.tread, [top - 1.2, top], { color: i % 2 ? ROSE : ROSE_LIGHT });
    // Half-steps in the aisles that divide the seats into wedges
    for (let k = 1; k <= 4; k++) {
      const angle = Math.PI / 2 + (k * Math.PI) / 5;
      ring(r0 + THEATRE.tread / 2, r0 + THEATRE.tread, [top - 0.4, top + THEATRE.rise / 2], { color: ROSE_DEEP }, angle - 0.45 / r0, angle + 0.45 / r0, 10);
      if (i === 0) ring(r0 - THEATRE.tread / 2, r0, [-0.2, THEATRE.rise / 2], { color: ROSE_DEEP }, angle - 0.45 / r0, angle + 0.45 / r0, 10);
    }
  }
  const top = theatreRowTop(THEATRE.rows - 1);
  ring(THEATRE_OUTER, THEATRE_OUTER + THEATRE.rim, [top - 0.5, top + 4], { color: ROSE_DEEP });
  // Tombs older than the theatre, sliced open when its seats were cut
  for (const k of [0.15, 0.32, 0.5, 0.68, 0.85]) {
    const angle = Math.PI / 2 + k * Math.PI;
    blocks.push({
      at: [cx + Math.cos(angle) * (THEATRE_OUTER + 0.04), top + 0.4, cz + Math.sin(angle) * (THEATRE_OUTER + 0.04)],
      size: [1.6, 2, 0.1],
      yaw: -angle - Math.PI / 2,
      color: SHADOW,
      solid: false,
    });
  }
  // The stage and, behind it, the wall of the stage building, rebuilt with three doors and two storeys of columns
  const stage = 1.2;
  const doors = [-6, 0, 6];
  blocks.push(
    box([cx + 6, cx + 10], [-0.2, stage], [cz - 14, cz + 14], { color: ROSE_LIGHT }),
    ...[0.3, 0.6, 0.9].map((y, k) => box([cx + 4.8 + k * 0.4, cx + 6], [-0.2, y], [cz - 1.5, cz + 1.5], { color: ROSE })),
    ...hollow(
      rect([cx + 10, cx + 11], [cz - 14, cz + 14]),
      doors.map((dz): Room => ({ rect: rect([cx + 10, cx + 11], [cz + dz - (dz ? 0.8 : 1.2), cz + dz + (dz ? 0.8 : 1.2)]), y: [stage, stage + 3] })),
      [-0.2, 11],
      { color: ROSE_LIGHT },
    ),
    ...doors.flatMap((dz) => [0.8, 0.4].map((y, k) => box([cx + 11 + k * 0.5, cx + 11.5 + k * 0.5], [-0.2, y], [cz + dz - 1.2, cz + dz + 1.2], { color: ROSE }))),
    box([cx + 9.2, cx + 10], [5.8, 6.4], [cz - 14, cz + 14], { color: ROSE, solid: false }),
  );
  for (const dz of [-12, -9, -3, 3, 9, 12]) {
    blocks.push(
      ...column({ at: [cx + 9.5, stage, cz + dz], height: 4.6, width: 0.6, color: CREAM, solid: false }),
      ...column({ at: [cx + 9.5, 6.4, cz + dz], height: 4, width: 0.5, color: CREAM, solid: false }),
    );
  }
  return blocks;
}

/* The Royal Tombs */

function urnTomb(): Block[] {
  const t = URN;
  const face = ROYAL.x[0];
  const blocks: Block[] = [
    ...rockWithRooms(
      rect(ROYAL.x, [86, 112]),
      [
        { rect: t.door, y: [t.top, 10.5] },
        { rect: t.hall, y: [t.top, 13] },
        { rect: t.apse, y: [t.top, 11] },
        ...t.loculi.map((loculus): Room => ({ rect: loculus, y: [t.top, 10] })),
      ],
      [-1, 26],
    ),
    // The terrace, built over two storeys of vaults; the lower ones can be walked into
    ...rockWithRooms(t.terrace, [...t.vaults, ...t.vaultDoors].map((r): Room => ({ rect: r, y: [0, t.vaultTop] })), [-0.5, t.top]).map((b) => ({ ...b, color: ROSE_LIGHT })),
    ...t.vaults.map((vault) => box([t.terrace.x[0] - 0.05, t.terrace.x[0]], [3.8, 5.4], [vault.z[0] + 0.8, vault.z[1] - 0.8], { color: ROSE_DEEP, solid: false })),
    ...[0, 1, 2, 3, 4].map((k) => box([t.terrace.x[0] - 0.08, t.terrace.x[0]], [3.4, 3.6], [t.terrace.z[0] + 1 + k * 4, t.terrace.z[0] + 3 + k * 4], { color: ROSE, solid: false })),
    // The Byzantine bishop's inscription, painted on the hall's wall
    box([124, 128], [9.2, 9.9], [t.hall.z[0], t.hall.z[0] + 0.03], { color: '#7c2a24', solid: false }),
    // The apse cut when the tomb became a church, and a step for its altar
    box(t.apse.x, [t.top, t.top + 0.3], t.apse.z, { color: CREAM }),
  ];
  for (let k = 0; k < t.stair.steps; k++) {
    const x = t.stair.x + k * t.stair.tread;
    blocks.push(box([x, x + t.stair.tread], [-0.5, (t.top * (k + 1)) / t.stair.steps], t.stair.z, { color: k % 2 ? ROSE_LIGHT : CREAM }));
  }
  for (let x = 108; x < t.terrace.x[1]; x += 2.5) blocks.push(...column({ at: [x, t.top, t.terrace.z[1] - 1.2], height: 4, width: 0.8, color: ROSE_LIGHT }));
  // The front: four half-columns, the openings of three small tombs, the pediment and the urn
  for (const z of [92, 96.5, 103.5, 108]) blocks.push(box([face - 0.6, face], [t.top, 18], [z - 0.45, z + 0.45], { color: ROSE_LIGHT, solid: false }));
  blocks.push(
    box([face - 0.8, face], [18, 19], [88, 112], { color: ROSE, solid: false }),
    box([face - 0.6, face], [19, 20.4], [89, 111], { color: ROSE_LIGHT, solid: false }),
    ...[0, 1, 2, 3].map((k) => box([face - 0.5, face], [20.4 + k * 0.6, 21 + k * 0.6], [90 + k * 2.2, 110 - k * 2.2], { color: k % 2 ? ROSE : ROSE_LIGHT, solid: false })),
    { at: [face - 0.4, 22.8, 100], size: [1, 2, 1], sides: 8, taper: 0.6, color: ROSE_LIGHT, solid: false },
    ...[94.3, 100, 105.7].map((z) => box([face - 0.05, face], [14, 16], [z - 0.6, z + 0.6], { color: SHADOW, solid: false })),
    box([face - 0.2, face], [14.4, 15.4], [99.7, 100.3], { color: CREAM, solid: false }),
  );
  return blocks;
}

/** A royal tomb with only its door cut: its front in its own frame. */
function royalFront(z: Span, decor: (width: number) => Block[]): Block[] {
  const middle = (z[0] + z[1]) / 2;
  const frame = framed({ at: [ROYAL.x[0], 0, middle], quarter: 1 });
  return [
    ...rockWithRooms(rect(ROYAL.x, z), [frame.room(rect([-1, 1], [0, 1.2]), [0, 3.4])], [-1, 24]),
    ...decor(z[1] - z[0] - 2).map(frame.block),
  ];
}

function royalTombs(): Block[] {
  // The Silk Tomb, named for the ribbons of colour in its stone
  const silk = royalFront([112, 128], (width) => [
    ...Array.from({ length: 11 }, (_, k) => box([-width / 2, width / 2], [k * 1.5, k * 1.5 + 1.5], [-0.06, 0], { color: [ROSE_LIGHT, OCHRE, MAUVE, CREAM, ROSE][k % 5], solid: false })),
    ...front(width, 17, { width: 2, top: 3.4 }, ROSE_LIGHT, ROSE),
    ...crowSteps(width, 17, ROSE_LIGHT),
  ]);
  // The Corinthian Tomb, a storey of columns under a broken pediment and a tholos, after the Treasury
  const corinthian = royalFront([128, 146], (width) => [
    ...front(width, 10, { width: 2, top: 3.4 }, ROSE_LIGHT, ROSE),
    ...[-6, -3.6, 3.6, 6].flatMap((x) => column({ at: [x, 0, -0.5], height: 9, width: 0.7, color: ROSE_LIGHT, solid: false })),
    ...column({ at: [-1.6, 0, -0.5], height: 9, width: 0.7, color: ROSE_LIGHT, solid: false }),
    ...column({ at: [1.6, 0, -0.5], height: 9, width: 0.7, color: ROSE_LIGHT, solid: false }),
    { at: [0, 10, -1.2], size: [3.4, 6, 3.4], sides: 10, color: ROSE, solid: false },
    { at: [0, 16, -1.2], size: [3.8, 1.4, 3.8], sides: 10, taper: 0.2, color: ROSE_LIGHT, solid: false },
    ...[-1, 1].map((side) => box(side < 0 ? [-width / 2, -2.5] : [2.5, width / 2], [10, 15], [-0.3, 0], { color: ROSE_LIGHT, solid: false })),
  ]);
  // The Palace Tomb, three storeys high, its top storey built of blocks where the cliff ran out
  const palace = royalFront([146, 170], (width) => [
    ...front(width, 9, { width: 2, top: 3.4 }, ROSE_LIGHT, ROSE),
    ...[-7, 7].map((x) => box([x - 1, x + 1], [0.3, 3.4], [-0.1, 0], { color: SHADOW, solid: false })),
    ...[-9, -4.2, 4.2, 9].map((x) => box([x - 0.6, x + 0.6], [4.6, 5.8], [-0.1, 0], { color: SHADOW, solid: false })),
    ...Array.from({ length: 12 }, (_, k) => box([-width / 2 + 0.6 + k * ((width - 1.2) / 11) - 0.3, -width / 2 + 0.6 + k * ((width - 1.2) / 11) + 0.3], [9, 15], [-0.3, 0], { color: ROSE_LIGHT, solid: false })),
    box([-width / 2, width / 2], [15, 15.6], [-0.5, 0], { color: ROSE, solid: false }),
    ...Array.from({ length: 18 }, (_, k) => box([-width / 2 + 0.4 + k * ((width - 0.8) / 17) - 0.2, -width / 2 + 0.4 + k * ((width - 0.8) / 17) + 0.2], [15.6, 20], [-0.3, 0], { color: CREAM, solid: false })),
    ...Array.from({ length: 6 }, (_, k) => box([-width / 2 + k * (width / 6), -width / 2 + (k + 1) * (width / 6) - 0.05], [20, 21.6], [-0.4, 0.4], { color: k % 2 ? CREAM : ROSE_LIGHT, solid: false })),
  ]);
  return [...urnTomb(), ...silk, ...corinthian, ...palace];
}

/* The heights */

/** A straight stair of the standard rise and tread, along x or z, with a landing at the top. */
function flight(start: number, direction: 1 | -1, axis: 'x' | 'z', across: Span, steps: number): Block[] {
  const blocks: Block[] = [];
  const at = (k: number): Span => {
    const a = start + direction * k * STAIR_TREAD;
    const b = start + direction * (k + 1) * STAIR_TREAD;
    return [Math.min(a, b), Math.max(a, b)];
  };
  for (let k = 0; k <= steps; k++) {
    const top = Math.min(HEIGHTS, STAIR_RISE * (k + 1));
    const ends = k < steps ? at(k) : [...at(k), ...at(k + 2)];
    const along: Span = [Math.min(...ends), Math.max(...ends)];
    const look = { color: k % 2 ? ROSE : ROSE_LIGHT };
    blocks.push(axis === 'x' ? box(along, [top - 1.6, top], across, look) : box(across, [top - 1.6, top], along, look));
  }
  return blocks;
}

function highPlace(): Block[] {
  const y = HEIGHTS;
  const court = rect([36, 52], [-73, -63]);
  const blocks: Block[] = [
    ...flight(HIGH_STAIR.from, -1, 'z', HIGH_STAIR.x, HIGH_STAIR.steps),
    // The court, its rim cut a little proud of the levelled summit
    box([court.x[0] - 0.6, court.x[1] + 0.6], [y, y + 0.3], [court.z[0] - 0.6, court.z[0]], { color: ROSE_LIGHT }),
    box([court.x[0] - 0.6, court.x[1] + 0.6], [y, y + 0.3], [court.z[1], court.z[1] + 0.6], { color: ROSE_LIGHT }),
    box([court.x[0] - 0.6, court.x[0]], [y, y + 0.3], court.z, { color: ROSE_LIGHT }),
    box([court.x[1], court.x[1] + 0.6], [y, y + 0.3], court.z, { color: ROSE_LIGHT }),
    box([43, 45], [y, y + 0.2], [-69, -67], { color: ROSE }),
    // The altar, with its steps on the east side, and the round basin beside it
    box([36.6, 39.6], [y, y + 1.2], [-70, -66], { color: ROSE_LIGHT }),
    box([39.6, 40.2], [y, y + 0.8], [-69, -67], { color: ROSE }),
    box([40.2, 40.8], [y, y + 0.4], [-69, -67], { color: ROSE }),
    { at: [38.1, y, -71.6], size: [1.6, 0.9, 1.6], sides: 12, color: ROSE },
    { at: [38.1, y + 0.9, -71.6], size: [1.1, 0.02, 1.1], sides: 12, color: SHADOW, solid: false },
    // The two obelisks, left standing when the hilltop around them was cut away
    ...[[32.5, -80.5], [39.5, -82.5]].flatMap(([x, z]): Block[] => [
      { at: [x, y, z], size: [2, 0.6, 2], color: ROSE_DEEP },
      { at: [x, y + 0.6, z], size: [1.4, 6.4, 1.4], taper: 0.35, color: ROSE, wear: 0.05 },
    ]),
  ];
  // Aaron's shrine, white on the summit of Jabal Harun
  const [hx, hz] = HOR.at;
  const summit = HEIGHTS + HOR.height;
  blocks.push(
    { at: [hx, summit - 1, hz], size: [5, 4, 5], color: '#f4efe6', solid: false },
    { at: [hx, summit + 3, hz], size: [3.4, 1.8, 3.4], sides: 10, taper: 0.4, color: '#f4efe6', solid: false },
  );
  return blocks;
}

function monastery(): Block[] {
  const m = MONASTERY;
  const frame: Frame = { at: [m.front[0], HEIGHTS, m.front[1]], quarter: 3 };
  const f = framed(frame);
  const rooms: Room[] = [
    f.room(m.door, [m.floor, 7]),
    f.room(m.hall, [m.floor, 10]),
    f.room(m.niche, [m.nicheFloor, 7.5]),
    f.room(rect([-4.4, 4.4], [0, 3]), [13.2, 24]),
  ];
  const local: Block[] = [
    // Steps up to the door, and up into the niche
    ...[0.3, 0.6, 0.9, 1.2].map((top, k) => box([-4, 4], [-0.5, top], [-1.6 + k * 0.4, -1.2 + k * 0.4], { color: ROSE_LIGHT })),
    ...[1.5, 1.8, 2.1, 2.4].map((top, k) => box([-2.5, 2.5], [0, top], [11 + k * 0.4, 11.4 + k * 0.4], { color: ROSE_LIGHT })),
    box([-0.8, 0.8], [m.nicheFloor, m.nicheFloor + 1], [14.2, 15], { color: CREAM }),
    // The lower storey: half-columns, an entablature, the door's frame and the niches between
    ...[-12.2, -9, -5.6, -3, 3, 5.6, 9, 12.2].map((x) => box([x - 0.5, x + 0.5], [0, 12], [-0.6, 0], { color: ROSE_LIGHT, solid: false })),
    box([-13, 13], [12, 13.2], [-0.9, 0], { color: ROSE, solid: false }),
    box([-2.4, 2.4], [7, 7.6], [-0.3, 0], { color: ROSE, solid: false }),
    ...[-7.3, 7.3].map((x) => box([x - 1, x + 1], [3, 7.4], [-0.08, 0], { color: SHADOW, solid: false })),
    // The upper storey: the tholos in its recess, its conical roof and urn, and broken pediments either side
    { at: [0, 13.2, 1.4], size: [5.2, 8.8, 5.2], sides: 12, color: ROSE, solid: false },
    { at: [0, 22, 1.4], size: [5.6, 2.6, 5.6], sides: 12, taper: 0.15, color: ROSE_LIGHT, solid: false },
    { at: [0, 24.6, 1.4], size: [1.6, 2.6, 1.6], sides: 8, taper: 0.5, color: ROSE_LIGHT, solid: false },
    ...[-1, 1].flatMap((side) => [
      ...[5.4, 8, 10.6, 12.6].map((x) => box([side * x - 0.4, side * x + 0.4], [13.2, 21.5], [-0.6, 0], { color: ROSE_LIGHT, solid: false })),
      box(side < 0 ? [-13, -5] : [5, 13], [21.5, 22.3], [-0.8, 0], { color: ROSE, solid: false }),
      ...[0, 1, 2].map((k) => box(side < 0 ? [-13 + k * 1.2, -8.6 - k * 0.2] : [8.6 + k * 0.2, 13 - k * 1.2], [22.3 + k * 0.6, 22.9 + k * 0.6], [-0.6, 0], { color: k % 2 ? ROSE : ROSE_LIGHT, solid: false })),
    ]),
  ];
  return [
    ...rockWithRooms(f.rect(rect([-m.width / 2, m.width / 2], [0, m.depth])), rooms, [HEIGHTS - 1, HEIGHTS + m.height]),
    ...local.map(f.block),
    ...flight(MONASTERY_STAIR.from, -1, 'x', MONASTERY_STAIR.z, MONASTERY_STAIR.steps),
  ];
}

export function city(): Block[] {
  return [
    ...row(WEST_ROW, WEST_ROW.x[1], 3, WEST),
    ...row(EAST_ROW, EAST_ROW.x[0], 1, EAST),
    ...theatre(),
    ...royalTombs(),
    ...highPlace(),
    ...monastery(),
  ];
}
