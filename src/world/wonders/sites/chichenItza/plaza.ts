import { PALETTE } from '@/art/palette';
import type { Block } from '@/world/shared/Blocks';
import { stairs } from '../../build';
import { carve, hollow, rect } from '../../carve';
import {
  BLUE, BONE, box, DARK, fourStairways, jaguarThrone, mural, OCHRE, PALE, pillar, RED, serpentColumn, serpentHead, setDown, SHADE, slab, STONE,
} from './forms';
import {
  BALL, CENOTE, CENOTE_PLATFORM, EAGLES, JAGUAR, jaguarRooms, LOWER_JAGUAR, NORTH_TEMPLE, RISE, SACBE, SOUTH_TEMPLE, TREAD, TZOMPANTLI, VENUS, type XZ,
} from './layout';

/*
 * The Great Platform round El Castillo: the Platform of Venus, the Platform
 * of the Eagles and Jaguars and the skull rack, the Great Ball Court with its
 * temples, and the causeway north to the Sacred Cenote.
 */

/** A square platform with a stairway up each side and carved panels between them. */
function dancePlatform({ at: [cx, cz], half, height }: { at: XZ; half: number; height: number }, panel: readonly string[], stairWidth: number): Block[] {
  const steps = Math.round(height / RISE);
  const blocks: Block[] = [
    box([cx - half, cx + half], [0, height], [cz - half, cz + half], { color: STONE, wear: 0.05 }),
    box([cx - half - 0.15, cx + half + 0.15], [height - 0.3, height - 0.02], [cz - half - 0.15, cz + half + 0.15], { color: SHADE, solid: false }),
    ...fourStairways({ at: [cx, cz], top: half, y: 0, steps, width: stairWidth }),
  ];
  // Panels on each face either side of the stairway
  const reach = (half + stairWidth / 2) / 2 + 0.4;
  for (const side of [-1, 1]) {
    for (const [i, offset] of [-reach, reach].entries()) {
      const color = panel[(i + (side > 0 ? 1 : 0)) % panel.length];
      blocks.push(
        { at: [cx + offset, 0.4, cz + side * (half + 0.03)], size: [1.6, height - 0.9, 0.08], color, solid: false },
        { at: [cx + side * (half + 0.03), 0.4, cz + offset], size: [0.08, height - 0.9, 1.6], color, solid: false },
      );
    }
  }
  return blocks;
}

function venus(): Block[] {
  const [cx, cz] = VENUS.at;
  return [
    ...dancePlatform(VENUS, [OCHRE, BLUE], 3),
    ...[-1, 1].flatMap((side) => serpentHead([cx + side * 1.9, 0, cz - VENUS.half - VENUS.height / RISE * TREAD - 0.9], [0, -1], 0.6)),
  ];
}

const eagles = () => dancePlatform(EAGLES, [OCHRE, PALE, RED], 2.4);

/** The skull rack: a long low platform whose sides are carved with rows of skulls on stakes. */
function tzompantli(): Block[] {
  const { x, z, height, stair } = TZOMPANTLI;
  const blocks: Block[] = [
    box(x, [0, height], z, { color: STONE, wear: 0.05 }),
    box([x[0] - 0.15, x[1] + 0.15], [height - 0.25, height - 0.02], [z[0] - 0.15, z[1] + 0.15], { color: SHADE, solid: false }),
    ...stairs({ x: (stair[0] + stair[1]) / 2, z: z[1] + (height / RISE) * TREAD, toward: '-z', y: 0, steps: height / RISE, rise: RISE, tread: TREAD, width: stair[1] - stair[0], color: PALE }),
  ];
  for (const level of [0.25, 0.7, 1.15]) {
    for (let px = x[0] + 0.4; px < x[1] - 0.2; px += 0.55) {
      blocks.push({ at: [px, level, z[0] - 0.08], size: [0.36, 0.34, 0.16], color: BONE, solid: false });
      if (px < stair[0] - 0.3 || px > stair[1] + 0.3) blocks.push({ at: [px, level, z[1] + 0.08], size: [0.36, 0.34, 0.16], color: BONE, solid: false });
    }
    for (let pz = z[0] + 0.4; pz < z[1] - 0.2; pz += 0.55) {
      for (const px of [x[0] - 0.08, x[1] + 0.08]) blocks.push({ at: [px, level, pz], size: [0.16, 0.34, 0.36], color: BONE, solid: false });
    }
  }
  return blocks;
}

