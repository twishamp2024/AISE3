import { CuboidCollider } from '@react-three/rapier';
import { Fragment, useState } from 'react';
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Shape } from 'three';
import { merge, paint, place, type FacetInfo } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { Grove } from '@/world/shared/Grove';
import { bushGeometry } from '@/world/shared/plantGeometry';
import { Smoke } from '@/world/shared/Smoke';
import { wallBlocks, type Opening } from '@/world/shared/walls';
import { ControlRoom } from './ControlRoom';
import { BAY, BAYS, CONTROL_ROOM, FLOOR, HALL, LOADING_DOOR, SIDE_DOOR, TOOTH } from './factoryLayout';
import { Machinery } from './Machinery';
import { SixthGate } from './SixthGate';
import { YARD_HEIGHT } from './terrain';

const { width, depth, height, wall } = HALL;
const [EAST, SOUTH] = [width / 2, depth / 2];

/** Brick outside and limewash inside. `inward` points into the hall. */
const wallLook = (axis: 'x' | 'z', inward: 1 | -1) => ({
  color: ({ normal }: FacetInfo) => (normal[axis] * inward > 0.5 ? PALETTE.limewash : PALETTE.brick),
});

const windowAt = (center: number, sill = 2.95, top = 4.85): Opening => ({
  from: center - 0.58, to: center + 0.58, sill, top,
});
const pair = (center: number) => [windowAt(center - 0.75), windowAt(center + 0.75)];

const SOUTH_WINDOWS = [-10, -6, 6, 10].flatMap(pair);
const WEST_WINDOWS = [-2.8, 2.8].flatMap(pair);
const CONTROL_ROOM_WINDOW: Opening = {
  from: -4.5, to: -2.9, sill: CONTROL_ROOM.floor + 1, top: CONTROL_ROOM.floor + 2,
};
/** The glass has gone from this one. */
const isBroken = ({ from }: Opening) => from > 6 && from < 7;

/** Thin bands around the foot of the wall, inside and out. */
const plinth = (from: number, to: number): Block[] =>
  [SOUTH + 0.03, SOUTH - wall - 0.03].map((z, index) => ({
    at: [(from + to) / 2, 0, z], size: [to - from, 0.95, 0.06], solid: false,
    color: index ? PALETTE.gateEdge : PALETTE.brickDark,
  }));

const shell: Block[] = [
  blockSpanning([-EAST, EAST], [-0.4, FLOOR], [-SOUTH, SOUTH], { color: PALETTE.yardDark }),
  ...wallBlocks({
    along: 'x', from: -EAST, to: EAST, at: SOUTH - wall / 2, thickness: wall, height, look: wallLook('z', -1),
    openings: [...SOUTH_WINDOWS, LOADING_DOOR],
  }),
  ...wallBlocks({
    along: 'x', from: -EAST, to: EAST, at: -SOUTH + wall / 2, thickness: wall, height, look: wallLook('z', 1),
  }),
  ...wallBlocks({
    along: 'z', from: -SOUTH + wall, to: SOUTH - wall, at: -EAST + wall / 2, thickness: wall, height, look: wallLook('x', 1),
    openings: WEST_WINDOWS,
  }),
  ...wallBlocks({
    along: 'z', from: -SOUTH + wall, to: SOUTH - wall, at: EAST - wall / 2, thickness: wall, height, look: wallLook('x', -1),
    openings: [SIDE_DOOR, CONTROL_ROOM_WINDOW],
  }),
  ...plinth(-EAST, LOADING_DOOR.from),
  ...plinth(LOADING_DOOR.to, EAST),
  blockSpanning([-EAST + wall, EAST - wall], [0, 0.95], [-SOUTH + wall, -SOUTH + wall + 0.06], { color: PALETTE.gateEdge, solid: false }),
  blockSpanning([-EAST + wall, -EAST + wall + 0.06], [0, 0.95], [-SOUTH + wall, SOUTH - wall], { color: PALETTE.gateEdge, solid: false }),
  // Brick pillars between the bays. The middle one would block the doors.
  ...Array.from({ length: BAYS + 1 }, (_, index) => index).filter((index) => index !== BAYS / 2).map((index): Block => ({
    at: [-EAST + index * BAY, 0, SOUTH], size: [0.6, height + 0.3, 0.6], color: PALETTE.brickDark,
  })),
];

const slope = Math.atan2(TOOTH, BAY);
const roof = Array.from({ length: BAYS }, (_, index): Block => ({
  at: [-EAST + (index + 0.5) * BAY, height + TOOTH / 2, 0],
  size: [Math.hypot(BAY, TOOTH) + 0.15, 0.22, depth + 0.6],
  tilt: [0, slope],
  color: ({ normal }) => (normal.y > 0.5 ? PALETTE.steel : normal.y < -0.5 ? PALETTE.limewash : PALETTE.steelDark),
}));

