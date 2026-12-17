import { BufferAttribute, BufferGeometry, CylinderGeometry, TorusGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial, sheetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { jar } from '@/world/shared/jar';
import { HOME_ROOF, MEETING_HEIGHT, WELL } from './settlementLayout';

const wellRing = Array.from({ length: WELL.sides }, (_, index): Block => {
  const angle = (index / WELL.sides) * Math.PI * 2;
  return {
    at: [WELL.x + Math.sin(angle) * WELL.radius, -0.3, WELL.z + Math.cos(angle) * WELL.radius],
    size: [0.88, WELL.rim + 0.3, WELL.stone],
    yaw: angle,
    color: index % 2 ? PALETTE.mesaLight : PALETTE.adobeShade,
    wear: 0.03,
  };
});

/** Beside the path from the portal, not on it. */
const STALL = { x: 7.6, z: 6.2 };
const CART = { x: -5.2, z: 7.4 };

const BLOCKS: Block[] = [
  ...wellRing,
  // Posts, beam and little roof over the well
  { at: [WELL.x - 1.3, -0.3, WELL.z], size: [0.16, 2.7, 0.16], color: PALETTE.woodDark },
  { at: [WELL.x + 1.3, -0.3, WELL.z], size: [0.16, 2.7, 0.16], color: PALETTE.woodDark },
  { at: [WELL.x, WELL.beam, WELL.z], size: [2.6, 0.13, 0.13], color: PALETTE.wood, solid: false },
  { at: [WELL.x, WELL.roof, WELL.z], size: [3.1, 0.6, 1.7], taper: 0.25, color: PALETTE.canvasShade },
  // The cup hangs from a peg through the rope, out of the way of anyone climbing
  { at: [WELL.x + 0.2, 1.5, WELL.z], size: [0.52, 0.05, 0.05], color: PALETTE.woodDark, solid: false },
  { at: [WELL.x + 0.4, 1.38, WELL.z], size: [0.03, 0.14, 0.03], color: PALETTE.rope, solid: false },
  { at: [WELL.x + 0.4, 1.06, WELL.z], size: [0.32, 0.32, 0], sides: 8, taper: 1.2, color: PALETTE.wood, solid: false },

  // Market stall with a striped awning
  ...[[-1.5, -0.9], [1.5, -0.9], [-1.5, 0.9], [1.5, 0.9]].map(([x, z]): Block => ({
    at: [STALL.x + x, -0.3, STALL.z + z], size: [0.12, z < 0 ? 2.75 : 2.35, 0.12], color: PALETTE.woodDark,
  })),
  ...Array.from({ length: 7 }, (_, index): Block => ({
    at: [STALL.x - 1.71 + index * 0.57, 2.2, STALL.z], size: [0.57, 0.06, 2.5], tilt: [0.21, 0],
    color: index % 2 ? PALETTE.canvas : PALETTE.turquoise,
  })),
  { at: [STALL.x, 0, STALL.z + 0.2], size: [2.8, 0.85, 0.8], color: PALETTE.wood },
  ...[-1, -0.45, 0.2, 0.95].map((x, index): Block => ({
    at: [STALL.x + x, 0.85, STALL.z + 0.2], size: [0.3 - index * 0.02, 0.28, 0], sides: 7, taper: index % 2 ? 1.3 : 0.7,
    color: [PALETTE.canvasShade, PALETTE.turquoise, PALETTE.canvas, PALETTE.rustDeep][index], solid: false,
  })),

  // Jars set down around the square
  ...jar(3.6, -2.5, 1.15, PALETTE.canvasShade),
  ...jar(4.3, -2.8, 0.8, PALETTE.turquoise),
  ...jar(-3.8, -2.6, 1, PALETTE.adobeShade),
  ...jar(9.5, 4, 1.2, PALETTE.rustDeep),

  // A cart that sank where it stopped
  { at: [CART.x, 0.5, CART.z], size: [2.7, 0.14, 1.4], yaw: 0.35, tilt: [0.09, -0.12], color: PALETTE.wood },
  { at: [CART.x + 0.2, 0.62, CART.z - 0.62], size: [2.7, 0.4, 0.1], yaw: 0.35, tilt: [0.09, -0.12], color: PALETTE.woodDark },
  { at: [CART.x + 0.4, 0.6, CART.z + 0.1], size: [0.8, 0.7, 0.7], yaw: 0.6, tilt: [0.06, -0.1], color: PALETTE.adobeShade },

  // Bench in the shade of the home
  { at: [-4.25, 0, 3.1], size: [0.5, 0.42, 1.5], color: PALETTE.wood },
];

function cartWheels() {
  const wheel = (x: number, y: number, z: number, yaw: number, lean: number) => [
    place(paint(new TorusGeometry(0.55, 0.07, 4, 10), PALETTE.woodDark), { at: [x, y, z], rotate: [lean, yaw, 0] }),
    ...[0, 1, 2].map((index) =>
      place(paint(new CylinderGeometry(0.035, 0.035, 1.05, 4), PALETTE.wood), {
        at: [x, y, z], rotate: [lean, yaw, (index / 3) * Math.PI],
      }),
    ),
  ];
  return merge([
    ...wheel(CART.x - 0.65, 0.38, CART.z + 0.95, 0.35, 0.1),
    ...wheel(CART.x + 0.4, 0.3, CART.z - 0.95, 0.35, 0.05),
    ...wheel(CART.x + 2.2, 0.32, CART.z + 1, 1.2, 1.05),
  ]);
}

type Point = readonly [number, number, number];

/** Small flags on a sagging line between two points. */
function bunting(from: Point, to: Point, count: number) {
  const colors = [PALETTE.canvasShade, PALETTE.turquoise, PALETTE.petalGold, PALETTE.canvas];
  const at = (t: number): Point => [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * 0.75,
    from[2] + (to[2] - from[2]) * t,
  ];
  return Array.from({ length: count }, (_, index) => {
    const [a, b] = [at((index + 0.1) / count), at((index + 0.9) / count)];
    const tip = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.42, (a[2] + b[2]) / 2 + 0.06];
    const flag = new BufferGeometry();
    flag.setAttribute('position', new BufferAttribute(new Float32Array([...a, ...tip, ...b]), 3));
    return paint(flag, colors[index % colors.length]);
  });
}

