import type { Block } from '@/world/shared/Blocks';
import { gable, stairs } from '../../build';
import { carve, hollow, rect, type Rect, type Room, type Span } from '../../carve';
import {
  BRICK, BRICK_SHADE, box, DARK, GRANITE, GRANITE_SHADE, PALE, RED, slab, TILE, TIMBER, TIMBER_DARK,
} from './forms';
import { BARRACKS, BEACON, FORT, NORTH_HALL, SOUTH_HALL, VAULT_HEIGHT, VAULTS, WALL } from './layout';

/*
 * The pass fort that closes the valley: a ring of thick walls with a vaulted
 * gate passage south towards home and north towards the steppe, a hall on top
 * of each gate, ramps up the inside of the side walls, barracks in the
 * courtyard and vaults in the north wall. And the beacon tower on its knoll.
 */

const { outline, court, top, stone, gate, ramp, landing, hall } = FORT;

/** The gate passages and vaults cut through the walls. */
const PASSAGES: Room[] = [
  { rect: rect([-gate.half, gate.half], [outline.z[0] - 0.1, court.z[0] + 0.1]), y: [0, gate.height] },
  { rect: rect([-gate.half, gate.half], [court.z[1] - 0.1, outline.z[1] + 0.1]), y: [0, gate.height] },
  ...VAULTS.map((vault) => ({ rect: rect(vault.x, [vault.z[0] - 0.1, vault.z[1]]), y: [0, VAULT_HEIGHT] as Span })),
];

function walls(): Block[] {
  const ring: Room[] = [{ rect: court, y: [-1, top] }, ...PASSAGES];
  const blocks: Block[] = [
    ...hollow(outline, ring, [-0.6, stone], { color: GRANITE, wear: 0.03 }),
    ...hollow(outline, ring, [stone, top], { color: BRICK, wear: 0.02 }),
  ];
  // The corbelled tops of the passages, a stepped arch
  for (const [z0, z1] of [[outline.z[0], court.z[0]], [court.z[1], outline.z[1]]] as Span[]) {
    for (const side of [-1, 1]) {
      blocks.push(box(side < 0 ? [-gate.half, -gate.half + 0.5] : [gate.half - 0.5, gate.half], [gate.height - 1, gate.height], [z0, z1], { color: GRANITE_SHADE }));
      blocks.push(box(side < 0 ? [-gate.half + 0.5, -gate.half + 0.9] : [gate.half - 0.9, gate.half - 0.5], [gate.height - 0.45, gate.height], [z0, z1], { color: GRANITE_SHADE }));
    }
    // The great doors, swung back against the passage walls
    for (const side of [-1, 1]) {
      const x: Span = side < 0 ? [-gate.half, -gate.half + 0.15] : [gate.half - 0.15, gate.half];
      const z: Span = z0 < 50 ? [court.z[0] - 2.3, court.z[0] - 0.2] : [court.z[1] + 0.2, court.z[1] + 2.3];
      blocks.push(box(x, [0, gate.height - 1.1], z, { color: RED, solid: false }));
      for (const y of [0.9, 2.1, 3.2]) blocks.push(box([x[0] - 0.03, x[1] + 0.03], [y, y + 0.08], z, { color: DARK, solid: false }));
    }
  }
  // The arch's voussoirs and the name tablet over each gate's outer face
  for (const [face, out] of [[outline.z[0], -1], [outline.z[1], 1]] as const) {
    const z: Span = out < 0 ? [face - 0.12, face + 0.01] : [face - 0.01, face + 0.12];
    blocks.push(box([-gate.half - 0.5, gate.half + 0.5], [gate.height, gate.height + 0.5], z, { color: GRANITE, solid: false }));
    blocks.push(box([-gate.half - 0.5, -gate.half], [0, gate.height], z, { color: GRANITE, solid: false }));
    blocks.push(box([gate.half, gate.half + 0.5], [0, gate.height], z, { color: GRANITE, solid: false }));
    const tablet: Span = out < 0 ? [face - 0.2, face - 0.08] : [face + 0.08, face + 0.2];
    blocks.push(box([-1.8, 1.8], [gate.height + 0.8, gate.height + 2], tablet, { color: PALE, solid: false }));
    for (const x of [-1.2, -0.4, 0.4, 1.2]) {
      blocks.push(box([x - 0.25, x + 0.25], [gate.height + 1.05, gate.height + 1.75], out < 0 ? [face - 0.24, face - 0.19] : [face + 0.19, face + 0.24], { color: DARK, solid: false }));
    }
  }
  // A cornice where the brick starts
  blocks.push(box([outline.x[0] - 0.12, outline.x[1] + 0.12], [stone - 0.2, stone], [outline.z[0] - 0.12, outline.z[0]], { color: GRANITE_SHADE, solid: false }));
  blocks.push(box([outline.x[0] - 0.12, outline.x[1] + 0.12], [stone - 0.2, stone], [outline.z[1], outline.z[1] + 0.12], { color: GRANITE_SHADE, solid: false }));
  return blocks;
}

