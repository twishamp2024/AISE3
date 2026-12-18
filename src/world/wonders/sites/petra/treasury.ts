import type { Block } from '@/world/shared/Blocks';
import { around, column } from '../../build';
import { rect, type Room } from '../../carve';
import { TREASURY, treasuryStep } from './layout';
import { band, box, rockWithRooms, ROSE, ROSE_DEEP, ROSE_LIGHT, SHADOW } from './rock';

/*
 * Al-Khazneh. The rock it is cut from holds the portico, the two side rooms
 * off its ends, the main chamber with its three recesses, and, below the old
 * ground, the tombs found by excavation in front of it. An imagined stair
 * climbs from the right-hand side room through the rock to the ledge of the
 * upper storey, where the tholos and its urn stand.
 */

const T = TREASURY;
const FRONT = T.face - 1.2;
const TOP = T.mass.y[1];
const BOTTOM = T.mass.y[0];

function rooms(): Room[] {
  const strip = rect(T.stair.x, [T.face, T.mass.rect.z[1]]);
  return [
    { rect: T.porch.rect, y: T.porch.y },
    { rect: T.door.rect, y: T.door.y },
    { rect: T.chamber.rect, y: T.chamber.y },
    ...T.recesses.map((recess): Room => ({ rect: recess, y: [T.chamber.y[0], T.recessTop] })),
    ...T.sideDoors.map((door): Room => ({ rect: door, y: [T.porch.y[0], T.sideDoorTop] })),
    ...T.sides.map((side): Room => ({ rect: side, y: [T.porch.y[0], T.sideTop] })),
    { rect: strip, y: T.mass.y },
    { rect: T.landing, y: [T.upper, T.passageTop] },
    { rect: T.passage, y: [T.upper, T.passageTop] },
    T.recess,
    T.tombDoor,
    T.tomb,
    ...T.loculi.map((loculus): Room => ({ rect: loculus, y: T.loculusY })),
  ];
}

/** The imagined stair's strip, filled in below its steps and above its headroom. */
function stair(): Block[] {
  const x = T.stair.x;
  const look = (y: number) => ({ color: band(y) });
  const blocks: Block[] = [
    box(x, [BOTTOM, TOP], [T.face, T.sides[0].z[0]], look(8)),
    box(x, [BOTTOM, T.porch.y[0]], [T.sides[0].z[0], T.stair.from], { color: ROSE_DEEP }),
    box(x, [T.sideTop, TOP], [T.sides[0].z[0], T.stair.from], look(12)),
    box(x, [BOTTOM, T.upper], [T.landing.z[0], T.landing.z[1]], { color: ROSE_DEEP }),
    box(x, [T.passageTop, TOP], [T.landing.z[0], T.landing.z[1]], look(20)),
    box(x, [BOTTOM, TOP], [T.landing.z[1], T.mass.rect.z[1]], look(4)),
  ];
  for (let k = 0; k < T.stair.steps; k++) {
    const z: [number, number] = [T.stair.from + k * T.stair.tread, T.stair.from + (k + 1) * T.stair.tread];
    const top = treasuryStep(k);
    blocks.push(
      box(x, [BOTTOM, top], z, { color: k % 2 ? ROSE_DEEP : ROSE }),
      box(x, [top + T.stair.headroom, TOP], z, look(top + 3)),
    );
  }
  return blocks;
}

/** The excavation: lined sides, a kerb, a stair down, and the lower front with the door of a tomb. */
function pit(): Block[] {
  const { x, z } = T.pit;
  const floor = T.pitFloor;
  const lining = { color: ROSE_DEEP };
  const kerb = { color: ROSE_LIGHT };
  const stairX = T.pitStair.x;
  const blocks: Block[] = [
    box([x[0], x[0] + T.lining], [floor - 0.6, 0], z, lining),
    box([x[1] - T.lining, x[1]], [floor - 0.6, 0], z, lining),
    box([x[0] + T.lining, x[1] - T.lining], [floor - 0.6, 0], [z[0], z[0] + T.lining], lining),
    box([x[0], x[0] + 0.4], [0, 0.7], z, kerb),
    box([x[1] - 0.4, x[1]], [0, 0.7], z, kerb),
    box([stairX[1], x[1]], [0, 0.7], [z[0], z[0] + 0.4], kerb),
    ...rockWithRooms(T.front, [T.tombDoor], [BOTTOM, 0]),
    // The stepped base of the front, uncovered below the old ground
    box([x[0] + T.lining, x[1] - T.lining], [floor, floor + 0.3], [T.front.z[0] - 0.6, T.front.z[0]], { color: ROSE_LIGHT }),
    box([T.tombDoor.rect.x[0] - 0.3, T.tombDoor.rect.x[1] + 0.3], [T.tombDoor.y[1], T.tombDoor.y[1] + 0.35], [T.front.z[0] - 0.2, T.front.z[0]], { color: ROSE_LIGHT, solid: false }),
  ];
  for (let k = 0; k < T.pitStair.steps; k++) {
    const from = T.pitStair.from + k * T.pitStair.tread;
    const top = -((-floor) * (k + 1)) / T.pitStair.steps;
    blocks.push(box(stairX, [floor - 0.6, top], [from, from + T.pitStair.tread], { color: k % 2 ? ROSE : ROSE_LIGHT }));
  }
  // Bones laid in the tomb's niches, as the excavators found them
  for (const loculus of T.loculi) {
    blocks.push(box([loculus.x[0] + 0.15, loculus.x[1] - 0.15], [T.loculusY[0], T.loculusY[0] + 0.12], [loculus.z[0] + 0.15, loculus.z[1] - 0.15], { color: '#e8dcc0', solid: false }));
  }
  return blocks;
}

