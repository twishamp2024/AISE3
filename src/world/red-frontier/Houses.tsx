import { CylinderGeometry } from 'three';
import { merge, paint, place, taperedBox, type FacetInfo } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import type { Rect } from '@/lib/geometry2d';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Find } from '@/systems/inventory/Find';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { Lantern } from '@/world/shared/Lantern';
import { rockGeometry } from '@/world/shared/plantGeometry';
import { wallBlocks, type Opening } from '@/world/shared/walls';
import { HOME, HOME_ROOF, MEETING_HEIGHT, MEETING_HOUSE, ROOF_STAIRS, WALL } from './settlementLayout';

/** Sun-baked earth: pale on top, warmer on the sides. */
const adobe = ({ normal }: FacetInfo) =>
  normal.y > 0.7 ? PALETTE.desertHorizon : normal.y < -0.5 ? PALETTE.adobeShade : PALETTE.adobe;

const look = { color: adobe };
const THICKNESS = WALL;
const FLOOR = 0.1;

interface HouseSpec extends Rect {
  height: number;
  north?: readonly Opening[];
  south?: readonly Opening[];
  east?: readonly Opening[];
  west?: readonly Opening[];
}

/** Four walls and a floor. */
function shell({ minX, maxX, minZ, maxZ, height, north, south, east, west }: HouseSpec): Block[] {
  const half = THICKNESS / 2;
  const common = { thickness: THICKNESS, height, look };
  // Hidden inside each corner, so no sunlight slips in where two walls meet.
  const corners = [minX, maxX - THICKNESS].flatMap((x) =>
    [[minZ, minZ + 0.6], [maxZ - 0.6, maxZ]].map(([near, far]) =>
      blockSpanning([x + 0.03, x + THICKNESS - 0.03], [0, height], [near + 0.1, far - 0.1], { ...look, solid: false }),
    ),
  );
  return [
    blockSpanning([minX, maxX], [-0.5, FLOOR], [minZ, maxZ], { color: PALETTE.adobeFloor }),
    ...corners,
    ...wallBlocks({ ...common, along: 'x', from: minX, to: maxX, at: minZ + half, openings: north }),
    ...wallBlocks({ ...common, along: 'x', from: minX, to: maxX, at: maxZ - half, openings: south }),
    ...wallBlocks({ ...common, along: 'z', from: minZ + THICKNESS, to: maxZ - THICKNESS, at: minX + half, openings: west }),
    ...wallBlocks({ ...common, along: 'z', from: minZ + THICKNESS, to: maxZ - THICKNESS, at: maxX - half, openings: east }),
  ];
}

const windowAt = (center: number, width = 0.95): Opening => ({
  from: center - width / 2, to: center + width / 2, sill: 1.15, top: 2.1,
});
const doorAt = (center: number): Opening => ({ from: center - 0.75, to: center + 0.75, top: 2.35 });

/** Ends of the roof beams, which always show on houses like these. */
const beamEnds = (from: number, to: number, count: number, y: number, z: number): Block[] =>
  Array.from({ length: count }, (_, index): Block => ({
    at: [from + ((index + 0.5) / count) * (to - from), y, z],
    size: [0.2, 0.2, 0.75],
    color: PALETTE.woodDark,
    solid: false,
  }));

const lintel = (x: number, y: number, z: number, width: number, turned = false): Block => ({
  at: [x, y, z],
  size: turned ? [THICKNESS + 0.1, 0.2, width] : [width, 0.2, THICKNESS + 0.1],
  color: PALETTE.woodDark,
  solid: false,
});

/** A plank door, standing open. `at` is its hinge. */
const openDoor = (x: number, z: number, yaw: number): Block => {
  const width = 1.3;
  return {
    at: [x + (Math.cos(yaw) * width) / 2, FLOOR, z - (Math.sin(yaw) * width) / 2],
    size: [width, 2.15, 0.09],
    yaw,
    color: PALETTE.turquoise,
    wear: 0.015,
  };
};

const parapet = (x: readonly [number, number], z: readonly [number, number], y: number, height = 0.45) =>
  blockSpanning(x, [y, y + height], z, { color: adobe, wear: 0.06 });

/**
 * A flat roof. Shadows are cast by undersides, so a second, hidden one sits
 * higher than the ceiling to stop sunlight leaking in along the walls.
 */
