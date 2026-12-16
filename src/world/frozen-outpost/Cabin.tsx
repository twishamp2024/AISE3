import { CuboidCollider } from '@react-three/rapier';
import { useState } from 'react';
import { merge, paint, place, taperedBox } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { playCue } from '@/systems/audio/soundEngine';
import { Interactable } from '@/systems/interaction/Interactable';
import { playerState } from '@/systems/player/playerState';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { wallBlocks, type Opening } from '@/world/shared/walls';
import { CabinInterior } from './CabinInterior';
import {
  CABIN, CABIN_YAW, DOOR, FLOOR_LIFT, HALF, LOG, LOG_ROWS, PITCH, toWorld, WALL, WALL_HEIGHT,
} from './cabinLayout';

/** Sills and lintels line up with the logs. */
const windowAt = (center: number): Opening => ({
  from: center - 0.6, to: center + 0.6, sill: LOG * 2, top: LOG * 4,
});
const WINDOWS = { south: windowAt(-1.2), north: windowAt(1.5), west: windowAt(-0.4) };
const DOORWAY: Opening = { from: DOOR.x - DOOR.width / 2, to: DOOR.x + DOOR.width / 2, top: DOOR.height };

/** How far log ends stick out where two walls cross. */
const OVERSHOOT = 0.28;

/** One course of logs. Courses take turns to run past the corners. */
function course(row: number): Block[] {
  const bottom = row * LOG;
  const look = { color: row % 2 ? PALETTE.wood : PALETTE.woodDark, wear: 0.015 };
  const cut = (openings: Opening[]) =>
    openings
      .filter(({ sill = 0, top }) => sill < bottom + LOG - 0.01 && top > bottom + 0.01)
      .map(({ from, to }) => ({ from, to, top: LOG }));
  const wall = (along: 'x' | 'z', at: number, openings: Opening[]) => {
    const reach = HALF[along] + ((along === 'x') === (row % 2 === 0) ? OVERSHOOT : -WALL);
    return wallBlocks({
      along, from: -reach, to: reach, at, thickness: row % 2 ? WALL : WALL - 0.05, height: LOG,
      footing: 0, openings: cut(openings), look,
    });
  };
  const [x, z] = [HALF.x - WALL / 2, HALF.z - WALL / 2];
  return [
    ...wall('x', z, [WINDOWS.south, DOORWAY]),
    ...wall('x', -z, [WINDOWS.north]),
    ...wall('z', -x, [WINDOWS.west]),
    ...wall('z', x, []),
  ].map((block) => ({ ...block, at: [block.at[0], block.at[1] + bottom, block.at[2]] }));
}

/** A frame with a cross in it. */
function windowFrame(along: 'x' | 'z', center: number, at: number): Block[] {
  const bar = (offset: number, y: number, width: number, height: number, depth: number, solid = false): Block => ({
    at: along === 'x' ? [center + offset, y, at] : [at, y, center + offset],
    size: along === 'x' ? [width, height, depth] : [depth, height, width],
    color: PALETTE.canvas,
    solid,
  });
  const [sill, top] = [LOG * 2, LOG * 4];
  return [
    bar(0, sill, 1.3, 0.08, WALL + 0.1),
    bar(0, top - 0.08, 1.3, 0.08, WALL + 0.1),
    bar(-0.56, sill, 0.08, top - sill, WALL + 0.1),
    bar(0.56, sill, 0.08, top - sill, WALL + 0.1),
    bar(0, (sill + top) / 2 - 0.03, 1.2, 0.06, 0.08),
    bar(0, sill, 0.07, top - sill, 0.08, true),
  ];
}

const EAVES = 0.55;
const SLOPE = (HALF.z + EAVES) / Math.cos(PITCH);
const roofSide = (side: number): Block[] => {
  const middle = (HALF.z + EAVES) / 2;
  const underside = WALL_HEIGHT + (HALF.z - middle) * Math.tan(PITCH);
  const slab = (lift: number, thickness: number, width: number, color: string, solid = true): Block => ({
    at: [0, underside + lift / Math.cos(PITCH), side * middle],
    size: [width, thickness, SLOPE + 0.06],
    tilt: [side * PITCH, 0],
    color,
    solid,
  });
  return [
    slab(0, 0.16, HALF.x * 2 + 1, PALETTE.woodDark),
    slab(0.14, 0.26, HALF.x * 2 + 1.1, PALETTE.snowField, false),
  ];
};

const RIDGE = WALL_HEIGHT + HALF.z * Math.tan(PITCH);
export const CHIMNEY = { x: -2.6, z: -1.95, top: RIDGE + 0.9 } as const;

