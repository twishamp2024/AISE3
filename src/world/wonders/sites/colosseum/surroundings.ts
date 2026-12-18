import { PALETTE } from '@/art/palette';
import { blockSpanning, type Block } from '@/world/shared/Blocks';
import { L0, NORTH, PODIUM, polar, SLAB } from './layout';

/*
 * Around the amphitheatre: the base of the colossal statue it took its name
 * from, the Arch of Constantine, the paved square, and the cross on the
 * arena's edge.
 */

const TRAVERTINE = PALETTE.travertine;
const SHADE = PALETTE.travertineShade;

/** The Colossus of Nero's base, as its outline is marked in the paving today. */
export const COLOSSUS = { x: -62, z: -26, half: 4.4 };
/** The Arch of Constantine, west-south-west, facing along the triumphal way. */
export const ARCH = { x: -66, z: 26 };

function colossus(): Block[] {
  const { x, z, half } = COLOSSUS;
  return [
    blockSpanning([x - half, x + half], [L0 - SLAB, L0 + 0.35], [z - half, z + half], { color: PALETTE.romanBrick, wear: 0.05 }),
    blockSpanning([x - half + 0.8, x + half - 0.8], [L0 + 0.35, L0 + 0.6], [z - half + 0.8, z + half - 0.8], { color: PALETTE.pitEarth, solid: false }),
  ];
}

/** Three arches between four columns, under an attic: half size like everything here. */
function arch(): Block[] {
  const { x, z } = ARCH;
  const depth: [number, number] = [z - 2.2, z + 2.2];
  const blocks: Block[] = [
    // Piers either side of the central arch and the two side arches
    ...[-6.5, -3.2, 3.2, 6.5].map((dx, k) =>
      blockSpanning(k % 3 === 0 ? [x + dx - 0.9, x + dx + 0.9] : [x + dx - 1.1, x + dx + 1.1], [L0, 10.5], depth, { color: TRAVERTINE }),
    ),
    blockSpanning([x - 2.1, x + 2.1], [7.4, 10.5], depth, { color: TRAVERTINE }),
    blockSpanning([x - 5.4, x - 4.3], [4.6, 10.5], depth, { color: TRAVERTINE }),
    blockSpanning([x + 4.3, x + 5.4], [4.6, 10.5], depth, { color: TRAVERTINE }),
    blockSpanning([x - 7.6, x + 7.6], [10.5, 11.0], [depth[0] - 0.3, depth[1] + 0.3], { color: SHADE }),
    blockSpanning([x - 7.4, x + 7.4], [11.0, 14.6], depth, { color: SHADE, solid: false }),
    blockSpanning([x - 2.4, x + 2.4], [11.8, 13.6], [depth[1], depth[1] + 0.06], { color: PALETTE.marble, solid: false }),
  ];
  // Free-standing columns in front of the piers, with statues of Dacian captives above them
  for (const side of [-1, 1]) {
    for (const dx of [-6.5, -3.2, 3.2, 6.5]) {
      const cz = z + side * 2.7;
      blocks.push(
        { at: [x + dx, L0, cz], size: [0.8, 0.8, 0.8], color: SHADE },
        { at: [x + dx, 0.8, cz], size: [0.6, 9.2, 0.6], sides: 8, color: PALETTE.marble, solid: false },
        { at: [x + dx, 11.0, cz], size: [0.5, 1.9, 0.45], color: PALETTE.marbleShade, solid: false },
      );
    }
  }
  return blocks;
}

/** The bronze cross set up on the north edge of the arena in memory of martyrs who may never have died there. */
function cross(): Block[] {
  const [x, , z] = polar(NORTH + 0.06, PODIUM[1] + 0.9, 0);
  return [
    { at: [x, L0, z], size: [1.2, 0.5, 1.2], color: PALETTE.marbleShade },
    { at: [x, 0.5, z], size: [0.22, 4.6, 0.22], color: PALETTE.bronzeShade, solid: false },
    { at: [x, 3.6, z], size: [1.8, 0.22, 0.22], color: PALETTE.bronzeShade, solid: false },
  ];
}

/** Paving round the building, out to the street: the Piazza del Colosseo. */
function paving(): Block[] {
  const blocks: Block[] = [];
  // A band round the outer face, wide enough for the pillar stones that once ringed it
  for (let k = 0; k < 80; k += 2) {
    const angle = ((k + 1) * Math.PI * 2) / 80;
    const [x, , z] = polar(angle, -10, 0);
    blocks.push({ at: [x, L0, z], size: [0.6, 1.4, 0.6], color: TRAVERTINE, wear: 0.08 });
  }
  return blocks;
}

export function surroundings(): Block[] {
  return [...colossus(), ...arch(), ...cross(), ...paving()];
}
