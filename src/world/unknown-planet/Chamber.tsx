import { OctahedronGeometry, TorusGeometry } from 'three';
import { merge, paint, place, taperedBox } from '@/art/geometry';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import {
  CHAMBER, CHAMBER_DOOR, CHAMBER_REACH, CHAMBER_WALL, FLOOR_LIFT, RIB_PLACES,
} from './structuresLayout';
import { WorldChart } from './WorldChart';

/* Here y = 0 is the chamber floor, and the passage leads out towards +Z. */

const { height: TALL, thick: THICK } = CHAMBER_WALL;
const BASE = -0.7;
/** Walls reach a little into the roof, so no light slips between them. */
const TOP = TALL + 0.15;
const EIGHTH = Math.PI / 4;
const WALL_CENTER = CHAMBER_REACH + THICK / 2;
const WALL_WIDTH = 2 * (CHAMBER_REACH + THICK) * Math.tan(EIGHTH / 2);

const wall = (index: number): Block => {
  const angle = index * EIGHTH;
  return {
    at: [Math.sin(angle) * WALL_CENTER, BASE, Math.cos(angle) * WALL_CENTER],
    size: [WALL_WIDTH, TOP - BASE, THICK],
    yaw: angle,
    // Alternate walls differ a little, so the room reads as eight-sided.
    color: index % 2 ? PALETTE.builder : PALETTE.builderLight,
  };
};

const doorHalf = CHAMBER_DOOR.width / 2;
const frontZ = [CHAMBER_REACH, CHAMBER_REACH + THICK] as const;
const look = { color: PALETTE.builderLight };
/** An eight-sided slab lined up with the walls, `reach` from middle to side. */
const octagon = (reach: number, y: number, tall: number, color: string, taper = 1): Block => ({
  at: [0, y, 0],
  size: [(2 * reach) / Math.cos(EIGHTH / 2), tall, 0],
  sides: 8,
  yaw: EIGHTH / 2,
  taper,
  color,
});

const ROOM: Block[] = [
  ...[1, 2, 3, 4, 5, 6, 7].map(wall),
  blockSpanning([-WALL_WIDTH / 2, -doorHalf], [BASE, TOP], frontZ, look),
  blockSpanning([doorHalf, WALL_WIDTH / 2], [BASE, TOP], frontZ, look),
  blockSpanning([-doorHalf, doorHalf], [CHAMBER_DOOR.height, TOP], frontZ, look),
  octagon(CHAMBER_REACH + THICK - 0.1, BASE, -BASE, PALETTE.builderDeep),
  octagon(CHAMBER_REACH + 0.9, TALL, 0.4, PALETTE.builderPearl),
  octagon(CHAMBER_REACH + 0.1, TALL + 0.4, 1.3, PALETTE.builder, 0.45),
];

type Corner = readonly [x: number, y: number];
/** Half of a rib, from the ground to the ridge. The other half mirrors it. */
const RIB: readonly Corner[] = [[1.75, -0.5], [2.35, 1.9], [1.35, 3.35], [-0.1, 3.75]];
/** This rib has lost a piece, which lies beside it. */
const BROKEN_RIB = 3;

const ribs = RIB_PLACES.flatMap((z, place) =>
  [1, -1].flatMap((side) =>
    RIB.slice(1).flatMap(([toX, toY], index): Block[] => {
      if (place === BROKEN_RIB && side === 1 && index > 0) return [];
      const [fromX, fromY] = RIB[index];
      const [dx, dy] = [(toX - fromX) * side, toY - fromY];
      return [{
        at: [fromX * side, fromY, z],
        size: [0.4 - index * 0.05, Math.hypot(dx, dy) + 0.1, 0.55 - index * 0.06],
        tilt: [0, Math.atan2(-dx, dy)],
        color: index === 2 ? PALETTE.builderPearl : PALETTE.builder,
        wear: 0.03,
      }];
    }),
  ),
);