const flags = () =>
  merge([
    ...bunting([3.9, MEETING_HEIGHT + 0.6, -3.4], [5.3, 2.5, 2.4], 11),
    ...bunting([-4, MEETING_HEIGHT + 0.6, -3.4], [-5, HOME_ROOF + 0.6, 4], 13),
    ...bunting([-5, HOME_ROOF + 0.6, 4], [STALL.x - 1.5, 2.45, STALL.z - 0.9], 19),
  ]);

/** The open middle of the settlement. */
export function Square() {
  const wheels = useDisposable(cartWheels);
  const pennants = useDisposable(flags);
  return (
    <>
      <mesh geometry={wheels} material={facetMaterial} castShadow receiveShadow />
      <mesh geometry={pennants} material={sheetMaterial} castShadow />
      <Inspectable
        id="red-frontier.well"
        prompt="Look at the well"
        focusOffset={[WELL.x + 1.3, 1.05, WELL.z]}
        reach={1.9}
        bodyRadius={0.4}
        markerOffset={0.5}
        inspection={{
          title: 'The well',
          text: [
            'The stones are grooved where ropes have run over them for years. This rope is newer, and knotted at every arm’s length, as if it were meant for more than a bucket.',
            'Far below there is a small round glow, too blue to be the sky. A cup hangs beside the rope, within easy reach of a stranger.',
          ],
        }}
      >
        <Blocks blocks={BLOCKS} />
      </Inspectable>
    </>
  );
}
