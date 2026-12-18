import type { FacetColor } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { blockSpanning, type Block } from '@/world/shared/Blocks';
import { carve, mirrored, rect, span, type Rect, type Span } from '../../carve';
import {
  BREACH, CELLS, GARDEN, GATE, GATE_STAIR, GHAT, MEHTAB, MOSQUE, RIVER, RIVER_WALL, TANK, TERRACE,
} from './layout';

/*
 * Everything round the tomb: the gateway, the walled garden with its channels
 * and tank, the terrace with the mosque and its twin, the rooms under the
 * riverside terrace, the stair down to the river, and the moonlight garden on
 * the far bank.
 */

const SANDSTONE = PALETTE.redSandstone;
const SANDSTONE_SHADE = PALETTE.redSandstoneShade;
const MARBLE = PALETTE.marble;
const SHADE = PALETTE.marbleShade;
/** Red sandstone, its tops a shade darker. The white marble outlines are separate trim. */
const banded: FacetColor = ({ normal }) => (normal.y > 0.6 ? SANDSTONE_SHADE : SANDSTONE);
const paving: FacetColor = ({ normal }) => (normal.y > 0.6 ? SANDSTONE_SHADE : SANDSTONE);

/** An octagonal tower with a chhatri, at a corner of a wall or a building. */
function tower(x: number, z: number, height: number, size = 3): Block[] {
  return [
    { at: [x, -0.3, z], size: [size, height + 0.3, size], sides: 8, color: banded },
    ...Array.from({ length: 6 }, (_, index): Block => {
      const angle = (index / 6) * Math.PI * 2;
      return { at: [x + Math.cos(angle) * size * 0.33, height, z + Math.sin(angle) * size * 0.33], size: [0.16, 1.5, 0.16], sides: 6, color: MARBLE, solid: false };
    }),
    { at: [x, height + 1.5, z], size: [size * 0.85, 1.2, size * 0.85], sides: 8, taper: 0.25, color: MARBLE, solid: false },
  ];
}

/* ------------------------------------------------------------------------------------------ */
/* The gateway                                                                                */
/* ------------------------------------------------------------------------------------------ */