/** The Great Ball Court: two long walls with a sloping bench along each, a ring high on each, and temples at the ends. */
function ballCourt(): Block[] {
  const { west, east, wall, bench, ring } = BALL;
  const blocks: Block[] = [
    slab(west, [0, wall], { color: STONE, wear: 0.05 }),
    slab(east, [0, wall], { color: STONE, wear: 0.05 }),
    box([west.x[1], west.x[1] + bench.depth], [0, bench.height], west.z, { color: PALE }),
    box([east.x[0] - bench.depth, east.x[0]], [0, bench.height], east.z, { color: PALE }),
  ];
  for (const [face, out] of [[west.x[1], 1], [east.x[0], -1]] as const) {
    // The ring, high on the wall, set upright facing the alley
    blocks.push(
      { at: [face + out * 0.2, ring.y - 0.7, ring.z], size: [1.5, 0.35, 1.5], sides: 12, tilt: [0, Math.PI / 2], color: SHADE, solid: false },
      { at: [face + out * 0.25, ring.y - 0.25, ring.z], size: [0.5, 0.45, 0.5], sides: 8, tilt: [0, Math.PI / 2], color: DARK, solid: false },
      // The reliefs on the benches: two files of players meeting at a ball, one beheaded
      ...[2, 14, 25, 36, 48].map((pz): Block => ({ at: [face + out * (bench.depth + 0.04), 0.15, pz], size: [0.08, bench.height - 0.3, 3.2], color: SHADE, solid: false })),
      ...[2, 14, 25, 36, 48].map((pz): Block => ({ at: [face + out * (bench.depth + 0.07), 0.45, pz], size: [0.06, 0.5, 0.5], sides: 8, color: DARK, solid: false })),
    );
  }
  // The coping along each wall top
  for (const r of [west, east]) blocks.push(box([r.x[0] - 0.12, r.x[1] + 0.12], [wall - 0.35, wall - 0.03], [r.z[0] - 0.12, r.z[1] + 0.12], { color: SHADE, solid: false }));
  return [...blocks, ...northTemple(), ...southTemple(), ...upperJaguar(), ...lowerJaguar()];
}

/** The North Temple, the Temple of the Bearded Man, where a whisper carries the length of the court. */
function northTemple(): Block[] {
  const { platform, height, outline, room } = NORTH_TEMPLE;
  const top = height + 3.2;
  return [
    slab(platform, [0, height], { color: STONE }),
    ...stairs({ x: -68, z: platform.z[1] + (height / RISE) * TREAD, toward: '-z', y: 0, steps: height / RISE, rise: RISE, tread: TREAD, width: 4, color: PALE }),
    ...hollow(outline, [{ rect: room, y: [height, top] }, { rect: rect([-70, -66], [-24.7, -22.9]), y: [height, height + 2.6] }], [height, top], { color: STONE }),
    { at: [-68, height, -23.6], size: [0.6, 2.6, 0.6], sides: 8, color: SHADE },
    box([outline.x[0] - 0.2, outline.x[1] + 0.2], [top, top + 0.6], [outline.z[0] - 0.2, outline.z[1] + 0.2], { color: SHADE }),
    ...mural([room.x[0], room.z[0]], [room.x[1], room.z[0]], [height + 0.6, height + 2.6], [0, 0.03], [PALE, SHADE, OCHRE]),
  ];
}

function southTemple(): Block[] {
  const { platform, height } = SOUTH_TEMPLE;
  return [
    slab(platform, [0, height], { color: STONE }),
    ...stairs({ x: -68, z: platform.z[0] - (height / RISE) * TREAD, toward: '+z', y: 0, steps: height / RISE, rise: RISE, tread: TREAD, width: 6, color: PALE }),
    ...[-73, -70.5, -68, -65.5, -63].flatMap((x) => pillar([x, height, 70.5], 3.2, { solid: false })),
  ];
}

