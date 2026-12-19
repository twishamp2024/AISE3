import { PALETTE } from '@/art/palette';
import type { Block } from '@/world/shared/Blocks';
import { stairs } from '../../build';
import { hollow, rect } from '../../carve';
import { BONE, box, DARK, fourStairways, JADE, near, OCHRE, PALE, roundWall, serpentColumn, SHADE, slab, STONE, terraces } from './forms';
import {
  CARACOL, CARACOL_RISE, CARACOL_STEPS, caracolStepAngle, CAVE, OSARIO, OSARIO_STEPS, OSARIO_TEMPLE, OSARIO_TOP, osarioRooms, SHAFT, UNDER,
} from './layout';

/*
 * South of El Castillo: the Osario, a smaller pyramid of the same plan whose
 * temple floor opens on a shaft dropping through the pyramid into a cave
 * beneath, and the Caracol, the round observatory on its two platforms, with
 * two ring passages round a spiral stair up to the chamber with its windows.
 */

const LIMESTONE = PALETTE.limestone;
const LIMESTONE_SHADE = PALETTE.limestoneShade;

function osario(): Block[] {
  const [cx, cz] = OSARIO.at;
  const y = OSARIO_TOP;
  const { half, room, door } = OSARIO_TEMPLE;
  const top = y + room;
  const blocks: Block[] = [
    ...terraces({ at: OSARIO.at, half: OSARIO.half, layers: OSARIO.layers, layer: OSARIO.layer, inset: OSARIO.inset, holes: () => [SHAFT] }),
    ...fourStairways({ at: OSARIO.at, top: OSARIO.half - (OSARIO.layers - 1) * OSARIO.inset, y: 0, steps: OSARIO_STEPS, width: OSARIO.stairWidth }),
    // The temple: a vestibule behind serpent columns, and the sanctuary with the shaft in its floor
    ...hollow(
      rect([cx - half, cx + half], [cz - half, cz + half]),
      [
        { rect: rect([cx - 3.6, cx + 3.6], [cz - 3.6, cz - 0.6]), y: [y, top] },
        { rect: rect([cx - 2.2, cx + 2.2], [cz - 4.6, cz - 3.5]), y: [y, y + door] },
        { rect: rect([cx - 0.8, cx + 0.8], [cz - 0.7, cz + 0.1]), y: [y, y + door] },
        { rect: rect([cx - 2.6, cx + 2.6], [cz, cz + 3.6]), y: [y, top] },
      ],
      [y, top],
      { color: STONE },
    ),
    box([cx - half - 0.2, cx + half + 0.2], [top, top + 0.6], [cz - half - 0.2, cz + half + 0.2], { color: SHADE }),
    ...[-1.4, 1.4].flatMap((x) => serpentColumn([cx + x, y, cz - half + 0.35], door, [0, -1])),
    // A kerb round the mouth of the shaft
    box([SHAFT.x[0] - 0.25, SHAFT.x[1] + 0.25], [y, y + 0.25], [SHAFT.z[0] - 0.25, SHAFT.z[0]], { color: SHADE }),
    box([SHAFT.x[0] - 0.25, SHAFT.x[1] + 0.25], [y, y + 0.25], [SHAFT.z[1], SHAFT.z[1] + 0.25], { color: SHADE }),
    box([SHAFT.x[0] - 0.25, SHAFT.x[0]], [y, y + 0.25], SHAFT.z, { color: SHADE }),
    box([SHAFT.x[1], SHAFT.x[1] + 0.25], [y, y + 0.25], SHAFT.z, { color: SHADE }),
  ];
  return blocks;
}

/** The cave under the Osario, and the stair made up here to climb out of it. */
function cave(): Block[] {
  const floor = CAVE.floor;
  const blocks = hollow(UNDER.outline, osarioRooms(), [UNDER.bottom, 0], { color: LIMESTONE_SHADE });
  // Boulders against the walls and stalactites from the roof
  for (const [x, z, s] of [[5.2, 136, 1.3], [-5.3, 146.2, 1.5], [2, 135.6, 0.9], [-5.4, 141.5, 0.8]] as const) {
    blocks.push({ at: [x, floor, z], size: [s, s * 0.9, s], sides: 6, color: LIMESTONE, wear: 0.1 });
  }
  for (const [x, z, h] of [[-3, 138, 1.1], [3.5, 140, 0.8], [-1.5, 145, 1.2], [4, 143.5, 0.7], [-4, 143, 0.9], [1.5, 137, 0.6]] as const) {
    blocks.push({ at: [x, CAVE.roof - h, z], size: [0.5, h, 0.5], sides: 5, taper: 3, color: LIMESTONE, solid: false });
  }
  // Where the shaft comes down: the bones and offerings found below it
  const [sx, sz] = [(SHAFT.x[0] + SHAFT.x[1]) / 2, (SHAFT.z[0] + SHAFT.z[1]) / 2];
  blocks.push(
    { at: [sx, floor, sz], size: [2.2, 0.12, 2.2], sides: 8, color: LIMESTONE, solid: false },
    ...[[-0.5, -0.3], [0.4, 0.2], [-0.1, 0.6], [0.6, -0.5]].map(([dx, dz]): Block => ({ at: [sx + dx, floor + 0.1, sz + dz], size: [0.55, 0.08, 0.1], yaw: dx * 3, color: BONE, solid: false })),
    { at: [sx - 0.3, floor + 0.1, sz - 0.6], size: [0.22, 0.2, 0.22], sides: 6, color: BONE, solid: false },
    ...[[0.7, 0.6], [0.8, 0.45], [0.6, 0.75]].map(([dx, dz]): Block => ({ at: [sx + dx, floor + 0.1, sz + dz], size: [0.08, 0.08, 0.08], sides: 6, color: JADE, solid: false })),
    { at: [sx - 0.8, floor + 0.1, sz + 0.5], size: [0.4, 0.3, 0.4], sides: 8, taper: 0.7, color: OCHRE, solid: false },
  );
  return blocks;
}

