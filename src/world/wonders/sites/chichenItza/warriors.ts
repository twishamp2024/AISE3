import type { Block } from '@/world/shared/Blocks';
import { carve, hollow } from '../../carve';
import {
  BLUE, box, chacMool, DARK, mural, OCHRE, PALE, pillar, RED, serpentColumn, serpentHead, setDown, SHADE, slab, stairway, STONE, terraces,
} from './forms';
import {
  BURIED, buriedRooms, COLONNADE, THOUSAND, WARRIOR_TEMPLE, WARRIORS, WARRIORS_FOOT, WARRIORS_STEPS, WARRIORS_TOP, WARRIORS_TOP_HALF,
} from './layout';

/*
 * The Temple of the Warriors: four terraces with a stairway up the west face,
 * a Chac Mool at the top and a roofless temple of carved pillars behind
 * serpent columns, with the Northwest Colonnade before it and the Group of
 * the Thousand Columns to the south. Inside, reached by a tunnel from the
 * north face, the Temple of the Chac Mool it was built over, its pillars
 * still painted.
 */

function pyramid(): Block[] {
  const [cx, cz] = WARRIORS.at;
  const blocks = terraces({
    at: WARRIORS.at,
    half: WARRIORS.half,
    layers: WARRIORS.layers,
    layer: WARRIORS.layer,
    inset: WARRIORS.inset,
    holes: (k) => [...(k === 0 ? [BURIED.tunnel] : []), ...(k < 3 ? [BURIED.core] : [])],
  });
  // Carved panels of jaguars and eagles round the terraces
  for (let k = 0; k < WARRIORS.layers; k++) {
    const reach = WARRIORS.half - k * WARRIORS.inset + 0.04;
    for (let t = -reach + 1.5; t < reach - 1; t += 2.6) {
      const y = k * WARRIORS.layer + 0.6;
      const color = Math.round(t) % 2 ? OCHRE : PALE;
      if (Math.abs(t) > WARRIORS.stairWidth / 2 + 1) blocks.push({ at: [cx - reach, y, cz + t], size: [0.06, 1, 1.6], color, solid: false });
      blocks.push(
        { at: [cx + reach, y, cz + t], size: [0.06, 1, 1.6], color, solid: false },
        { at: [cx + t, y, cz + reach], size: [1.6, 1, 0.06], color, solid: false },
      );
      if (t < -2.8 || t > 0.6) blocks.push({ at: [cx + t, y, cz - reach], size: [1.6, 1, 0.06], color, solid: false });
    }
  }
  return blocks;
}

function westStair(): Block[] {
  const [cx, cz] = WARRIORS.at;
  return [
    ...stairway({ at: WARRIORS.at, top: WARRIORS_TOP_HALF, y: WARRIORS.base, steps: WARRIORS_STEPS, width: WARRIORS.stairWidth, toward: '+x' }),
    ...[-1, 1].flatMap((side) => serpentHead([WARRIORS_FOOT - 1, WARRIORS.base, cz + side * (WARRIORS.stairWidth / 2 + 0.4)], [-1, 0], 0.8)),
    // The low platform the colonnade stands on, and its pillars
    slab(COLONNADE.platform, [0, WARRIORS.base], { color: PALE }),
    ...COLONNADE.xs.flatMap((x) => COLONNADE.zs.flatMap((z) => pillar([x, WARRIORS.base, z], 3.6))),
    // Standard-bearers at the top of the stair
    ...[-1, 1].map((side): Block => ({ at: [cx - 10.6, WARRIORS_TOP, cz + side * 3.3], size: [0.5, 1.2, 0.5], color: SHADE, solid: false })),
  ];
}

/** The temple on top: its roof is long gone, leaving the walls, the serpent columns and the carved pillars. */
function temple(): Block[] {
  const y = WARRIORS_TOP;
  const { outline, hall, wall, door } = WARRIOR_TEMPLE;
  return [
    ...carve(outline, [hall, door], [y, y + wall], { color: STONE, wear: 0.05 }),
    box(outline.x, [y + wall, y + wall + 0.4], [outline.z[0], hall.z[0]], { color: SHADE, solid: false }),
    box(outline.x, [y + wall, y + wall + 0.4], [hall.z[1], outline.z[1]], { color: SHADE, solid: false }),
    ...[42.4, 45.6].flatMap((z) => serpentColumn([83.5, y, z], 3.4, [-1, 0])),
    ...[87.5, 91.5, 95.5].flatMap((x) => [40.5, 47.5].flatMap((z) => pillar([x, y, z], 3.2))),
    // The altar slab at the back, held up by small Atlantean figures
    box([98, 99.6], [y + 0.75, y + 0.95], [41, 47], { color: PALE }),
    ...[41.5, 43, 44.5, 46, 47 - 0.5].map((z): Block => ({ at: [98.8, y, z], size: [0.4, 0.75, 0.4], color: SHADE })),
    ...setDown(chacMool(), [82, y, 48.6], 3),
  ];
}

/** The buried Temple of the Chac Mool, its painted pillars and its own Chac Mool. */
function buried(): Block[] {
  const y = BURIED.floor;
  const painted = (x: number, z: number): Block[] => [
    { at: [x, y, z], size: [0.7, 3.3, 0.7], color: STONE },
    ...[0.3, 1.1, 1.9].map((at, i): Block => ({ at: [x, y + at, z], size: [0.74, 0.6, 0.74], color: [RED, BLUE, OCHRE][i], solid: false })),
  ];
  return [
    ...hollow(BURIED.core, buriedRooms(), [0, 3 * WARRIORS.layer], { color: STONE }),
    ...[87.5, 96.5].flatMap((x) => [40, 42].flatMap((z) => painted(x, z))),
    ...[89, 95].flatMap((x) => painted(x, 47.3)),
    ...setDown(chacMool(), [95, y, 39.5], 0),
    ...mural([85, 38], [99, 38], [y + 0.5, y + 2.8], [0, 0.03], [RED, BLUE, OCHRE, PALE, BLUE]),
    ...mural([86, 50], [98, 50], [y + 0.5, y + 2.8], [0, -0.03], [BLUE, RED, OCHRE, RED]),
    // Timbers holding the tunnel's roof
    ...[29, 31, 33].map((z): Block => box([BURIED.tunnel.x[0], BURIED.tunnel.x[1]], [2.25, 2.45], [z - 0.15, z + 0.15], { color: DARK, solid: false })),
  ];
}

/** The Group of the Thousand Columns, south of the temple: rows of round columns that once held up a roof. */
function thousand(): Block[] {
  return THOUSAND.xs.flatMap((x) => THOUSAND.zs.flatMap((z): Block[] => [
    { at: [x, 0, z], size: [0.9, 3.2, 0.9], sides: 8, color: STONE },
    { at: [x, 3.2, z], size: [1.2, 0.35, 1.2], color: SHADE, solid: false },
  ]));
}

export function warriors(): Block[] {
  return [...pyramid(), ...westStair(), ...temple(), ...buried(), ...thousand(), ...frame()];
}

/** The tunnel's mouth in the north face. */
function frame(): Block[] {
  const { x } = BURIED.tunnel;
  const face = WARRIORS.at[1] - WARRIORS.half;
  return [
    box([x[0] - 0.4, x[0]], [0, 2.8], [face - 0.3, face + 0.05], { color: SHADE }),
    box([x[1], x[1] + 0.4], [0, 2.8], [face - 0.3, face + 0.05], { color: SHADE }),
    box([x[0] - 0.5, x[1] + 0.5], [2.4, 2.9], [face - 0.4, face + 0.05], { color: SHADE, solid: false }),
  ];
}