function gate(): Block[] {
  const [z0, z1] = GATE.z;
  const mid = (z0 + z1) / 2;
  const h = GATE.hall;
  const outline = rect([-GATE.x, GATE.x], [z0, z1]);
  const outer = rect([-3, 3], [z0, mid - h - 0.4]);
  const inner = rect([-3, 3], [mid + h + 0.4, z1]);
  const hallRect = rect([-h, h], [mid - h, mid + h]);
  const throughOuter = rect([-1.6, 1.6], [mid - h - 0.4, mid - h]);
  const throughInner = rect([-1.6, 1.6], [mid + h, mid + h + 0.4]);
  const sideDoor = rect([3, GATE_STAIR.x[0]], [z0 + 0.6, z0 + 1.8]);
  const well = rect(GATE_STAIR.x, [z0 + 0.6, GATE_STAIR.to + 0.4]);
  const blocks: Block[] = [
    ...carve(outline, [outer, inner, hallRect, throughOuter, throughInner, sideDoor, well], [-0.3, GATE.roof - 0.5], { color: banded }),
    ...carve(outline, [rect(GATE_STAIR.x, [GATE_STAIR.from, GATE_STAIR.to])], [GATE.roof - 0.5, GATE.roof], { color: paving }),
    span(sideDoor, [2.6, GATE.roof - 0.5], { color: banded }),
    // The paved floor through it
    blockSpanning([-GATE_STAIR.x[1], GATE_STAIR.x[1]], [-0.3, 0.02], [z0 - 0.5, z1 + 0.5], { color: SANDSTONE_SHADE }),
    span(throughOuter, [4.6, GATE.roof - 0.5], { color: banded }),
    span(throughInner, [4.6, GATE.roof - 0.5], { color: banded }),
  ];
  // The hall's corners, making it an octagon, and the arches' hoods
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const d = h + 0.9;
      blocks.push({ at: [sx * d * Math.SQRT1_2, -0.3, mid + sz * d * Math.SQRT1_2], size: [3.6, GATE.roof - 0.2, 1.8], yaw: sx * sz > 0 ? -Math.PI / 4 : Math.PI / 4, color: banded });
    }
  }
  for (const arch of [outer, inner]) blocks.push(span(arch, [9, GATE.roof - 0.5], { color: banded }));
  // The stair to the roof, from the outer arch, and rails round its well
  const tread = (GATE_STAIR.to - GATE_STAIR.from) / GATE_STAIR.steps;
  const rise = GATE.roof / GATE_STAIR.steps;
  for (let k = 0; k < GATE_STAIR.steps; k++) {
    const z = GATE_STAIR.from + tread * k;
    blocks.push(blockSpanning(GATE_STAIR.x, [-0.3, rise * (k + 1)], [z, z + tread], { color: SANDSTONE_SHADE }));
  }
  for (const x of [[GATE_STAIR.x[0] - 0.15, GATE_STAIR.x[0]], [GATE_STAIR.x[1], GATE_STAIR.x[1] + 0.15]] as const) {
    blocks.push(blockSpanning(x, [GATE.roof, GATE.roof + 1.05], [GATE_STAIR.from - 0.15, GATE_STAIR.to - 1], { color: SANDSTONE_SHADE }));
  }
  blocks.push(blockSpanning([GATE_STAIR.x[0], GATE_STAIR.x[1]], [GATE.roof, GATE.roof + 1.05], [GATE_STAIR.from - 0.15, GATE_STAIR.from], { color: SANDSTONE_SHADE }));
  // The parapet, the pishtaq frames above it and the row of eleven little domes on each face
  for (const [face, sign] of [[z0, 1], [z1, -1]] as const) {
    const band: Span = sign > 0 ? [face, face + 0.4] : [face - 0.4, face];
    blocks.push(
      blockSpanning([-GATE.x, -4.4], [GATE.roof, GATE.roof + 1], band, { color: banded }),
      blockSpanning([4.4, GATE.x], [GATE.roof, GATE.roof + 1], band, { color: banded }),
      blockSpanning([-4.4, 4.4], [GATE.roof, 14.2], sign > 0 ? [face, face + 1] : [face - 1, face], { color: banded }),
      blockSpanning([-3.8, 3.8], [12.2, 13.8], sign > 0 ? [face - 0.03, face] : [face, face + 0.03], { color: PALETTE.ink, solid: false }),
    );
    for (let k = 0; k < 11; k++) {
      const x = -9.5 + k * 1.9;
      if (Math.abs(x) < 4.6) continue;
      blocks.push(
        ...[-0.35, 0.35].map((dx): Block => ({ at: [x + dx, GATE.roof + 1, face + sign * 0.6], size: [0.14, 0.9, 0.14], color: MARBLE, solid: false })),
        { at: [x, GATE.roof + 1.9, face + sign * 0.6], size: [1.1, 0.7, 1.1], sides: 8, taper: 0.3, color: MARBLE, solid: false },
      );
    }
  }
  for (const side of [-1, 1]) blocks.push(blockSpanning(side < 0 ? [-GATE.x, -GATE.x + 0.4] : [GATE.x - 0.4, GATE.x], [GATE.roof, GATE.roof + 1], [z0, z1], { color: banded }));
  for (const sx of [-1, 1]) for (const z of [z0, z1]) blocks.push(...tower(sx * GATE.x, z, 14.2, 3.2));
  // White marble outlining the panels of each face
  for (const [face, sign] of [[z0, -1], [z1, 1]] as const) {
    const skin: Span = sign < 0 ? [face - 0.03, face] : [face, face + 0.03];
    for (const y of [0.5, 5.2, GATE.roof - 0.6]) {
      blocks.push(blockSpanning([-GATE.x + 1.6, -4.6], [y, y + 0.22], skin, { color: MARBLE, solid: false }));
      blocks.push(blockSpanning([4.6, GATE.x - 1.6], [y, y + 0.22], skin, { color: MARBLE, solid: false }));
    }
    for (const x of [-4.6, 4.6, -GATE.x + 1.6, GATE.x - 1.6]) blocks.push(blockSpanning([x - 0.11, x + 0.11], [0.5, 14.2], skin, { color: MARBLE, solid: false }));
    blocks.push(blockSpanning([-4.6, 4.6], [13.9, 14.2], skin, { color: MARBLE, solid: false }));
  }
  // Calligraphy round the outer arch: the words of the Sura al-Fajr, inviting the faithful into paradise
  for (const x of [-3.5, 3.5]) blocks.push(blockSpanning([x - 0.15, x + 0.15], [0.6, 9.6], [z0 - 0.03, z0], { color: PALETTE.ink, solid: false }));
  blocks.push(blockSpanning([-3.5, 3.5], [9.6, 9.9], [z0 - 0.03, z0], { color: PALETTE.ink, solid: false }));
  return blocks;
}

