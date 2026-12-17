import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { BoxGeometry, ConeGeometry, CylinderGeometry, type Group } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { jar } from '@/world/shared/jar';
import { Lantern } from '@/world/shared/Lantern';
import { VILLAGE } from './layout';
import { HEARTH } from './villageLayout';

/* Here y = 0 is the ground of the terrace, and the lake is towards +X. */

const EIGHTH = Math.PI / 4;
const { reach: REACH, thick: THICK, tall: TALL, floor: FLOOR, door: DOOR } = HEARTH;
const WALL_AT = REACH + THICK / 2;
const WALL_WIDTH = 2 * (REACH + THICK) * Math.tan(EIGHTH / 2);
const clay = (index: number) => (index % 2 ? PALETTE.mereClay : PALETTE.mereClayShade);

/** The doorway is the eighth of the wall that faces the lake. */
const HEARTH_HOUSE: Block[] = [
  { at: [0, -0.5, 0], size: [(2 * (REACH + THICK)) / Math.cos(EIGHTH / 2), FLOOR + 0.5, 0], sides: 8, yaw: EIGHTH / 2, color: PALETTE.merePath },
  ...[0, 1, 3, 4, 5, 6, 7].map((index): Block => ({
    at: [Math.sin(index * EIGHTH) * WALL_AT, -0.4, Math.cos(index * EIGHTH) * WALL_AT],
    size: [WALL_WIDTH, TALL + 0.5, THICK], yaw: index * EIGHTH, color: clay(index),
  })),
  ...[-1, 1].map((side): Block => {
    const width = (WALL_WIDTH - DOOR.width) / 2;
    return { at: [WALL_AT, -0.4, side * (DOOR.width + width) * 0.5], size: [THICK, TALL + 0.5, width], color: PALETTE.mereClayShade };
  }),
  { at: [WALL_AT, DOOR.top, 0], size: [THICK, TALL + 0.1 - DOOR.top, DOOR.width], color: PALETTE.mereClayShade },
  { at: [0, TALL, 0], size: [(REACH + THICK) * 2.5, 1.7, 0], sides: 8, yaw: EIGHTH / 2, taper: 0.28, color: PALETTE.mereRockLight },
  { at: [0, TALL + 1.6, 0], size: [1.1, 0.35, 0], sides: 8, taper: 0.5, color: PALETTE.mereClay },
];

const table = { x: -0.5, z: 0 };

const FURNITURE: Block[] = [
  { at: [table.x, FLOOR, table.z], size: [0.5, 0.5, 0], sides: 6, color: PALETTE.woodDark },
  { at: [table.x, FLOOR + 0.5, table.z], size: [1.7, 0.09, 0], sides: 8, color: PALETTE.wood },
  // Cups and plates for four, though two of the seats are much too tall
  ...[0, 1, 2, 3].flatMap((seat): Block[] => {
    const angle = seat * (Math.PI / 2) + EIGHTH;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const guest = seat % 2 === 1;
    return [
      { at: [table.x + sin * 0.6, FLOOR + 0.59, table.z + cos * 0.6], size: [0.3, 0.03, 0], sides: 7, color: PALETTE.canvas, solid: false },
      {
        at: [table.x + sin * 0.36, FLOOR + 0.59, table.z + cos * 0.36],
        size: guest ? [0.13, 0.19, 0] : [0.08, 0.1, 0], sides: 6, taper: 1.2, color: PALETTE.turquoise, solid: false,
      },
      {
        at: [table.x + sin * 1.35, FLOOR, table.z + cos * 1.35],
        size: guest ? [0.5, 0.44, 0] : [0.4, 0.24, 0], sides: 7, color: guest ? PALETTE.wood : PALETTE.mereClay,
      },
    ];
  }),
  // A shelf of jars, and a rolled bed
  { at: [-2.2, FLOOR + 1.05, -1.1], size: [0.4, 0.07, 1.5], yaw: -0.4, color: PALETTE.wood },
  ...jar(-2.24, -1.5, 0.42, PALETTE.turquoise, FLOOR + 1.12).map((block) => ({ ...block, solid: false })),
  ...jar(-2.18, -1.05, 0.5, PALETTE.canvasShade, FLOOR + 1.12).map((block) => ({ ...block, solid: false })),
  { at: [-1.3, FLOOR, 2], size: [1.7, 0.22, 0.75], yaw: 0.4, color: PALETTE.petalViolet },
];

/** Homes with their doors shut and their lamps lit. */
const HOMES = [
  { x: -2.4, z: -8.2, size: 1, turn: 0.95 },
  { x: -3.6, z: 8.8, size: 0.85, turn: 2 },
  { x: 3.1, z: 9.6, size: 0.68, turn: 2.6 },
] as const;

const homeBlocks = HOMES.flatMap(({ x, z, size }, index): Block[] => [
  { at: [x, -0.5, z], size: [4.3 * size, 2.6 * size + 0.5, 0], sides: 9, taper: 0.9, color: clay(index) },
  { at: [x, 2.6 * size, z], size: [4.9 * size, 1.5 * size, 0], sides: 9, taper: 0.22, color: index % 2 ? PALETTE.mereRock : PALETTE.mereRockLight },
]);