const flatRoof = ({ minX, maxX, minZ, maxZ }: Rect, bottom: number, top: number): Block[] => [
  blockSpanning([minX, maxX], [bottom, top], [minZ, maxZ], look),
  blockSpanning([minX, maxX], [bottom + 0.08, top - 0.08], [minZ, maxZ], { ...look, solid: false }),
];

const M = MEETING_HOUSE;
const ROOF = 0.3;
const BELL_PEG = 2.05;
const MEETING_BLOCKS: Block[] = [
  ...shell({
    ...M, height: MEETING_HEIGHT,
    south: [windowAt(-2.5), doorAt(0), windowAt(2.5)],
    east: [windowAt(-6.1)],
    west: [windowAt(-6.1)],
  }),
  ...flatRoof(M, MEETING_HEIGHT, MEETING_HEIGHT + ROOF),
  parapet([M.minX, M.maxX], [M.maxZ - 0.35, M.maxZ], MEETING_HEIGHT + ROOF),
  parapet([M.minX, M.maxX], [M.minZ, M.minZ + 0.35], MEETING_HEIGHT + ROOF),
  parapet([M.minX, M.minX + 0.35], [M.minZ + 0.35, M.maxZ - 0.35], MEETING_HEIGHT + ROOF),
  parapet([M.maxX - 0.35, M.maxX], [M.minZ + 0.35, M.maxZ - 0.35], MEETING_HEIGHT + ROOF),
  // A stepped gable over the door
  parapet([-1.5, 1.5], [M.maxZ - 0.35, M.maxZ], MEETING_HEIGHT + ROOF + 0.4, 0.55),
  ...beamEnds(M.minX + 0.3, M.maxX - 0.3, 7, MEETING_HEIGHT - 0.28, M.maxZ + 0.2),
  ...[-2.5, 0, 2.5].map((x) => lintel(x, x ? 2.1 : 2.35, M.maxZ - THICKNESS / 2, x ? 1.3 : 1.9)),
  openDoor(-0.72, M.maxZ + 0.05, -1.9),
  // Long table with benches
  { at: [0, 0.82, -6.2], size: [3.4, 0.1, 1], color: PALETTE.wood },
  ...[-1.4, 1.4].map((x): Block => ({ at: [x, FLOOR, -6.2], size: [0.14, 0.72, 0.8], color: PALETTE.woodDark })),
  ...[-7.15, -5.25].map((z): Block => ({ at: [0, FLOOR, z], size: [2.9, 0.42, 0.34], color: PALETTE.woodDark })),
  // Shelves along the back wall
  { at: [-2.9, 1.3, -8.2], size: [1.5, 0.07, 0.35], color: PALETTE.wood, solid: false },
  { at: [-2.9, 1.85, -8.2], size: [1.5, 0.07, 0.35], color: PALETTE.wood, solid: false },
  { at: [-3.35, 1.37, -8.2], size: [0.24, 0.3, 0.24], sides: 7, taper: 0.7, color: PALETTE.turquoise, solid: false },
  { at: [-2.95, 1.37, -8.2], size: [0.2, 0.24, 0.2], sides: 7, taper: 0.8, color: PALETTE.canvasShade, solid: false },
  { at: [-2.5, 1.37, -8.2], size: [0.26, 0.2, 0.26], sides: 7, taper: 1.15, color: PALETTE.canvas, solid: false },
  { at: [-2.7, 1.92, -8.2], size: [0.3, 0.26, 0.26], sides: 7, taper: 0.7, color: PALETTE.rustDeep, solid: false },
  // A peg for the bells
  { at: [0, BELL_PEG, M.minZ + THICKNESS + 0.08], size: [0.06, 0.06, 0.2], color: PALETTE.woodDark, solid: false },
  // Woven hanging, in bands
  ...[PALETTE.canvasShade, PALETTE.canvas, PALETTE.turquoise, PALETTE.canvas, PALETTE.canvasShade].map(
    (color, index): Block => ({
      at: [2.3, 1.05 + index * 0.26, M.minZ + THICKNESS + 0.03], size: [1.9, 0.26, 0.05], color, solid: false,
    }),
  ),
];

const H = HOME;
const STAIR_TOP = H.minX + 0.25;
const HOME_STAIRS = Array.from({ length: ROOF_STAIRS.steps }, (_, index): Block => {
  // The last step is level with the roof, at the western corner.
  const near = STAIR_TOP + (ROOF_STAIRS.steps - 1 - index) * ROOF_STAIRS.tread;
  return blockSpanning(
    [near, near + ROOF_STAIRS.tread],
    [-0.4, (index + 1) * ROOF_STAIRS.rise],
    [H.maxZ, H.maxZ + ROOF_STAIRS.width],
    look,
  );
});