/** Steel across the hall wherever two roof teeth meet. */
const trusses = Array.from({ length: BAYS - 1 }, (_, index): Block[] => {
  const x = -EAST + (index + 1) * BAY;
  return [
    { at: [x, height - 0.3, 0], size: [0.22, 0.3, depth - wall * 2], color: PALETTE.steel, solid: false },
    ...[-4.4, -2.2, 0, 2.2, 4.4].map((z): Block => ({
      at: [x - 0.02, height, z], size: [0.1, TOOTH - 0.05, 0.1], color: PALETTE.steelDark, solid: false,
    })),
  ];
}).flat();

const chimney = (x: number, tall: number): Block[] => [
  { at: [x, 0, -3], size: [2.2, tall, 2.2], sides: 9, taper: 0.62, color: PALETTE.brick },
  { at: [x, tall, -3], size: [1.65, 0.5, 1.65], sides: 9, color: PALETTE.steelDark },
  { at: [x, tall * 0.72, -3], size: [1.85, 0.4, 1.85], sides: 9, color: PALETTE.canvas, solid: false },
];

const crate = (x: number, y: number, z: number, size: number, yaw: number): Block => ({
  at: [x, y, z], size: [size, size * 0.85, size], yaw, color: yaw > 0 ? PALETTE.wood : PALETTE.woodDark,
});

const CHIMNEYS = [[-14.4, 14], [14.6, 11]] as const;

const OUTSIDE: Block[] = [
  ...CHIMNEYS.flatMap(([x, tall]) => chimney(x, tall)),
  // Loading doors, slid open on their rail
  { at: [0, 4.05, SOUTH + 0.2], size: [7.4, 0.14, 0.12], color: PALETTE.steelDark, solid: false },
  { at: [-2.8, 0.06, SOUTH + 0.12], size: [1.75, 3.95, 0.14], color: PALETTE.steel },
  { at: [2.8, 0.06, SOUTH + 0.12], size: [1.75, 3.95, 0.14], color: PALETTE.steel },
  ...[-2.8, 2.8].map((x): Block => ({
    at: [x * 1.26, 0.2, SOUTH + 0.21], size: [0.16, 3.95, 0.05], tilt: [0, 0.38 * Math.sign(x)], color: PALETTE.steelDark, solid: false,
  })),
  { at: [0, 4.35, SOUTH + 0.75], size: [4.6, 0.2, 1.5], tilt: [0.08, 0], color: PALETTE.rustedSteel },
  // Step and lintel at the side door
  { at: [EAST, 2.5, 3.75], size: [0.5, 0.22, 1.9], color: PALETTE.steelDark, solid: false },
];

const INSIDE: Block[] = [
  // A worn strip leads from the doors into the hall
  { at: [0, FLOOR - 0.005, 0.4], size: [2.6, 0.02, 10.2], color: PALETTE.yardLight, solid: false },
  ...[-1.45, 1.45].map((x): Block => ({
    at: [x, FLOOR - 0.005, 0.4], size: [0.14, 0.025, 10.2], color: PALETTE.petalGold, solid: false,
  })),
  // Workbench under the windows
  { at: [-7, 0.86, 5.1], size: [3.2, 0.1, 0.85], color: PALETTE.wood },
  ...[-8.4, -5.6].map((x): Block => ({ at: [x, FLOOR, 5.1], size: [0.16, 0.78, 0.75], color: PALETTE.steelDark })),
  { at: [-7.8, 0.96, 5.1], size: [0.3, 0.24, 0.22], color: PALETTE.steel, solid: false },
  { at: [-6.9, 0.96, 5.2], size: [0.62, 0.05, 0.1], yaw: 0.4, color: PALETTE.scarf, solid: false },
  { at: [-6.2, 0.96, 5], size: [0.24, 0.2, 0.24], sides: 7, color: PALETTE.podTrim, solid: false },
  // Crates and barrels
  crate(10.6, FLOOR, 1.1, 1.2, 0.15),
  crate(10.8, FLOOR + 1.02, 1.1, 0.9, -0.3),
  crate(10.5, FLOOR, -0.4, 1, -0.2),
  { at: [4.2, FLOOR, 5], size: [0.75, 1.05, 0.75], sides: 9, color: PALETTE.scarf },
  { at: [5.1, FLOOR, 5.05], size: [0.75, 1.05, 0.75], sides: 9, color: PALETTE.podTrim },
];

const LAMPS = [[-8, 0], [-4, 0.4], [0, 0.4], [4, 2.6]] as const;
const LAMP_HEIGHT = 4.5;

/** Fills the triangle between the top of a wall and the sloping roof. */
function gables() {
  return merge(
    [SOUTH - 0.3, -SOUTH].flatMap((z) =>
      Array.from({ length: BAYS }, (_, index) => {
        const [x0, x1] = [-EAST + index * BAY, -EAST + (index + 1) * BAY];
        const triangle = new Shape().moveTo(x0, height).lineTo(x1, height).lineTo(x1, height + TOOTH);
        return place(paint(new ExtrudeGeometry(triangle, { depth: 0.3, bevelEnabled: false }), wallLook('z', z > 0 ? -1 : 1).color), {
          at: [0, 0, z],
        });
      }),
    ),
  );
}