const SHELL: Block[] = [
  blockSpanning([-HALF.x - 0.1, HALF.x + 0.1], [-0.9, -0.06], [-HALF.z - 0.1, HALF.z + 0.1], {
    color: PALETTE.frostRock, wear: 0.05,
  }),
  // Floorboards
  ...Array.from({ length: 9 }, (_, index): Block => {
    const width = (HALF.x * 2) / 9;
    return blockSpanning(
      [-HALF.x + index * width, -HALF.x + (index + 1) * width], [-0.1, 0], [-HALF.z, HALF.z],
      { color: index % 2 ? PALETTE.wood : PALETTE.rope },
    );
  }),
  ...Array.from({ length: LOG_ROWS }, (_, row) => course(row)).flat(),
  // Hidden inside the lowest logs, so no sunlight slips in along the floor
  ...[-1, 1].flatMap((side): Block[] => {
    const [x, z] = [side * (HALF.x - WALL / 2), side * (HALF.z - WALL / 2)];
    const hidden = { color: PALETTE.woodDark, solid: false };
    const ends = side > 0 ? [[-HALF.x, DOORWAY.from], [DOORWAY.to, HALF.x]] : [[-HALF.x, HALF.x]];
    return [
      blockSpanning([x - 0.12, x + 0.12], [-0.05, 0.3], [-HALF.z + 0.1, HALF.z - 0.1], hidden),
      ...ends.map(([from, to]) =>
        blockSpanning([from + 0.06, to - 0.06], [-0.05, 0.3], [z - 0.12, z + 0.12], hidden),
      ),
    ];
  }),
  ...windowFrame('x', -1.2, HALF.z - WALL / 2),
  ...windowFrame('x', 1.5, -HALF.z + WALL / 2),
  ...windowFrame('z', -0.4, -HALF.x + WALL / 2),
  ...roofSide(-1),
  ...roofSide(1),
  { at: [0, RIDGE + 0.2, 0], size: [HALF.x * 2 + 1.12, 0.3, 0.7], taper: 0.75, color: PALETTE.snowField, solid: false },
  // Plates that close the gap between wall and roof
  ...[-1, 1].map((side) =>
    blockSpanning([-HALF.x, HALF.x], [WALL_HEIGHT, WALL_HEIGHT + 0.28], [side * 2.68 - 0.17, side * 2.68 + 0.17], {
      color: PALETTE.woodDark,
    }),
  ),
  // Beams across the room, and one under the ridge
  ...[-0.9, 1.9].map((x): Block => ({
    at: [x, WALL_HEIGHT, 0], size: [0.2, 0.22, HALF.z * 2 - 0.5], color: PALETTE.woodDark,
  })),
  { at: [0, RIDGE - 0.42, 0], size: [HALF.x * 2 - 0.4, 0.26, 0.22], color: PALETTE.woodDark, solid: false },
  // Door frame
  { at: [DOORWAY.from - 0.02, 0, HALF.z - WALL / 2], size: [0.12, DOOR.height, WALL + 0.12], color: PALETTE.canvas, solid: false },
  { at: [DOORWAY.to + 0.02, 0, HALF.z - WALL / 2], size: [0.12, DOOR.height, WALL + 0.12], color: PALETTE.canvas, solid: false },
  { at: [DOOR.x, DOOR.height - 0.04, HALF.z - WALL / 2], size: [DOOR.width + 0.3, 0.14, WALL + 0.12], color: PALETTE.canvas, solid: false },
  // Porch
  blockSpanning([-0.1, 3.5], [-0.6, -0.03], [HALF.z, HALF.z + 1.5], { color: PALETTE.wood }),
  // Chimney
  {
    at: [CHIMNEY.x, WALL_HEIGHT + 0.5, CHIMNEY.z], size: [0.75, CHIMNEY.top - WALL_HEIGHT - 0.5, 0.75],
    color: PALETTE.frostRock, wear: 0.05,
  },
  { at: [CHIMNEY.x, CHIMNEY.top, CHIMNEY.z], size: [0.95, 0.16, 0.95], color: PALETTE.snowField, solid: false },
];