const lastRib = RIB_PLACES[RIB_PLACES.length - 1];
const PASSAGE_BLOCKS: Block[] = [
  ...ribs,
  { at: [3.3, -0.22, RIB_PLACES[BROKEN_RIB] + 0.5], size: [1.8, 0.36, 0.5], yaw: 0.7, color: PALETTE.builder, wear: 0.05 },
  blockSpanning([-1.2, 1.2], [-0.5, -0.02], [CHAMBER_REACH, lastRib + 0.5], {
    color: PALETTE.builderDeep,
  }),
];

/** Fixed lights: the passage floor, the ribs' crowns, and the door's edges. */
const lightsGeometry = () =>
  merge([
    ...[-1, 1].map((side) =>
      place(paint(taperedBox([0.07, lastRib - CHAMBER_REACH - 0.6], [0.07, lastRib - CHAMBER_REACH - 0.6], 0.04), PALETTE.alienGlow, 0), {
        at: [side * 1.05, -0.04, (lastRib + CHAMBER_REACH) / 2 + 0.4],
      }),
    ),
    ...RIB_PLACES.filter((_, index) => index !== BROKEN_RIB).map((z) =>
      place(paint(new OctahedronGeometry(0.17), PALETTE.alienGlow, 0.05), { at: [0, 4.35, z], scale: [0.8, 1.5, 0.8] }),
    ),
    ...[-1, 1].map((side) =>
      place(paint(taperedBox([0.07, 0.05], [0.07, 0.05], CHAMBER_DOOR.height), PALETTE.alienGlow, 0), {
        at: [side * (doorHalf + 0.16), 0, frontZ[1]],
      }),
    ),
    place(paint(new OctahedronGeometry(0.55), PALETTE.alienGlow, 0.05), { at: [0, 6.1, 0], scale: [0.7, 1.5, 0.7] }),
  ]);

const MURAL_Y = 1.75;
/** Five circles joined to one in the middle, and a small sixth left unfinished. */
function muralGeometry() {
  const circle = (x: number, y: number, radius: number, arc = Math.PI * 2) =>
    place(paint(new TorusGeometry(radius, 0.03, 4, 8, arc), PALETTE.alienGlow, 0), { at: [x, y, 0] });
  const line = (x: number, y: number, angle: number, length: number) =>
    place(paint(taperedBox([0.035, 0.035], [0.035, 0.035], length), PALETTE.alienGlow, 0), {
      at: [x, y, 0], rotate: [0, 0, angle - Math.PI / 2],
    });
  return merge([
    circle(0, 0, 0.26),
    ...[0, 1, 2, 3, 4].flatMap((index) => {
      const angle = Math.PI / 2 + (index / 5) * Math.PI * 2;
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      return [circle(x, y, 0.2), line(x * 0.3, y * 0.3, angle, 0.46)];
    }),
    circle(1.55, 0.5, 0.15, Math.PI * 1.25),
  ]);
}

/** A passage of ribs, and a sealed room with a chart of the worlds inside. */
export function Chamber() {
  const lights = useDisposable(lightsGeometry);
  const mural = useDisposable(muralGeometry);
  return (
    <group position={[CHAMBER.x, CHAMBER.height + FLOOR_LIFT, CHAMBER.z]}>
      <Blocks blocks={ROOM} />
      <Blocks blocks={PASSAGE_BLOCKS} />
      <mesh geometry={lights} material={radiantMaterial} />
      <WorldChart />
      <Inspectable
        id="unknown-planet.mural"
        prompt="Look at the wall"
        position={[0, 0, -CHAMBER_REACH]}
        focusOffset={[0, MURAL_Y, 0]}
        bodyRadius={1.2}
        inspection={{
          title: 'Lines on the wall',
          text: [
            'Five circles, each joined by a line to a sixth in the middle. You have stood in the middle one. It has five portals.',
            'Off to one side is a smaller circle that was never finished. No line leads to it yet.',
          ],
        }}
      >
        <mesh geometry={mural} material={radiantMaterial} position={[0, MURAL_Y, 0.02]} />
      </Inspectable>
    </group>
  );
}