/** The fort's wall top: battlements on the outer edges and a parapet along the courtyard, broken at the ramps and where the Great Wall runs off. */
function wallTop(): Block[] {
  const blocks: Block[] = [];
  const out = WALL.battlement;
  const [x0, x1] = outline.x;
  const [z0, z1] = outline.z;
  const battlements: Rect[] = [
    rect([x0, x1], [z0, z0 + out]),
    rect([x0, x1], [z1 - out, z1]),
    rect([x0, x0 + out], [z0 + out, court.z[1]]),
    rect([x1 - out, x1], [z0 + out, court.z[1]]),
  ];
  for (const edge of battlements) {
    blocks.push(slab(edge, [top, top + WALL.parapetHeight], { color: BRICK_SHADE }));
    const long = edge.x[1] - edge.x[0] > edge.z[1] - edge.z[0];
    const length = long ? edge.x[1] - edge.x[0] : edge.z[1] - edge.z[0];
    const count = Math.floor(length / WALL.merlonEvery);
    for (let i = 0; i < count; i++) {
      const a = (long ? edge.x[0] : edge.z[0]) + 0.35 + i * WALL.merlonEvery;
      const span: Span = [a, a + WALL.merlonLength];
      blocks.push(slab(long ? rect(span, edge.z) : rect(edge.x, span), [top + WALL.parapetHeight - 0.05, top + WALL.merlonHeight], { color: BRICK }));
    }
  }
  const p = WALL.parapet;
  const gap = rect([-30, 30], [landing[0] - 1.8, landing[1]]);
  const parapets: Rect[] = [
    rect([court.x[0], court.x[1]], [court.z[0] - p, court.z[0]]),
    rect([court.x[0], court.x[1]], [court.z[1], court.z[1] + p]),
    rect([court.x[0] - p, court.x[0]], [court.z[0], court.z[1]]),
    rect([court.x[1], court.x[1] + p], [court.z[0], court.z[1]]),
  ];
  for (const edge of parapets) blocks.push(...carve(edge, [gap], [top, top + WALL.parapetHeight], { color: BRICK_SHADE }));
  return blocks;
}

/** The ramps up the inside of the east and west walls, each with a landing at the top. */
function ramps(): Block[] {
  return [-1, 1].flatMap((side) => [
    ...stairs({ x: side * ramp.x, z: ramp.from, toward: '+z', y: 0, steps: ramp.steps, rise: ramp.rise, tread: ramp.tread, width: ramp.width, color: GRANITE }),
    box(side < 0 ? [-ramp.x - ramp.width / 2, -ramp.x + ramp.width / 2] : [ramp.x - ramp.width / 2, ramp.x + ramp.width / 2], [0, top], landing, { color: GRANITE }),
    // A low kerb up the open side of each ramp
    box(side < 0 ? [-ramp.x + ramp.width / 2 - 0.25, -ramp.x + ramp.width / 2] : [ramp.x - ramp.width / 2, ramp.x - ramp.width / 2 + 0.25], [0, 0.2], [ramp.from, landing[1]], { color: GRANITE_SHADE, solid: false }),
  ]);
}