/** Round doors and lit windows, set into the walls. */
const homeFronts = () =>
  merge(
    HOMES.map(({ x, z, size, turn }) =>
      place(
        merge([
          place(paint(new CylinderGeometry(0.72, 0.72, 0.16, 10), PALETTE.woodDark), { at: [0, 0.75, 2.02], rotate: [Math.PI / 2, 0, 0] }),
          place(paint(new CylinderGeometry(0.58, 0.58, 0.2, 10), PALETTE.wood), { at: [0, 0.75, 2.04], rotate: [Math.PI / 2, 0, 0] }),
          place(paint(new BoxGeometry(0.1, 0.1, 0.1), PALETTE.brass), { at: [0.3, 0.75, 2.16] }),
        ]),
        { at: [x, 0.05, z], rotate: [0, turn, 0], scale: size },
      ),
    ),
  );

const homeWindows = () =>
  merge(
    HOMES.map(({ x, z, size, turn }) =>
      place(
        merge([-0.75, 0.75].map((aside) =>
          place(paint(new CylinderGeometry(0.27, 0.27, 0.14, 6), PALETTE.mereAmber, 0.05), {
            at: [Math.sin(aside) * 2.03, 1.6, Math.cos(aside) * 2.03], rotate: [Math.PI / 2, 0, aside, ] as [number, number, number],
          }),
        )),
        { at: [x, 0, z], rotate: [0, turn, 0], scale: size },
      ),
    ),
  );

/** Washing hung out to dry, in two very different sizes. */
function Washing() {
  const line = useRef<Group>(null);
  const cloth = useDisposable(() =>
    merge(
      [0.5, 0.95, 0.45, 0.9, 0.4].map((length, index) =>
        place(
          paint(new BoxGeometry(0.5, length, 0.03), [PALETTE.canvasShade, PALETTE.canvas, PALETTE.turquoise, PALETTE.petalGold, PALETTE.canvas][index]),
          { at: [(index - 2) * 0.68, -length / 2, 0] },
        ),
      ),
    ),
  );
  useFrame(({ clock }) => {
    if (line.current) line.current.rotation.x = Math.sin(clock.elapsedTime * 0.8) * 0.06;
  });
  return (
    <group ref={line} position={[4.6, 2.05, -6.4]} rotation-y={0.6}>
      <mesh geometry={cloth} material={facetMaterial} castShadow />
    </group>
  );
}

const [lineX, lineZ] = [Math.cos(0.6) * 1.9, -Math.sin(0.6) * 1.9];

const YARD: Block[] = [
  ...[1, -1].map((side): Block => ({ at: [4.6 + lineX * side, -0.2, -6.4 + lineZ * side], size: [0.11, 2.35, 0.11], color: PALETTE.woodDark })),
  { at: [4.6, 2.04, -6.4], size: [3.8, 0.03, 0.03], yaw: 0.6, color: PALETTE.rope, solid: false },
  // Posts that the lanterns hang from
  ...[-3.4, 3.4].flatMap((z): Block[] => [
    { at: [5.4, -0.2, z], size: [0.13, 2.9, 0.13], color: PALETTE.woodDark },
    { at: [5.75, 2.6, z], size: [0.8, 0.09, 0.09], color: PALETTE.woodDark, solid: false },
  ]),
  ...jar(3.9, 4.4, 0.9, PALETTE.mereClay),
  ...jar(4.6, 5, 0.65, PALETTE.turquoise),
];

/** Where the neighbours live. They are out just now, and have left the lamps on. */
export function Village() {
  const fronts = useDisposable(homeFronts);
  const windows = useDisposable(homeWindows);
  const smoke = useDisposable(() => place(paint(new ConeGeometry(0.12, 0.5, 5), PALETTE.mereAmber), { at: [0, TALL + 2, 0] }));
  return (
    <group position={[VILLAGE.x, VILLAGE.height, VILLAGE.z]}>
      <group position={[HEARTH.x, 0, HEARTH.z]}>
        <Blocks blocks={HEARTH_HOUSE} />
        <mesh geometry={smoke} material={radiantMaterial} />
        <Lantern id="undermere.hearth-lantern" position={[table.x, FLOOR + 1.95, table.z]} intensity={12} startsLit />
        <Inspectable
          id="undermere.table"
          prompt="Look at the table"
          position={[table.x, FLOOR, table.z]}
          focusOffset={[0, 0.62, 0]}
          bodyRadius={0.9}
          markerOffset={0.5}
          inspection={{
            title: 'A table laid for strangers',
            text: [
              'Four places are set. Two of the cups are no bigger than an eggshell, and two are the size of yours.',
              'The tall seats are newly made, and nobody has sat on them yet. Whoever lives here heard the well creak, and hoped.',
            ],
          }}
        >
          <Blocks blocks={FURNITURE} />
        </Inspectable>
      </group>
      <Blocks blocks={homeBlocks} />
      <Blocks blocks={YARD} />
      <mesh geometry={fronts} material={facetMaterial} castShadow />
      <mesh geometry={windows} material={radiantMaterial} />
      <Washing />
      <Lantern id="undermere.north-lantern" position={[6.05, 1.9, -3.4]} startsLit />
      <Lantern id="undermere.south-lantern" position={[6.05, 1.9, 3.4]} startsLit />
    </group>
  );
}