/** The Upper Temple of the Jaguars on the east wall, its portico facing the court between serpent columns. */
function upperJaguar(): Block[] {
  const y = BALL.wall;
  const { outline, stair } = JAGUAR;
  const top = y + 3.4;
  return [
    ...hollow(outline, jaguarRooms(), [y, top], { color: STONE }),
    box([outline.x[0] - 0.2, outline.x[1] + 0.2], [top, top + 0.7], [outline.z[0] - 0.2, outline.z[1] + 0.2], { color: SHADE }),
    // A frieze of jaguars walking round the top
    ...Array.from({ length: 10 }, (_, i): Block => ({ at: [outline.x[0] - 0.12, top + 0.15, outline.z[0] + 0.9 + i * 1.15], size: [0.06, 0.35, 0.8], color: OCHRE, solid: false })),
    ...[44.8, 47.2].flatMap((z) => serpentColumn([-57.1, y, z], 2.6, [-1, 0])),
    // Battle scenes painted on the inner room's walls
    ...mural([-54.2, 41.5], [-54.2, 44.6], [y + 0.5, y + 2.9], [0.03, 0], [RED, BLUE, OCHRE, PALE]),
    ...mural([-54.2, 47.4], [-54.2, 50.5], [y + 0.5, y + 2.9], [0.03, 0], [BLUE, OCHRE, RED, PALE]),
    ...mural([-52, 41.5], [-52, 50.5], [y + 0.5, y + 2.9], [-0.03, 0], [OCHRE, RED, BLUE, PALE, RED]),
    // The stair up the end of the wall
    ...stairs({ x: stair.x, z: stair.foot, toward: '-z', y: 0, steps: BALL.wall / RISE, rise: RISE, tread: TREAD, width: stair.width, color: ({ center }) => (Math.round(center.y / RISE) % 2 ? STONE : PALE) }),
  ];
}

/** The Lower Temple of the Jaguars, against the outside of the east wall, its walls covered in reliefs. */
function lowerJaguar(): Block[] {
  const { outline, room, height } = LOWER_JAGUAR;
  return [
    ...carve(outline, [room], [0, height], { color: STONE }),
    box([outline.x[0] - 0.1, outline.x[1] + 0.2], [height, height + 0.7], [outline.z[0] - 0.2, outline.z[1] + 0.2], { color: SHADE }),
    ...[46.6, 49.4].flatMap((z) => pillar([-45.5, 0, z], height)),
    ...mural([room.x[0], room.z[0]], [room.x[0], room.z[1]], [0.4, height - 0.4], [0.03, 0], [PALE, OCHRE, SHADE, PALE]),
    ...mural([room.x[0], room.z[0]], [room.x[1] - 0.6, room.z[0]], [0.4, height - 0.4], [0, 0.03], [OCHRE, PALE]),
    ...mural([room.x[0], room.z[1]], [room.x[1] - 0.6, room.z[1]], [0.4, height - 0.4], [0, -0.03], [PALE, OCHRE]),
    // The jaguar throne at the door
    ...setDown(jaguarThrone(), [-46.5, 0, 48], 3).map((block): Block => ({ ...block, color: block.color === RED ? OCHRE : block.color })),
  ];
}

/** The white causeway north to the Sacred Cenote, and the platform on its rim. */
function sacbe(): Block[] {
  const { x, z, height } = SACBE;
  const p = CENOTE_PLATFORM;
  return [
    box(x, [0, height], z, { color: PALE }),
    ...[x[0], x[1]].map((edge): Block => box([edge - 0.15, edge + 0.15], [0, height + 0.08], z, { color: STONE, solid: false })),
    box(p.x, [CENOTE.floor, p.height], p.z, { color: PALETTE.limestone, wear: 0.06 }),
    // A low wall round the platform's lip, and the ruin of the little building that stood on it
    box([p.x[0], p.x[1]], [p.height, p.height + 0.55], [p.z[0], p.z[0] + 0.4], { color: STONE }),
    box([p.x[0], p.x[0] + 0.4], [p.height, p.height + 0.55], [p.z[0], p.z[1]], { color: STONE }),
    box([p.x[1] - 0.4, p.x[1]], [p.height, p.height + 0.55], [p.z[0], p.z[1]], { color: STONE }),
    box([p.x[0] + 0.4, p.x[0] + 2.4], [p.height, p.height + 1.6], [p.z[0] + 0.4, p.z[0] + 1.2], { color: SHADE }),
    box([p.x[1] - 2.4, p.x[1] - 0.4], [p.height, p.height + 1.2], [p.z[0] + 0.4, p.z[0] + 1.2], { color: SHADE }),
    { at: [CENOTE.at[0], CENOTE.water, CENOTE.at[1]], size: [CENOTE.radius * 2 - 2, 0.2, CENOTE.radius * 2 - 2], sides: 20, color: '#3f8f74', solid: false },
  ];
}

export function plaza(): Block[] {
  return [...venus(), ...eagles(), ...tzompantli(), ...ballCourt(), ...sacbe()];
}