const HOME_BLOCKS: Block[] = [
  ...shell({ ...H, height: HOME_ROOF - 0.28, north: [windowAt(-7.4)], east: [doorAt(0.6), windowAt(2.9)] }),
  ...flatRoof(H, HOME_ROOF - 0.28, HOME_ROOF),
  ...HOME_STAIRS,
  parapet([H.minX, H.maxX], [H.minZ, H.minZ + 0.32], HOME_ROOF, 0.6),
  parapet([H.maxX - 0.32, H.maxX], [H.minZ + 0.32, H.maxZ], HOME_ROOF, 0.6),
  parapet([H.minX, H.minX + 0.32], [H.minZ + 0.32, H.maxZ - 1.3], HOME_ROOF, 0.6),
  parapet([H.minX + 1.5, H.maxX - 0.32], [H.maxZ - 0.32, H.maxZ], HOME_ROOF, 0.6),
  lintel(H.maxX - THICKNESS / 2, 2.35, 0.6, 1.9, true),
  lintel(H.maxX - THICKNESS / 2, 2.1, 2.9, 1.3, true),
  openDoor(H.maxX + 0.05, -0.12, 0.35),
  // Canopy on the roof, with a bench beneath
  ...[[-8.9, -0.5], [-6, -0.5], [-8.9, 2], [-6, 2]].map(([x, z]): Block => ({
    at: [x, HOME_ROOF, z], size: [0.12, 2.3, 0.12], color: PALETTE.woodDark,
  })),
  ...Array.from({ length: 6 }, (_, index): Block => ({
    at: [-9 + index * 0.62, HOME_ROOF + 2.3, 0.75], size: [0.62, 0.07, 3.1],
    color: index % 2 ? PALETTE.canvas : PALETTE.canvasShade,
  })),
  { at: [-7.45, HOME_ROOF, -0.45], size: [2.4, 0.44, 0.5], color: PALETTE.wood },
  // Bed, rug, stove and a little table
  { at: [-8.65, FLOOR, 2.9], size: [1.1, 0.4, 1.9], color: PALETTE.woodDark },
  { at: [-8.65, FLOOR + 0.4, 2.75], size: [1.05, 0.14, 1.6], color: PALETTE.turquoise },
  { at: [-8.65, FLOOR + 0.4, 3.6], size: [0.8, 0.18, 0.35], color: PALETTE.canvas, solid: false },
  { at: [-7, FLOOR, 1.1], size: [1.6, 0.025, 2.1], color: PALETTE.canvasShade, solid: false },
  { at: [-7, FLOOR + 0.02, 1.1], size: [1, 0.02, 1.5], color: PALETTE.canvas, solid: false },
  { at: [-8.9, FLOOR, -0.25], size: [0.9, 0.75, 0.8], taper: 0.85, color: adobe, wear: 0.03 },
  { at: [-8.9, 0.85, -0.25], size: [0.3, 0.22, 0.3], sides: 8, taper: 0.75, color: PALETTE.iron, solid: false },
  { at: [-8.95, FLOOR, 1.25], size: [0.65, 0.6, 0.65], color: PALETTE.wood },
];

/** The eastern house has lost its roof, and the desert has moved in. */
const R = { minX: 5.1, maxX: 9.5, minZ: -2.4, maxZ: 2.8 };
const RUIN_BLOCKS: Block[] = [
  ...wallBlocks({
    along: 'z', from: R.minZ, to: R.maxZ, at: R.minX + 0.2, thickness: 0.4, height: 2.5, openings: [doorAt(-0.6), windowAt(1.6)],
    look: { color: adobe, wear: 0.02 },
  }),
  blockSpanning([R.minX, 7.6], [-0.4, 1.9], [R.minZ, R.minZ + 0.4], { color: adobe, wear: 0.06 }),
  blockSpanning([7.6, R.maxX], [-0.4, 0.8], [R.minZ, R.minZ + 0.4], { color: adobe, wear: 0.08 }),
  blockSpanning([R.maxX - 0.4, R.maxX], [-0.4, 1.3], [R.minZ + 0.4, 0.6], { color: adobe, wear: 0.08 }),
  blockSpanning([5.5, 7.2], [-0.4, 2.1], [R.maxZ - 0.4, R.maxZ], { color: adobe, wear: 0.06 }),
  { at: [8.1, 0.1, 0.1], size: [0.2, 0.2, 3.6], yaw: 0.5, tilt: [0.2, 0], color: PALETTE.woodDark },
];