/* ------------------------------------------------------------------------------------------ */
/* The garden                                                                                 */
/* ------------------------------------------------------------------------------------------ */

function garden(): Block[] {
  const [south, north] = GARDEN.z;
  const water = { color: PALETTE.sea, solid: false } as const;
  const kerb = { color: SANDSTONE } as const;
  const blocks: Block[] = [];
  // The long channel and the cross channel, sunk between kerbs, meeting at the tank
  const channels: Rect[] = [
    rect([-1.2, 1.2], [south + 1, TANK.z - TANK.half]),
    rect([-1.2, 1.2], [TANK.z + TANK.half, north - 1]),
    rect([-GARDEN.x + 4, -TANK.half], [TANK.z - 1.2, TANK.z + 1.2]),
    rect([TANK.half, GARDEN.x - 4], [TANK.z - 1.2, TANK.z + 1.2]),
  ];
  for (const channel of channels) {
    blocks.push(span(channel, [0.08, 0.1], water));
    const alongZ = channel.x[1] - channel.x[0] < 3;
    for (const side of [0, 1]) {
      const edge = alongZ
        ? rect(side ? [channel.x[1], channel.x[1] + 0.3] : [channel.x[0] - 0.3, channel.x[0]], channel.z)
        : rect(channel.x, side ? [channel.z[1], channel.z[1] + 0.3] : [channel.z[0] - 0.3, channel.z[0]]);
      blocks.push(span(edge, [-0.3, 0.3], kerb));
    }
    // The channel's bed, shallow enough to wade through
    blocks.push(span(channel, [-0.3, 0.05], { color: SANDSTONE_SHADE }));
  }
  // Fountains along the long channel
  for (let z = south + 5; z < north - 3; z += 4) {
    if (Math.abs(z - TANK.z) < TANK.half + 1) continue;
    blocks.push({ at: [0, 0.05, z], size: [0.16, 0.5, 0.16], color: SHADE, solid: false });
  }
  // The raised tank, al-Hawd al-Kawthar, with five fountains, and the marble bench on its south side
  blocks.push(
    blockSpanning([-TANK.half, TANK.half], [-0.3, TANK.top], [TANK.z - TANK.half, TANK.z + TANK.half], { color: MARBLE }),
    blockSpanning([-TANK.half + 0.5, TANK.half - 0.5], [TANK.top, TANK.top + 0.02], [TANK.z - TANK.half + 0.5, TANK.z + TANK.half - 0.5], water),
    ...[[0, 0], [-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]].map(([x, z]): Block => ({ at: [x, TANK.top, TANK.z + z], size: [0.2, 0.7, 0.2], sides: 8, color: SHADE, solid: false })),
    blockSpanning([2.4, 5.4], [0, 0.45], [TANK.z - TANK.half - 2.3, TANK.z - TANK.half - 1.9], { color: MARBLE }),
  );
  // The walls, with towers at the corners and a pavilion in the middle of each side
  blocks.push(
    ...mirrored(rect([GATE.x, GARDEN.x], [south - 0.6, south])).map((r) => span(r, [-0.3, 4], { color: banded })),
    ...mirrored(rect([GARDEN.x, GARDEN.x + 1.8], [south - 0.6, TERRACE.z[1] + 2])).map((r) => span(r, [-0.3, 4.2], { color: banded })),
  );
  for (const sx of [-1, 1]) {
    blocks.push(...tower(sx * (GARDEN.x + 0.9), south - 0.3, 6.5));
    // The pavilion, two storeys of arches; the western one is a museum today
    const x: Span = sx < 0 ? [-GARDEN.x - 1, -GARDEN.x + 4] : [GARDEN.x - 4, GARDEN.x + 1];
    blocks.push(blockSpanning(x, [-0.3, 7], [TANK.z - 7, TANK.z + 7], { color: banded }));
    for (const dz of [-4.5, -1.5, 1.5, 4.5]) {
      const face = sx < 0 ? -GARDEN.x + 4.03 : GARDEN.x - 4.03;
      blocks.push(blockSpanning([face - 0.03, face], [0.6, 3], [TANK.z + dz - 1, TANK.z + dz + 1], { color: SANDSTONE_SHADE, solid: false }));
      blocks.push(blockSpanning([face - 0.03, face], [3.8, 6.2], [TANK.z + dz - 1, TANK.z + dz + 1], { color: SANDSTONE_SHADE, solid: false }));
    }
    blocks.push({ at: [sx * (GARDEN.x - 1.5), 7, TANK.z], size: [4.4, 2.2, 4.4], sides: 8, taper: 0.3, color: MARBLE, solid: false });
  }
  return blocks;
}

