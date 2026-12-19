import { PALETTE } from '@/art/palette';
import type { Block } from '@/world/shared/Blocks';
import { hollow, rect, type Rect, type Room } from '../../carve';
import {
  box, chacMool, DARK, fourStairways, jaguarThrone, OCHRE, PALE, RED, serpentColumn, serpentHead, setDown, SHADE, STONE, terraces,
} from './forms';
import {
  CASTILLO, CASTILLO_FOOT, CASTILLO_INSET, CASTILLO_LAYER, CASTILLO_TOP, INNER, INNER_CHANNEL_TOP, innerRooms, RISE, TREAD, UPPER, upperRooms,
} from './layout';

/*
 * El Castillo, the Temple of Kukulcán: nine terraces, 91 steps up each side and
 * the temple on top, with three doorways on the north between serpent columns,
 * a vestibule and sanctuary behind them and a gallery round three sides. At the
 * foot of the north face, beside the stairway, the tunnel leads in to the stair
 * up the older pyramid inside and its temple, with the Chac Mool and the red
 * jaguar throne.
 */

const [CX, CZ] = CASTILLO.at;
/** A rectangle in El Castillo's own frame, moved to where it stands. */
const here = ({ x, z }: Rect): Rect => ({ x: [x[0] + CX, x[1] + CX], z: [z[0] + CZ, z[1] + CZ] });
const hereRoom = ({ rect: r, y }: Room): Room => ({ rect: here(r), y });

const channel = () => here(rect(INNER.stair.x, [INNER.stair.from - INNER.landing, INNER.stair.from + INNER.stair.steps * TREAD]));

function pyramid(): Block[] {
  const [lowest, highest] = INNER.coreLayers;
  return terraces({
    at: CASTILLO.at,
    half: CASTILLO.half,
    layers: CASTILLO.layers,
    layer: CASTILLO_LAYER,
    inset: CASTILLO_INSET,
    holes: (k) => [
      ...(k === 0 ? [here(INNER.tunnel)] : []),
      ...(k < highest ? [channel()] : []),
      ...(k >= lowest && k < highest ? [here(INNER.core)] : []),
    ],
  });
}

/** The inner stair: a step and a ceiling for each, in the channel cut through the terraces. */
function innerStair(): Block[] {
  const { from, steps } = INNER.stair;
  const x = INNER.stair.x.map((v) => v + CX) as [number, number];
  const blocks: Block[] = [box(x, [INNER.headroom + 0.25, INNER_CHANNEL_TOP], [CZ + from - INNER.landing, CZ + from], { color: SHADE })];
  for (let k = 0; k < steps; k++) {
    const z: [number, number] = [CZ + from + k * TREAD, CZ + from + (k + 1) * TREAD];
    const floor = (k + 1) * RISE;
    blocks.push(
      box(x, [0, floor], z, { color: k % 2 ? SHADE : STONE }),
      box(x, [floor + INNER.headroom, INNER_CHANNEL_TOP], z, { color: SHADE }),
    );
  }
  return blocks;
}

/** The temple of the older pyramid, carved out of the fill that buried it. */
function innerTemple(): Block[] {
  const [lowest, highest] = INNER.coreLayers;
  const y = INNER.floor;
  const blocks = hollow(here(INNER.core), innerRooms().map(hereRoom), [lowest * CASTILLO_LAYER, highest * CASTILLO_LAYER], { color: STONE });
  blocks.push(
    // A red band and a cornice across the older temple's front
    box([CX - 4.5, CX + 4.5], [y + 2.5, y + 2.75], [CZ - 2.35, CZ - 2.2], { color: RED, solid: false }),
    box([CX - 4.5, CX + 4.5], [y + 2.75, y + 2.8], [CZ - 2.45, CZ - 2.2], { color: SHADE, solid: false }),
    // Serpent columns, worn, at the older temple's door
    ...[-1.55, 1.55].flatMap((x) => serpentColumn([CX + x, y, CZ - 2.6], 2.4, [0, -1]).map((block): Block => ({ ...block, solid: false }))),
    ...setDown(chacMool(), [CX + 2.2, y, CZ], 0),
    ...setDown(jaguarThrone(), [CX, y, CZ + 4.2], 0),
  );
  return blocks;
}