/** Every pane is one glowing sheet, which lets sunlight through as well. */
function panes() {
  const glass = (size: [number, number, number], at: [number, number, number]) =>
    place(paint(new BoxGeometry(...size), PALETTE.lamp, 0.03), { at });
  const upright = ({ from, to, sill = 0, top }: Opening, at: number, along: 'x' | 'z') => {
    const [length, middle] = [to - from, (from + to) / 2];
    return along === 'x'
      ? glass([length, top - sill, 0.08], [middle, (sill + top) / 2, at])
      : glass([0.08, top - sill, length], [at, (sill + top) / 2, middle]);
  };
  return merge([
    ...SOUTH_WINDOWS.filter((opening) => !isBroken(opening)).map((opening) => upright(opening, SOUTH - 0.14, 'x')),
    ...WEST_WINDOWS.map((opening) => upright(opening, -EAST + 0.14, 'z')),
    upright(CONTROL_ROOM_WINDOW, EAST - 0.14, 'z'),
    // The tall side of each roof tooth
    ...Array.from({ length: BAYS }, (_, index) =>
      glass([0.05, TOOTH - 0.25, depth - 0.6], [-EAST + (index + 1) * BAY - 0.06, height + TOOTH / 2 + 0.1, 0]),
    ),
  ]);
}

/** Lamps over the hall. The lights stay mounted so shaders never recompile. */
function Lamps({ lit }: { lit: boolean }) {
  const shades = useDisposable(() =>
    merge(
      LAMPS.flatMap(([x, z]) => [
        place(paint(new CylinderGeometry(0.02, 0.02, height - LAMP_HEIGHT, 4), PALETTE.ink), {
          at: [x, (height + LAMP_HEIGHT) / 2, z],
        }),
        place(paint(new CylinderGeometry(0.1, 0.48, 0.32, 8), PALETTE.gate), { at: [x, LAMP_HEIGHT + 0.1, z] }),
      ]),
    ),
  );
  const bulbs = useDisposable(() =>
    merge(
      LAMPS.map(([x, z]) =>
        place(paint(new CylinderGeometry(0.36, 0.3, 0.08, 8), PALETTE.petalWhite), { at: [x, LAMP_HEIGHT - 0.08, z] }),
      ),
    ),
  );
  return (
    <>
      <mesh geometry={shades} material={facetMaterial} castShadow />
      <mesh geometry={bulbs} material={radiantMaterial} visible={lit} />
      {[-6, 3].map((x) => (
        <pointLight key={x} color={PALETTE.lamp} intensity={lit ? 22 : 0} distance={15} position={[x, 3.8, 0.6]} />
      ))}
    </>
  );
}

/** A silent hall at the north end of the yard, until somebody finds the switch. */
export function Factory() {
  const [running, setRunning] = useState(false);
  const gableWalls = useDisposable(gables);
  const glazing = useDisposable(panes);
  return (
    <group position={[HALL.x, YARD_HEIGHT, HALL.z]}>
      <Blocks blocks={shell} />
      <Blocks blocks={[...roof, ...trusses]} />
      <Blocks blocks={OUTSIDE} />
      <Blocks blocks={INSIDE} />
      <mesh geometry={gableWalls} material={facetMaterial} castShadow receiveShadow />
      <mesh geometry={glazing} material={radiantMaterial} />
      {/* Nothing but light passes through the windows. */}
      {[-1, 1].map((side) => (
        <Fragment key={side}>
          <CuboidCollider args={[5, 1, 0.05]} position={[side * 7, 3.9, SOUTH - 0.14]} collisionGroups={ColliderGroup.solid} />
          <CuboidCollider args={[0.05, 1.1, SOUTH]} position={[side * (EAST - 0.14), 3.9, 0]} collisionGroups={ColliderGroup.solid} />
        </Fragment>
      ))}
      <Lamps lit={running} />
      {CHIMNEYS.map(([x, tall]) => (
        <group key={x} position={[x, tall + 0.3, -3]} scale={2.3}>
          <Smoke position={[0, 0, 0]} rising={running} />
        </group>
      ))}
      <Machinery running={running} />
      <SixthGate />
      <ControlRoom running={running} onSwitch={() => setRunning(!running)} />
      {/* The yard is slowly moving in. */}
      <Grove
        geometry={() => bushGeometry(PALETTE.moss, PALETTE.packShade)}
        items={[
          { position: [2.9, 0, 5.2], yaw: 0.5, scale: 0.7, tint: 1 },
          { position: [-2.7, 0, 5.3], yaw: 2, scale: 0.55, tint: 0.95 },
          { position: [11.1, 0, 2.4], yaw: 1.1, scale: 0.6, tint: 1.03 },
          { position: [2.2, 0, -5.3], yaw: 3, scale: 0.75, tint: 0.98 },
        ]}
      />
    </group>
  );
}