/* ------------------------------------------------------------------------------------------ */
/* The terrace, the mosque and its twin                                                       */
/* ------------------------------------------------------------------------------------------ */

function terrace(): Block[] {
  const [front] = TERRACE.z;
  const top = TERRACE.y + 0.02;
  const blocks: Block[] = [
    // Its front, a wall hiding the step up from the garden, with steps in the middle
    blockSpanning([-GARDEN.x, -8], [-0.5, top], [front - 1.6, front + 0.2], { color: paving }),
    blockSpanning([8, GARDEN.x], [-0.5, top], [front - 1.6, front + 0.2], { color: paving }),
  ];
  for (let k = 0; k < 4; k++) {
    const z = front - 1.6 - 0.5 * (4 - k);
    blocks.push(blockSpanning([-8, 8], [-0.5, (top * (k + 1)) / 4], [z, z + 0.5 + (k === 3 ? 1.8 : 0)], { color: SANDSTONE_SHADE }));
  }
  // The terrace's paving: a band round the plinth, with the lines of the garden carried on
  blocks.push(blockSpanning([-2, 2], [TERRACE.y - 0.02, TERRACE.y + 0.01], [front + 0.2, -25], { color: SANDSTONE_SHADE, solid: false }));
  return blocks;
}

/** The mosque, three domes over a hall of three bays, facing the tomb; or its twin, with no mihrab. */
function mosque(sign: number, mihrab: boolean): Block[] {
  const base = TERRACE.y;
  const [xa, xb] = MOSQUE.x;
  const x: Span = sign > 0 ? [xa, xb] : [-xb, -xa];
  const front = sign > 0 ? x[0] : x[1];
  const into = (from: number, depth: number): Span => (sign > 0 ? [from, from + depth] : [from - depth, from]);
  /** Inside the back wall, from its inner face into the hall. */
  const inner = sign > 0 ? x[1] - 1 : x[0] + 1;
  const backInto = (depth: number, from = 0): Span => (sign > 0 ? [inner - from - depth, inner - from] : [inner + from, inner + from + depth]);
  const [z0, z1] = MOSQUE.z;
  const hallX: Span = sign > 0 ? [x[0] + 1, x[1] - 1] : [x[0] + 1, x[1] - 1];
  const outline = rect(x, [z0, z1]);
  const bays: Rect[] = [rect(hallX, [z0 + 1, -4.9]), rect(hallX, [-4.1, 4.1]), rect(hallX, [4.9, z1 - 1])];
  const arches: Rect[] = [
    rect(into(front, 1), [-3, 3]),
    rect(into(front, 1), [-11, -7]),
    rect(into(front, 1), [7, 11]),
    rect(hallX, [-4.9, -4.1]),
    rect(hallX, [4.1, 4.9]),
  ];
  const blocks: Block[] = [
    blockSpanning(x, [base - 0.4, base + 0.02], [z0, z1], { color: paving }),
    ...carve(outline, [...bays, ...arches], [base, base + 5.4], { color: banded }),
    ...carve(outline, [...bays, rect(into(front, 1), [-3, 3])], [base + 5.4, base + MOSQUE.roof], { color: banded }),
    blockSpanning(x, [base + MOSQUE.roof, base + MOSQUE.roof + 0.6], [z0, z1], { color: banded }),
    span(rect(into(front, 1), [-3, 3]), [base + 7, base + MOSQUE.roof], { color: banded }),
    // The arches between the bays, so the hall reads as three
    ...[-4.9, 4.1].map((z) => blockSpanning(hallX, [base + 4, base + 5.4], [z, z + 0.8], { color: banded })),
    // The frame of the central arch rising over the roof
    blockSpanning(into(front, 1), [base + MOSQUE.roof, base + MOSQUE.roof + 3], [-4.4, 4.4], { color: banded }),
  ];
  for (const z of [-9, 0, 9]) {
    const r = z === 0 ? 5.6 : 4.4;
    const cx = (x[0] + x[1]) / 2;
    blocks.push(
      { at: [cx, base + MOSQUE.roof + 0.6, z], size: [r, 1.2, r], sides: 12, color: SANDSTONE, solid: false },
      { at: [cx, base + MOSQUE.roof + 1.8, z], size: [r * 1.05, 2.4, r * 1.05], sides: 12, taper: 0.55, color: MARBLE, solid: false },
      { at: [cx, base + MOSQUE.roof + 4.2, z], size: [r * 0.58, 1.6, r * 0.58], sides: 12, taper: 0.2, color: MARBLE, solid: false },
      { at: [cx, base + MOSQUE.roof + 5.8, z], size: [0.14, 1.2, 0.14], sides: 6, color: PALETTE.gold, solid: false },
    );
  }
  for (const zc of [z0, z1]) for (const xc of x) blocks.push(...tower(xc, zc, base + MOSQUE.roof + 1.5, 2.2));
  // White marble outlining the arches and the cornice of the front
  const skin = into(front - (sign > 0 ? 0.03 : -0.03), 0.03);
  blocks.push(blockSpanning(skin, [base + MOSQUE.roof - 0.4, base + MOSQUE.roof - 0.15], [z0 + 1, z1 - 1], { color: MARBLE, solid: false }));
  for (const [a0, a1] of [[-3, 3], [-11, -7], [7, 11]]) {
    const top = a0 === -3 ? 7 : 5.4;
    blocks.push(blockSpanning(skin, [base, base + top + 0.25], [a0 - 0.3, a0], { color: MARBLE, solid: false }));
    blocks.push(blockSpanning(skin, [base, base + top + 0.25], [a1, a1 + 0.3], { color: MARBLE, solid: false }));
    blocks.push(blockSpanning(skin, [base + top, base + top + 0.25], [a0, a1], { color: MARBLE, solid: false }));
  }
  // The floor of the hall marked out in prayer spaces, the musalla, in black outline
  for (let z = z0 + 1.6; z < z1 - 1.2; z += 1.4) {
    if (Math.abs(Math.abs(z) - 4.5) < 0.6) continue;
    for (const from of [1.2, 3.4, 5.6, 7.8]) blocks.push(blockSpanning(backInto(0.06, from), [base + 0.02, base + 0.03], [z, z + 1], { color: PALETTE.ink, solid: false }));
  }
  if (mihrab) {
    // The mihrab in the back wall, towards Mecca, and the stepped pulpit beside it
    blocks.push(blockSpanning(backInto(0.03), [base + 0.3, base + 4.2], [-1.2, 1.2], { color: MARBLE, solid: false }));
    blocks.push(blockSpanning(backInto(0.04), [base + 0.6, base + 3.6], [-0.8, 0.8], { color: PALETTE.ink, solid: false }));
    for (let k = 0; k < 3; k++) blocks.push(blockSpanning(backInto(1.6 - k * 0.45), [base, base + 0.35 * (k + 1)], [1.8, 2.6], { color: MARBLE }));
  }
  return blocks;
}