const OUTSIDE: Block[] = [
  // Radio mast with three crossbars
  { at: [5.2, -0.6, -1.7], size: [0.3, 8, 0.3], sides: 5, taper: 0.4, color: PALETTE.steel },
  ...[4.6, 5.8, 6.8].map((y, index): Block => ({
    at: [5.2, y, -1.7], size: [1.7 - index * 0.35, 0.08, 0.08], yaw: 0.5, color: PALETTE.steelDark, solid: false,
  })),
  // Firewood under the eaves
  ...[[0, 0], [0.34, 0], [0.68, 0], [0.17, 0.28], [0.51, 0.28], [0.34, 0.56]].map(([z, y], index): Block => ({
    at: [-4.95, y - 0.05, z - 0.2], size: [0.32, 1, 0.32], sides: 7, tilt: [0, -Math.PI / 2],
    color: index % 2 ? PALETTE.trunk : PALETTE.woodDark, solid: false,
  })),
  { at: [-4.45, -0.4, 0.14], size: [0.95, 1.05, 1.1], color: PALETTE.trunk, taper: 0.7 },
  // Sled, loaded and ready to go
  ...[-0.35, 0.35].map((side): Block => ({
    at: [-2, -0.24, 4.6 + side], size: [2.1, 0.1, 0.08], color: PALETTE.steelDark, solid: false,
  })),
  { at: [-2, -0.06, 4.6], size: [1.8, 0.1, 0.9], color: PALETTE.wood },
  { at: [-2.35, 0.04, 4.6], size: [0.7, 0.5, 0.7], color: PALETTE.podTrim },
  { at: [-1.55, 0.04, 4.6], size: [0.65, 0.36, 0.72], color: PALETTE.canvas },
];

/** Triangles that close the ends of the roof. */
const gables = () =>
  merge(
    [-1, 1].map((side) =>
      place(
        paint(
          taperedBox([WALL - 0.06, HALF.z * 2], [WALL - 0.06, 0.04], RIDGE - WALL_HEIGHT),
          PALETTE.wood,
        ),
        { at: [side * (HALF.x - WALL / 2), WALL_HEIGHT, 0] },
      ),
    ),
  );

const CLOSING_ROOM = 1.15;

function FrontDoor() {
  const [open, setOpen] = useState(false);
  const { x, width, height } = DOOR;
  const panel = useDisposable(() => {
    const part = (size: [number, number, number], at: [number, number, number], color: string) =>
      place(paint(taperedBox([size[0], size[2]], [size[0], size[2]], size[1]), color), { at });
    return merge([
      part([width - 0.1, height - 0.08, 0.1], [-width / 2, 0.03, 0], PALETTE.canvasShade),
      part([width - 0.3, 0.14, 0.15], [-width / 2, 0.4, 0], PALETTE.woodDark),
      part([width - 0.3, 0.14, 0.15], [-width / 2, 1.6, 0], PALETTE.woodDark),
      part([0.07, 0.2, 0.24], [-width + 0.2, 1, 0], PALETTE.brass),
    ]);
  });

  function toggle() {
    // Never close on somebody standing in the way.
    const [doorX, doorZ] = toWorld(x, HALF.z + 0.2);
    const { position } = playerState;
    if (open && Math.hypot(position.x - doorX, position.z - doorZ) < CLOSING_ROOM) return;
    playCue('door');
    setOpen(!open);
  }

  return (
    <Interactable
      id="frozen-outpost.cabin-door"
      prompt={open ? 'Close the door' : 'Open the door'}
      position={[x, 0, HALF.z - WALL / 2]}
      focusOffset={[0, 1.2, 0]}
      bodyRadius={0.9}
      reach={2.4}
      onInteract={toggle}
    >
      {/* Remounting moves the collider along with the door. */}
      <group key={String(open)} position={[width / 2, 0, 0.14]} rotation-y={open ? 1.85 : 0}>
        <mesh geometry={panel} material={facetMaterial} castShadow receiveShadow />
        <CuboidCollider
          args={[width / 2 - 0.02, height / 2, 0.06]}
          position={[-width / 2, height / 2, 0]}
          collisionGroups={ColliderGroup.solid}
        />
      </group>
    </Interactable>
  );
}

/** Someone left a light on. */
export function Cabin() {
  const ends = useDisposable(gables);
  return (
    <group position={[CABIN.x, CABIN.height + FLOOR_LIFT, CABIN.z]} rotation-y={CABIN_YAW}>
      <Blocks blocks={SHELL} />
      <Blocks blocks={OUTSIDE} />
      <mesh geometry={ends} material={facetMaterial} castShadow receiveShadow />
      {[-1, 1].map((side) => (
        <CuboidCollider
          key={side}
          args={[WALL / 2, 0.5, 1.4]}
          position={[side * (HALF.x - WALL / 2), WALL_HEIGHT + 0.5, 0]}
          collisionGroups={ColliderGroup.solid}
        />
      ))}
      <FrontDoor />
      <CabinInterior chimneyTop={[CHIMNEY.x, CHIMNEY.top + 0.2, CHIMNEY.z]} />
    </group>
  );
}