function bookAndCups() {
  return merge([
    place(paint(taperedBox([0.46, 0.34], [0.46, 0.34], 0.05), PALETTE.turquoise), { at: [0, 0, 0] }),
    place(paint(taperedBox([0.21, 0.31], [0.2, 0.31], 0.03), PALETTE.petalWhite), { at: [-0.11, 0.05, 0] }),
    place(paint(taperedBox([0.21, 0.31], [0.2, 0.31], 0.03), PALETTE.petalWhite), { at: [0.11, 0.05, 0] }),
    ...[-1.2, -0.75, 0.9].map((x, index) =>
      place(paint(new CylinderGeometry(0.06, 0.045, 0.12, 7), index % 2 ? PALETTE.turquoise : PALETTE.canvasShade), {
        at: [x, 0.06, index % 2 ? 0.2 : -0.2],
      }),
    ),
  ]);
}

/** A row of small clay animals on the table by the bed. */
function clayAnimals() {
  return merge(
    [0, 1, 2, 3].flatMap((index) => {
      const size = 1 - index * 0.17;
      const x = -0.22 + index * 0.14;
      const body = (shape: readonly [number, number, number], at: readonly [number, number, number]) =>
        place(
          paint(taperedBox([shape[0] * size, shape[2] * size], [shape[0] * size, shape[2] * size], shape[1] * size),
            index % 2 ? PALETTE.mesaLight : PALETTE.rustDeep),
          { at: [x + at[0] * size, at[1] * size, at[2] * size] },
        );
      return [
        body([0.05, 0.07, 0.13], [0, 0.05, 0]),
        body([0.05, 0.06, 0.06], [0, 0.11, 0.08]),
        ...[-0.045, 0.045].map((z) => body([0.045, 0.05, 0.025], [0, 0, z])),
      ];
    }),
  );
}

export function Houses() {
  const book = useDisposable(bookAndCups);
  const animals = useDisposable(clayAnimals);
  return (
    <>
      <Blocks blocks={MEETING_BLOCKS} />
      <Blocks blocks={HOME_BLOCKS} />
      <Blocks blocks={RUIN_BLOCKS} />
      {/* Sand that has drifted into the open house */}
      <Grove
        geometry={() => rockGeometry(PALETTE.rustLight, PALETTE.rust, PALETTE.rust)}
        items={[
          { position: [8.3, -0.75, 1.2], yaw: 0.4, scale: 1.6, tint: 1 },
          { position: [6.7, -0.5, 1.9], yaw: 2, scale: 0.9, tint: 1.02 },
        ]}
        solid="rock"
      />
      <Inspectable
        id="red-frontier.ledger"
        prompt="Read the open book"
        position={[0, 0.92, -6]}
        focusOffset={[0, 0.1, 0]}
        bodyRadius={0.6}
        markerOffset={0.4}
        inspection={{
          title: 'The book on the long table',
          text: [
            'A page of names in many different hands. Beside each is where that person was going: north, the coast, my sister’s. Near the bottom, several have just written “elsewhere”.',
            'The last line says: “The well is low but the neighbours are generous. Left the door open for whoever comes next.”',
          ],
        }}
      >
        <mesh geometry={book} material={facetMaterial} castShadow receiveShadow />
      </Inspectable>
      <Inspectable
        id="red-frontier.clay-animals"
        prompt="Look at the clay animals"
        position={[-8.95, 0.7, 1.25]}
        rotation={Math.PI / 2}
        focusOffset={[0, 0.1, 0]}
        bodyRadius={0.45}
        markerOffset={0.35}
        inspection={{
          title: 'Clay animals',
          text: [
            'Four small animals walk in a line, biggest first. The thumbprints that made them are tiny.',
            'There is a clean patch in the dust in front of them, the size of a fifth. Somebody took their favourite along.',
          ],
        }}
      >
        <mesh geometry={animals} material={facetMaterial} castShadow receiveShadow />
      </Inspectable>
      <Find item="bells" id="red-frontier.bells" position={[0, BELL_PEG + 0.06, M.minZ + THICKNESS + 0.13]} middle={-0.25} />
      <Lantern id="red-frontier.meeting-lantern" position={[1.7, 2.25, -6.2]} intensity={7} />
      <Lantern id="red-frontier.home-lantern" position={[-6.2, 1.95, 3.2]} intensity={5} />
    </>
  );
}