/* ------------------------------------------------------------------------------------------ */
/* Under the terrace and down to the river                                                    */
/* ------------------------------------------------------------------------------------------ */

const BANK = RIVER.bank;

function riverside(): Block[] {
  const [x0, x1] = CELLS.x;
  const width = (x1 - x0) / CELLS.count;
  const outline = rect([x0 - 1, x1 + 1], [CELLS.corridor[0] - 0.5, RIVER_WALL[0]]);
  const holes: Rect[] = [rect([x0, x1], CELLS.corridor)];
  for (let i = 0; i < CELLS.count; i++) {
    const cx = x0 + width * (i + 0.5);
    holes.push(rect([cx - width / 2 + 0.2, cx + width / 2 - 0.2], CELLS.cells), rect([cx - 0.6, cx + 0.6], CELLS.door));
  }
  const brick: FacetColor = ({ normal }) => (normal.y > 0.6 ? SANDSTONE_SHADE : PALETTE.romanBrick);
  const blocks: Block[] = [
    ...carve(outline, holes, [BANK + 0.02, 0.6], { color: brick }),
    // The terrace over them, a little proud of the ground round it
    ...carve(rect([-TERRACE.x - 1.8, TERRACE.x + 1.8], [21.6, RIVER_WALL[0]]), [rect(GHAT.x, [GHAT.from, RIVER_WALL[0]])], [0.6, TERRACE.y + 0.02], { color: paving }),
    // The cells' floor
    blockSpanning([x0 - 1, x1 + 1], [BANK - 0.4, BANK + 0.02], [CELLS.corridor[0] - 0.5, RIVER_WALL[0]], { color: SANDSTONE_SHADE }),
  ];
  // The river wall: a long arcade of blind arches, bricked up, the last one broken through
  const wall = (x: Span, y: Span) => blocks.push(blockSpanning(x, y, RIVER_WALL, { color: banded }));
  wall([-TERRACE.x - 1.8, BREACH.x[0]], [BANK - 0.6, TERRACE.y + 0.02]);
  wall([BREACH.x[0], BREACH.x[1]], [BREACH.top, TERRACE.y + 0.02]);
  wall([BREACH.x[1], GHAT.x[0]], [BANK - 0.6, TERRACE.y + 0.02]);
  wall([GHAT.x[1], TERRACE.x + 1.8], [BANK - 0.6, TERRACE.y + 0.02]);
  for (let i = 0; i < CELLS.count; i++) {
    const cx = x0 + width * (i + 0.5);
    if (cx > BREACH.x[0] && cx < BREACH.x[1]) continue;
    blocks.push(blockSpanning([cx - 1.1, cx + 1.1], [BANK + 0.3, -0.4], [RIVER_WALL[1], RIVER_WALL[1] + 0.03], { color: PALETTE.romanBrickShade, solid: false }));
  }
  // Fallen bricks below the breach
  for (let k = 0; k < 5; k++) {
    const jitter = hashPoint(k, 0, 0, 3);
    blocks.push({ at: [BREACH.x[0] + 0.3 + k * 0.3, BANK, RIVER_WALL[1] + 0.4 + jitter * 0.3], size: [0.4, 0.2, 0.3], yaw: jitter, color: PALETTE.romanBrick, solid: false });
  }
  // The ghat: a stair down through the terrace to the riverbank, between walls
  const tread = (GHAT.to - GHAT.from) / GHAT.steps;
  const rise = (TERRACE.y - BANK) / GHAT.steps;
  for (let k = 0; k < GHAT.steps; k++) {
    const z = GHAT.from + tread * k;
    blocks.push(blockSpanning(GHAT.x, [BANK - 0.4, TERRACE.y - rise * (k + 1)], [z, z + tread], { color: SANDSTONE_SHADE }));
  }
  for (const x of [[GHAT.x[0] - 1.8, GHAT.x[0]], [GHAT.x[1], GHAT.x[1] + 1.8]] as const) {
    blocks.push(blockSpanning(x, [BANK - 0.4, TERRACE.y + 0.02], [GHAT.from - 1.8, RIVER_WALL[1]], { color: banded }));
    blocks.push(blockSpanning(x[0] < GHAT.x[0] ? [x[1] - 0.25, x[1]] : [x[0], x[0] + 0.25], [TERRACE.y, TERRACE.y + 1], [GHAT.from - 1.8, RIVER_WALL[1]], { color: SANDSTONE }));
  }
  blocks.push(blockSpanning(GHAT.x, [0.6, TERRACE.y + 0.02], [GHAT.from - 1.8, GHAT.from], { color: paving }));
  // The bank itself, paved where the ghat comes down
  blocks.push(blockSpanning([GHAT.x[0] - 3, GHAT.x[1] + 3], [BANK - 0.3, BANK + 0.02], [RIVER_WALL[1], RIVER_WALL[1] + 3], { color: SANDSTONE_SHADE }));
  return blocks;
}