/** The Caracol's two platforms, each with a broad stair on the west. */
function platforms(): Block[] {
  const { lower, upper, rise, tread } = CARACOL;
  const [, cz] = CARACOL.at;
  const steps = (top: number, from: number) => Math.round((top - from) / rise);
  return [
    slab(lower.rect, [0, lower.top], { color: STONE, wear: 0.05 }),
    slab(upper.rect, [lower.top, upper.top], { color: STONE, wear: 0.05 }),
    box([lower.rect.x[0] - 0.12, lower.rect.x[1] + 0.12], [lower.top - 0.3, lower.top - 0.02], [lower.rect.z[0] - 0.12, lower.rect.z[1] + 0.12], { color: SHADE, solid: false }),
    box([upper.rect.x[0] - 0.12, upper.rect.x[1] + 0.12], [upper.top - 0.3, upper.top - 0.02], [upper.rect.z[0] - 0.12, upper.rect.z[1] + 0.12], { color: SHADE, solid: false }),
    ...stairs({ x: lower.rect.x[0] - steps(lower.top, 0) * tread, z: cz, toward: '+x', y: 0, steps: steps(lower.top, 0), rise, tread, width: 10, color: PALE }),
    ...stairs({ x: upper.rect.x[0] - steps(upper.top, lower.top) * tread, z: cz, toward: '+x', y: lower.top, steps: steps(upper.top, lower.top), rise, tread, width: 6, color: PALE }),
  ];
}

const TURN = (Math.PI * 2) / CARACOL.perTurn;

function tower(): Block[] {
  const { at, newel, shaft, core, inner, outer, roof, chamber, chamberTop, stairDoor, upper } = CARACOL;
  const [cx, cz] = at;
  const floor = upper.top;
  const stone = { color: STONE };
  const cardinal = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
  const blocks: Block[] = [
    // The outer wall, with four doors facing the four directions
    ...roundWall(at, outer, 24, [floor, roof - 0.5], stone, (angle) => (cardinal.some((door) => near(angle, door, 0.1)) ? [floor, floor + 2.4] : null)),
    // The inner wall, its four doors set halfway between the outer ones
    ...roundWall(at, inner, 16, [floor, roof - 0.5], stone, (angle) => (cardinal.some((door) => near(angle, door + Math.PI / 4, 0.1)) ? [floor, floor + 2.4] : null)),
    // The core round the stair, its door facing the inner passage
    ...roundWall(at, [shaft, core], 16, [floor, roof - 0.5], { color: SHADE }, (angle) => (near(angle, stairDoor, TURN * 1.2) ? [floor, floor + 2.3] : null), stairDoor),
    // The roof over the passages, which is the floor of the chamber above
    ...roundWall(at, [shaft, outer[1]], 24, [roof - 0.5, roof], { color: SHADE }),
    ...roundWall(at, [outer[1] - 0.3, outer[1]], 24, [roof, roof + 0.5], { color: SHADE }),
    { at: [cx, floor, cz], size: [newel * 2, roof - floor, newel * 2], sides: 8, color: SHADE },
    // The chamber on top, with a door out onto the roof and three windows looking west
    ...roundWall(at, chamber, 16, [roof, chamberTop], stone, (angle) => {
      if (near(angle, 0, 0.1)) return [roof, roof + 2.3];
      if ([Math.PI * 0.75, Math.PI, Math.PI * 1.25].some((window) => near(angle, window, 0.1))) return [roof + 1.1, roof + 1.8];
      return null;
    }),
    { at: [cx, chamberTop, cz], size: [chamber[1] * 2 + 0.6, 0.4, chamber[1] * 2 + 0.6], sides: 16, color: SHADE, solid: false },
    { at: [cx, chamberTop + 0.4, cz], size: [chamber[1] * 2 - 0.4, 1, chamber[1] * 2 - 0.4], sides: 16, taper: 0.7, color: STONE, solid: false },
    // A carved band round the drum and masks over the outer doors
    ...roundWall(at, [outer[1], outer[1] + 0.12], 24, [roof - 1.3, roof - 0.6], { color: PALE, solid: false }),
    ...cardinal.map((angle): Block => ({
      at: [cx + Math.cos(angle) * (outer[1] + 0.1), floor + 2.5, cz + Math.sin(angle) * (outer[1] + 0.1)], size: [0.2, 0.7, 1.6], yaw: -angle, color: DARK, solid: false,
    })),
  ];
  // The spiral stair, a step for every sixteenth of a turn
  for (let k = 0; k < CARACOL_STEPS; k++) {
    const angle = caracolStepAngle(k);
    const mid = (newel + shaft) / 2;
    blocks.push({
      at: [cx + Math.cos(angle) * mid, floor + (k + 1) * CARACOL_RISE - 0.6, cz + Math.sin(angle) * mid],
      size: [shaft - newel + 0.05, 0.6, 0.68],
      yaw: -angle,
      color: k % 2 ? PALE : SHADE,
    });
  }
  return blocks;
}

export function south(): Block[] {
  return [...osario(), ...cave(), ...platforms(), ...tower()];
}