/** A timber hall on a gate: red columns, brick walls with doors at either end for the wall walk, and a tiled roof. */
function gateHall(outline: Rect): Block[] {
  const y = top;
  const w = hall.wall;
  const inside = rect([outline.x[0] + w, outline.x[1] - w], [outline.z[0] + w, outline.z[1] - w]);
  const mid = (outline.z[0] + outline.z[1]) / 2;
  const rooms: Room[] = [
    { rect: inside, y: [y, y + hall.height] },
    { rect: rect([outline.x[0] - 0.1, outline.x[1] + 0.1], [mid - hall.door / 2, mid + hall.door / 2]), y: [y, y + 2.6] },
  ];
  // Lattice windows along the long sides
  for (const x of [-3.6, -1.2, 1.2, 3.6]) {
    rooms.push({ rect: rect([x - 0.6, x + 0.6], [outline.z[0] - 0.1, outline.z[0] + w + 0.1]), y: [y + 1, y + 2.4] });
    rooms.push({ rect: rect([x - 0.6, x + 0.6], [outline.z[1] - w - 0.1, outline.z[1] + 0.1]), y: [y + 1, y + 2.4] });
  }
  const blocks: Block[] = [
    ...hollow(outline, rooms, [y, y + hall.height], { color: '#c9c1ad' }),
    slab(rect([outline.x[0] - 0.4, outline.x[1] + 0.4], [outline.z[0] - 0.4, outline.z[1] + 0.4]), [y + hall.height, y + hall.height + 0.25], { color: TIMBER_DARK }),
    ...gable([(outline.x[0] + outline.x[1]) / 2, y + hall.height + 0.2, (outline.z[0] + outline.z[1]) / 2], outline.x[1] - outline.x[0] + 1.6, outline.z[1] - outline.z[0] + 1.8, 2, TILE, 'x'),
    // The ridge, with its end ornaments
    box([outline.x[0] - 0.6, outline.x[1] + 0.6], [y + hall.height + 2.05, y + hall.height + 2.35], [(outline.z[0] + outline.z[1]) / 2 - 0.15, (outline.z[0] + outline.z[1]) / 2 + 0.15], { color: TILE, solid: false }),
  ];
  for (const x of [outline.x[0] - 0.5, outline.x[1] + 0.5]) {
    blocks.push(box([x - 0.25, x + 0.25], [y + hall.height + 2.1, y + hall.height + 2.8], [(outline.z[0] + outline.z[1]) / 2 - 0.2, (outline.z[0] + outline.z[1]) / 2 + 0.2], { color: TILE, solid: false }));
  }
  // Red columns at the corners and along the long sides, on the outside
  for (const x of [outline.x[0], -2.4, 2.4, outline.x[1]]) {
    for (const z of [outline.z[0], outline.z[1]]) {
      blocks.push({ at: [x, y, z], size: [0.36, hall.height, 0.36], sides: 8, color: RED, solid: false });
    }
  }
  // Painted beams under the eaves
  for (const z of [outline.z[0] - 0.05, outline.z[1] + 0.05]) {
    blocks.push(box([outline.x[0] - 0.2, outline.x[1] + 0.2], [y + hall.height - 0.4, y + hall.height], [z - 0.12, z + 0.12], { color: '#3f6f6a', solid: false }));
  }
  return blocks;
}

/** The garrison's barracks: brick walls, a heated brick bed along the back wall, and a tiled roof. */
function barracks(): Block[] {
  const { rect: r, height, wall, door } = BARRACKS;
  const inside = rect([r.x[0] + wall, r.x[1] - wall], [r.z[0] + wall, r.z[1] - wall]);
  const rooms: Room[] = [
    { rect: inside, y: [0, height] },
    { rect: rect([r.x[1] - wall - 0.1, r.x[1] + 0.1], door), y: [0, 2.4] },
  ];
  for (const z of [46, 53.6]) rooms.push({ rect: rect([r.x[1] - wall - 0.1, r.x[1] + 0.1], [z - 0.6, z + 0.6]), y: [1.1, 2.2] });
  return [
    ...hollow(r, rooms, [0, height], { color: BRICK, wear: 0.02 }),
    slab(rect([r.x[0] - 0.3, r.x[1] + 0.3], [r.z[0] - 0.3, r.z[1] + 0.3]), [height, height + 0.2], { color: TIMBER_DARK }),
    ...gable([(r.x[0] + r.x[1]) / 2, height + 0.15, (r.z[0] + r.z[1]) / 2], r.z[1] - r.z[0] + 1, r.x[1] - r.x[0] + 1.2, 1.8, TILE, 'z'),
    // The kang, a brick bed warmed by flues from the stove at its end
    box([inside.x[0], inside.x[0] + 2.1], [0, 0.6], [inside.z[0] + 0.4, inside.z[1] - 0.4], { color: BRICK_SHADE }),
    box([inside.x[0] + 0.15, inside.x[0] + 1.9], [0.6, 0.66], [inside.z[0] + 0.6, inside.z[1] - 0.6], { color: '#b89a5d', solid: false }),
    box([inside.x[0], inside.x[0] + 1.2], [0, 1.1], [inside.z[0], inside.z[0] + 0.4], { color: GRANITE_SHADE }),
    // A table with benches, and spears in a rack
    box([-6.6, -5.4], [0, 0.78], [51.2, 53.6], { color: TIMBER }),
    box([-7.4, -7.1], [0, 0.45], [51.2, 53.6], { color: TIMBER_DARK }),
    box([-4.9, -4.6], [0, 0.45], [51.2, 53.6], { color: TIMBER_DARK }),
    box([-10.55, -10.4], [0.4, 2.4], [inside.z[1] - 3, inside.z[1] - 0.6], { color: TIMBER_DARK, solid: false }),
    ...[0, 1, 2, 3, 4].map((i) => box([-10.3, -10.24], [0.3, 2.7], [inside.z[1] - 2.8 + i * 0.5, inside.z[1] - 2.77 + i * 0.5], { color: TIMBER, solid: false })),
  ];
}