/* ------------------------------------------------------------------------------------------ */
/* Across the river                                                                           */
/* ------------------------------------------------------------------------------------------ */

function mehtab(): Block[] {
  const blocks: Block[] = [];
  const { pool, stones } = MEHTAB;
  // The octagonal pool that held the tomb's reflection, its rim broken in places
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * Math.PI * 2 + Math.PI / 8;
    const r = pool.radius;
    const height = index === 6 ? 0.15 : 0.5;
    blocks.push({ at: [Math.cos(angle) * r, -0.3, pool.z + Math.sin(angle) * r], size: [2 * r * Math.tan(Math.PI / 8) + 0.3, 0.3 + height, 0.8], yaw: -angle - Math.PI / 2, color: SANDSTONE, wear: 0.06 });
  }
  blocks.push({ at: [0, -0.35, pool.z], size: [pool.radius * 2, 0.3, pool.radius * 2], sides: 8, color: PALETTE.pitEarth, solid: false });
  // The riverside wall's ends, with their towers
  for (const sx of [-1, 1]) {
    blocks.push(blockSpanning(sx < 0 ? [-46, -20] : [20, 46], [-0.3, 1.4], [MEHTAB.z + 0.6, MEHTAB.z + 1.4], { color: banded, wear: 0.08 }));
    blocks.push(...tower(sx * 46, MEHTAB.z + 1, 6));
  }
  // The dark stones: courses of a square foundation, broken and scattered
  const { half } = stones;
  for (let k = -half; k < half; k += 1.6) {
    for (const [x, z] of [[k, stones.z - half], [k, stones.z + half], [-half, stones.z + k], [half, stones.z + k]]) {
      const kept = hashPoint(x, 0, z, 5);
      if (kept < -0.35) continue;
      blocks.push({ at: [x, -0.2, z], size: [1.5, 0.35 + Math.max(0, kept) * 0.4, 1.2], yaw: kept * 0.2, color: PALETTE.ink, wear: 0.08 });
    }
  }
  return blocks;
}

export function complex(): { buildings: Block[]; grounds: Block[] } {
  return {
    buildings: [...gate(), ...mosque(1, true), ...mosque(-1, false)],
    grounds: [...garden(), ...terrace(), ...riverside(), ...mehtab()],
  };
}