/** The carved front: the portico of six columns, the upper storey with its tholos and urn, and the carvers' footholds. */
function facade(): Block[] {
  const stone = ROSE_LIGHT;
  const shade = ROSE;
  const blocks: Block[] = [
    // The platform the portico stands on, and its steps
    box([-10, 10], [-0.4, T.porch.y[0]], [T.ledge.z[0], T.face], { color: shade }),
    box([-6, 6], [-0.4, 0.6], [27.6, 28.2], { color: shade }),
    box([-6, 6], [-0.4, 0.3], [27, 27.6], { color: stone }),
    box([-1.6, 1.6], [T.porch.y[0], 1.2], [T.door.rect.z[0] - 0.5, T.door.rect.z[0]], { color: stone }),
    // The lower order: six columns, an entablature and a pediment over the middle
    ...[-8.4, -5, -1.8, 1.8, 5, 8.4].flatMap((x) => column({ at: [x, T.porch.y[0], FRONT + 0.4], height: T.porch.y[1] - T.porch.y[0], width: 1, color: stone, order: 'plain' })),
    box([-9.4, 9.4], [T.porch.y[1], 11.6], [FRONT - 0.2, T.face], { color: shade, solid: false }),
    ...[0, 1, 2, 3].map((step) => box([-4.2 + step * 1.05, 4.2 - step * 1.05], [11.6 + step * 0.55, 12.15 + step * 0.55], [FRONT, T.face], { color: step % 2 ? stone : shade, solid: false })),
    // The Dioscuri with their horses, worn smooth, in the end bays
    ...[-1, 1].map((side) => box([side * 9.2 - 0.55, side * 9.2 + 0.55], [2, 6.4], [T.face - 0.35, T.face], { color: shade, solid: false })),
    box([-2, 2], [T.door.y[1], T.door.y[1] + 0.6], [T.door.rect.z[0] - 0.3, T.door.rect.z[0]], { color: stone, solid: false }),
    // The ledge the upper storey stands on
    box(T.ledge.x, [T.upper - 0.3, T.upper], T.ledge.z, { color: shade }),
  ];
  const upper = T.upper;
  const tholos = FRONT + 2.2;
  for (const side of [-1, 1]) {
    [7.2, 9.4].forEach((x) => blocks.push(...column({ at: [side * x, upper, FRONT + 0.6], height: 7, width: 0.8, color: stone, solid: false })));
    blocks.push(
      box([side * 6.4 - 1.6, side * 6.4 + 1.6], [upper + 7, upper + 7.6], [FRONT + 0.2, T.face], { color: shade, solid: false }),
      ...[0, 1].map((step) => box(side < 0 ? [-10 + step, -6.4] : [6.4, 10 - step], [upper + 7.6 + step * 0.5, upper + 8.1 + step * 0.5], [FRONT + 0.3, T.face], { color: stone, solid: false })),
    );
  }
  blocks.push(
    { at: [0, upper, tholos], size: [5, 0.4, 5], sides: 12, color: shade, solid: false },
    ...around(6, 2.1, (_, dx, dz): Block => ({ at: [dx, upper + 0.4, tholos + dz], size: [0.6, 6.4, 0.6], sides: 8, color: stone, solid: false })),
    { at: [0, upper + 0.4, tholos], size: [3.4, 6.4, 3.4], sides: 10, color: shade },
    { at: [0, upper + 6.8, tholos], size: [5, 0.6, 5], sides: 12, color: shade, solid: false },
    { at: [0, upper + 7.4, tholos], size: [4.6, 1.8, 4.6], sides: 12, taper: 0.2, color: stone, solid: false },
    // The urn of the treasure stories, scarred by gunfire
    { at: [0, upper + 9.2, tholos], size: [1, 1.6, 1], sides: 8, taper: 0.6, color: stone, solid: false },
    { at: [0, upper + 10.8, tholos], size: [0.5, 0.5, 0.5], sides: 6, color: ROSE_DEEP, solid: false },
    ...[[0.3, 9.7], [-0.25, 10.2], [0.1, 10.5]].map(([dx, y]): Block => ({ at: [dx, upper + y, tholos - 0.48], size: [0.12, 0.12, 0.06], color: SHADOW, solid: false })),
  );
  // The footholds the carvers cut up either side of the front as they worked down from the top
  for (const side of [-1, 1]) {
    for (let y = 1.5; y < TOP - 1; y += 1.4) {
      blocks.push(box([side * 11.2 - 0.2 + (y % 2.8 > 1.3 ? 0.5 : 0), side * 11.2 + 0.2 + (y % 2.8 > 1.3 ? 0.5 : 0)], [y, y + 0.22], [T.face - 0.05, T.face], { color: SHADOW, solid: false }));
    }
  }
  return blocks;
}

/** The whole Treasury: rock and rooms, the stair, the pit, and the front. */
export function treasury(): Block[] {
  return [...rockWithRooms(T.mass.rect, rooms(), T.mass.y), ...stair(), ...pit(), ...facade()];
}