/** What is kept in the vaults: jars, sacks, arrows and a cannon. */
function stores(): Block[] {
  const blocks: Block[] = [];
  VAULTS.forEach((vault, i) => {
    const [x0, x1] = vault.x;
    const back = vault.z[1];
    for (let k = 0; k < 3; k++) {
      blocks.push({ at: [x0 + 0.5 + k * 0.95, 0, back - 0.5], size: [0.7, 0.9, 0.7], sides: 7, taper: 0.7, color: k % 2 ? '#8c6a45' : '#6f5a46', solid: false });
    }
    if (i % 2) {
      blocks.push(box([x0 + 0.2, x0 + 0.6], [0, 1.8], [vault.z[0] + 1.4, back - 1.1], { color: TIMBER_DARK, solid: false }));
      for (let k = 0; k < 6; k++) blocks.push(box([x0 + 0.3, x0 + 0.55], [0.4 + k * 0.22, 0.46 + k * 0.22], [vault.z[0] + 1.5, back - 1.2], { color: TIMBER, solid: false }));
    } else {
      blocks.push({ at: [x1 - 0.8, 0.35, back - 2], size: [0.5, 0.5, 1.8], sides: 8, color: '#3c3a36', solid: false });
      blocks.push(box([x1 - 1.1, x1 - 0.5], [0, 0.4], [back - 2.9, back - 1.1], { color: TIMBER_DARK, solid: false }));
    }
    // A rounded vault suggested at the mouth
    blocks.push(box([x0, x1], [VAULT_HEIGHT - 0.4, VAULT_HEIGHT], [vault.z[0], vault.z[0] + 0.12], { color: GRANITE_SHADE, solid: false }));
  });
  return blocks;
}

/** A well, a flagstaff and a cart in the courtyard. */
function courtyard(): Block[] {
  return [
    { at: [7, 0, 46], size: [1.8, 0.8, 1.8], sides: 8, color: GRANITE, wear: 0.03 },
    { at: [7, 0.8, 46], size: [1.3, 0.04, 1.3], sides: 8, color: DARK, solid: false },
    box([6.1, 6.25], [0.8, 2.4], [45.95, 46.05], { color: TIMBER_DARK, solid: false }),
    box([7.75, 7.9], [0.8, 2.4], [45.95, 46.05], { color: TIMBER_DARK, solid: false }),
    box([6.1, 7.9], [2.3, 2.45], [45.92, 46.08], { color: TIMBER_DARK, solid: false }),
    { at: [-1.5, 0, 57], size: [0.22, 11, 0.22], sides: 6, color: TIMBER_DARK },
    box([-1.38, 0.6], [8.6, 10.6], [56.97, 57.03], { color: '#c8402f', solid: false }),
    box([9, 10.2], [0.5, 1.1], [54, 56.6], { color: TIMBER }),
    { at: [8.9, 0, 54.5], size: [1.1, 1.1, 0.12], sides: 10, yaw: Math.PI / 2, color: TIMBER_DARK, solid: false },
    { at: [10.3, 0, 54.5], size: [1.1, 1.1, 0.12], sides: 10, yaw: Math.PI / 2, color: TIMBER_DARK, solid: false },
  ];
}