/** The temple on top. */
function upperTemple(): Block[] {
  const y = CASTILLO_TOP;
  const { half, room, roof } = UPPER;
  const outline = here(rect([-half, half], [-half, half]));
  const blocks = hollow(outline, upperRooms().map(hereRoom), [y, y + room], { color: STONE, wear: 0.04 });
  const top = y + room;
  blocks.push(
    box([CX - half - 0.2, CX + half + 0.2], [top, top + roof], [CZ - half - 0.2, CZ + half + 0.2], { color: SHADE }),
    box([CX - half - 0.3, CX + half + 0.3], [top - 0.3, top], [CZ - half - 0.3, CZ + half + 0.3], { color: PALE, solid: false }),
    // Two serpent columns divide the north doorway into three
    ...[-1.2, 1.2].flatMap((x) => serpentColumn([CX + x, y, CZ - half + 0.45], UPPER.door, [0, -1])),
    // Square pillars holding up the sanctuary's roof
    ...[-1.1, 1.1].map((x): Block => ({ at: [CX + x, y, CZ + 0.8], size: [0.6, room, 0.6], color: SHADE })),
    // A mask of the rain god over the doorways
    box([CX - 3.8, CX + 3.8], [y + UPPER.door, y + room], [CZ - half - 0.12, CZ - half], { color: PALE, solid: false }),
    ...[-2.6, -0.9, 0.9, 2.6].map((x): Block => ({ at: [CX + x, y + UPPER.door + 0.3, CZ - half - 0.2], size: [0.6, 0.4, 0.12], color: DARK, solid: false })),
  );
  // Merlons round the roof's edge
  for (let i = 0; i < 12; i++) {
    const t = -half + 0.5 + (i * (half * 2 - 1)) / 11;
    for (const [x, z] of [[t, -half], [t, half], [-half, t], [half, t]] as const) {
      blocks.push({ at: [CX + x, top + roof, CZ + z], size: [0.5, 0.6, 0.5], color: STONE, solid: false });
    }
  }
  return blocks;
}

/** The serpent heads at the foot of the north stairway, and a glimpse of the tunnel's mouth. */
function northFoot(): Block[] {
  const foot = CZ - CASTILLO_FOOT;
  const mouth = CZ - CASTILLO.half;
  const [x0, x1] = [CX + INNER.tunnel.x[0], CX + INNER.tunnel.x[1]];
  return [
    ...[-1, 1].flatMap((side) => serpentHead([CX + side * (CASTILLO.stairWidth / 2 + 0.4), 0, foot - 1.1], [0, -1])),
    box([x0 - 0.5, x0], [0, CASTILLO_LAYER + 0.3], [mouth - 0.4, mouth + 0.1], { color: SHADE }),
    box([x1, x1 + 0.35], [0, CASTILLO_LAYER + 0.3], [mouth - 0.4, mouth + 0.1], { color: SHADE }),
    box([x0 - 0.6, x1 + 0.45], [CASTILLO_LAYER - 0.05, CASTILLO_LAYER + 0.4], [mouth - 0.5, mouth + 0.1], { color: OCHRE, solid: false }),
    // A brazier just inside the mouth
    { at: [x0 + 0.3, 0, mouth + 1.4], size: [0.32, 0.5, 0.32], sides: 6, taper: 0.7, color: SHADE, solid: false },
    { at: [x0 + 0.3, 0.5, mouth + 1.4], size: [0.46, 0.16, 0.46], sides: 8, taper: 1.3, color: PALETTE.ink, solid: false },
  ];
}

export const BRAZIER: [number, number, number] = [CX + INNER.tunnel.x[0] + 0.3, 0.6, CZ - CASTILLO.half + 1.4];

export function castillo(): Block[] {
  return [
    ...pyramid(),
    ...fourStairways({ at: CASTILLO.at, top: CASTILLO.topHalf, y: 0, steps: CASTILLO.steps, width: CASTILLO.stairWidth }),
    ...innerStair(),
    ...innerTemple(),
    ...upperTemple(),
    ...northFoot(),
  ];
}

