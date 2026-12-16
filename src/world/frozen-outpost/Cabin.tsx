import { BoxGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { CABIN } from './terrain';

const WALL = 2.5;

/** Horizontal logs, alternating in tone, on every side. */
const logs = Array.from({ length: 5 }, (_, index): Block => ({
  at: [0, 0.2 + index * (WALL / 5), 0],
  size: [index % 2 ? 6.1 : 6, WALL / 5, index % 2 ? 4.5 : 4.4],
  color: index % 2 ? PALETTE.wood : PALETTE.woodDark,
}));

const roofPlane = (side: number): Block => ({
  at: [0, WALL + 0.95, side * 1.32],
  size: [6.9, 0.28, 3.3],
  tilt: [side * 0.6, 0],
  color: ({ normal }) => (normal.y > 0.5 ? PALETTE.snowField : PALETTE.woodDark),
});

const CABIN_BLOCKS: Block[] = [
  { at: [0, -0.6, 0], size: [6.5, 0.8, 4.9], color: PALETTE.frostRock, wear: 0.05 },
  ...logs,
  roofPlane(-1),
  roofPlane(1),
  { at: [0, WALL + 0.2, 0], size: [5.9, 1.65, 4.2], taper: 0.02, color: PALETTE.wood, solid: false },
  // Front step, door and chimney
  { at: [1.5, -0.3, 2.9], size: [1.8, 0.4, 1], color: PALETTE.wood },
  { at: [1.5, 0.2, 2.2], size: [1.05, 1.95, 0.14], color: PALETTE.canvasShade, solid: false },
  { at: [-1.9, WALL + 0.4, -0.9], size: [0.7, 2.1, 0.7], color: PALETTE.frostRock, wear: 0.04 },
  // Radio mast with three crossbars
  { at: [4.9, -0.3, -1.6], size: [0.3, 7, 0.3], sides: 5, taper: 0.4, color: PALETTE.steel },
  ...[3.9, 5, 6].map(
    (y, index): Block => ({
      at: [4.9, y, -1.6],
      size: [1.7 - index * 0.35, 0.08, 0.08],
      yaw: 0.5,
      color: PALETTE.steelDark,
      solid: false,
    }),
  ),
  // Supplies under the eaves
  { at: [-3.9, -0.2, 1.2], size: [0.9, 0.9, 0.9], yaw: 0.2, color: PALETTE.podTrim },
  { at: [-3.9, 0.7, 1.2], size: [0.7, 0.6, 0.7], yaw: -0.2, color: PALETTE.steel },
];

/** Someone left a light on. */
export function Cabin() {
  const windows = useDisposable(() =>
    merge([
      place(paint(new BoxGeometry(1.1, 0.8, 0.1), PALETTE.lamp, 0), { at: [-1.3, 1.55, 2.24] }),
      place(paint(new BoxGeometry(0.1, 0.8, 1.1), PALETTE.lamp, 0), { at: [-3.05, 1.55, 0] }),
      place(paint(new BoxGeometry(0.1, 0.8, 1.1), PALETTE.lamp, 0), { at: [3.05, 1.55, 0] }),
    ]),
  );
  return (
    <group position={[CABIN.x, CABIN.height, CABIN.z]} rotation-y={-0.5}>
      <Blocks blocks={CABIN_BLOCKS} />
      <mesh geometry={windows} material={radiantMaterial} />
    </group>
  );
}