export function fort(): Block[] {
  return [...walls(), ...wallTop(), ...ramps(), ...gateHall(SOUTH_HALL), ...gateHall(NORTH_HALL), ...barracks(), ...stores(), ...courtyard()];
}

/**
 * The beacon tower: a solid block of masonry on its knoll with a crenellated
 * top, a stove for the smoke and fire, and the made-up stair up its east side.
 */
export function beacon(): Block[] {
  const [cx, cz] = BEACON.at;
  const { half, base, top: crown, stair } = BEACON;
  const x0 = cx - half;
  const x1 = cx + half;
  const z0 = cz - half;
  const z1 = cz + half;
  const landingZ: Span = [stair.from + stair.steps * stair.tread, z1];
  const gap = rect([x1 - 2, x1 + 0.1], [z1 - 1.3, z1 + 0.1]);
  const ring: Rect[] = [
    rect([x0, x1], [z0, z0 + 0.4]),
    rect([x0, x1], [z1 - 0.4, z1]),
    rect([x0, x0 + 0.4], [z0 + 0.4, z1 - 0.4]),
    rect([x1 - 0.4, x1], [z0 + 0.4, z1 - 0.4]),
  ];
  const blocks: Block[] = [
    box([x0 - 0.4, x1 + 0.4], [base - 1.5, base + 1.2], [z0 - 0.4, z1 + 0.4], { color: GRANITE, wear: 0.05 }),
    box([x0, x1], [base + 1.2, crown], [z0, z1], { color: BRICK, wear: 0.04 }),
    box([x0 - 0.1, x1 + 0.1], [crown - 0.25, crown], [z0 - 0.1, z1 + 0.1], { color: GRANITE_SHADE, solid: false }),
    ...ring.flatMap((edge) => carve(edge, [gap], [crown, crown + 0.9], { color: BRICK_SHADE })),
    // The stove for smoke by day and fire by night, with brushwood and dung stacked beside it
    box([cx - 0.7, cx + 0.7], [crown, crown + 1.4], [cz - 0.7, cz + 0.7], { color: BRICK_SHADE }),
    box([cx - 0.45, cx + 0.45], [crown + 1.4, crown + 2], [cz - 0.45, cz + 0.45], { color: BRICK, solid: false }),
    box([cx - 0.3, cx + 0.3], [crown + 1.98, crown + 2.02], [cz - 0.3, cz + 0.3], { color: DARK, solid: false }),
    ...[0, 1, 2, 3].map((i): Block => ({ at: [cx - 2.2 + i * 0.12, crown, cz + 1.2 + i * 0.35], size: [1.4, 0.35, 0.25], yaw: 0.2 * i, color: '#8a6a3e', solid: false })),
    { at: [cx + 1.8, crown, cz - 2], size: [0.9, 0.6, 0.9], sides: 7, taper: 0.6, color: '#5d4a35', solid: false },
    // The imagined stair, timber treads on a masonry flight
    ...stairs({ x: stair.x, z: stair.from, toward: '+z', y: base, steps: stair.steps, rise: stair.rise, tread: stair.tread, width: stair.width, color: TIMBER }),
    box([stair.x - stair.width / 2, stair.x + stair.width / 2], [base, crown], landingZ, { color: TIMBER }),
  ];
  // Posts and a handrail along the open side of the stair
  for (let k = 0; k <= stair.steps; k += 6) {
    const z = stair.from + k * stair.tread;
    const y = base + k * stair.rise;
    blocks.push(box([stair.x + stair.width / 2 - 0.12, stair.x + stair.width / 2], [y, y + 1.1], [z, z + 0.12], { color: TIMBER_DARK, solid: false }));
  }
  const length = stair.steps * stair.tread;
  const pitch = Math.atan2(stair.steps * stair.rise, length);
  blocks.push({
    at: [stair.x + stair.width / 2 - 0.06, base + 1.05 + (stair.steps * stair.rise) / 2 - 0.05, stair.from + length / 2],
    size: [0.08, 0.08, Math.hypot(length, stair.steps * stair.rise)], tilt: [-pitch, 0], color: TIMBER_DARK, solid: false,
  });
  return blocks;
}
