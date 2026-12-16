import { PALETTE } from '@/art/palette';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { Telescope } from '@/world/shared/Telescope';
import { height, TRAIL, VIEWPOINT } from './terrain';

/** Posts stand around the edge that faces the valley. Angles run from +X to +Z. */
const RAIL_RADIUS = 3.3;
const post = (degrees: number): [x: number, z: number] => {
  const angle = (degrees * Math.PI) / 180;
  return [Math.cos(angle) * RAIL_RADIUS, Math.sin(angle) * RAIL_RADIUS];
};
const POSTS = [138, 166, 194, 222, 250, 278].map(post);

const railing = [
  ...POSTS.map(([x, z]): Block => ({ at: [x, -0.5, z], size: [0.16, 1.5, 0.16], color: PALETTE.woodDark })),
  ...POSTS.slice(1).flatMap(([x, z], index): Block[] => {
    const [fromX, fromZ] = POSTS[index];
    const [dx, dz] = [x - fromX, z - fromZ];
    return [0.4, 0.82].map((y) => ({
      at: [(x + fromX) / 2, y, (z + fromZ) / 2], size: [Math.hypot(dx, dz), 0.1, 0.08],
      yaw: Math.atan2(-dz, dx), color: PALETTE.wood,
    }));
  }),
];

const BLOCKS: Block[] = [
  ...railing,
  // A flag that can be seen from the cabin
  { at: [1.9, -0.5, -2.2], size: [0.14, 4.6, 0], sides: 6, taper: 0.6, color: PALETTE.woodDark },
  { at: [1.32, 3.3, -2.2], size: [1.1, 0.6, 0.04], color: PALETTE.podTrim, solid: false },
  { at: [1.32, 3.5, -2.2], size: [1.12, 0.2, 0.06], color: PALETTE.snowField, solid: false },
];

const BENCH: Block[] = [
  { at: [0, 0.42, 0], size: [1.9, 0.1, 0.5], color: PALETTE.wood, wear: 0.015 },
  { at: [0, 0.75, 0.27], size: [1.9, 0.28, 0.08], tilt: [0.15, 0], color: PALETTE.wood, wear: 0.015 },
  ...[-0.7, 0.7].map((x): Block => ({
    at: [x, -0.4, 0], size: [0.26, 0.82, 0.42], color: PALETTE.frostRock, wear: 0.04,
  })),
];

const CAIRN: Block[] = [
  [1.25, 0.42, PALETTE.frostRock], [0.98, 0.32, PALETTE.snowShade], [0.78, 0.28, PALETTE.frostRock],
  [0.56, 0.24, PALETTE.stone], [0.38, 0.2, PALETTE.frostRock], [0.22, 0.16, PALETTE.podTrim],
].reduce<{ blocks: Block[]; y: number }>(
  ({ blocks, y }, [width, tall, color], index) => ({
    blocks: [
      ...blocks,
      {
        at: [Math.sin(index * 2.2) * 0.05, y, Math.cos(index * 1.7) * 0.05], size: [width as number, tall as number, 0],
        sides: 7, yaw: index * 0.9, taper: 0.86, wear: 0.05, color: color as string,
      },
    ],
    y: y + (tall as number) - 0.02,
  }),
  { blocks: [], y: -0.15 },
).blocks;

/** Short striped posts that mark the trail when the snow is deep. */
const markers = TRAIL.slice(0, -1).flatMap(([x, z], index): Block[] => {
  const [nextX, nextZ] = TRAIL[index + 1];
  const along = Math.hypot(nextX - x, nextZ - z);
  // On the uphill side, clear of anyone walking.
  const at = [x + ((nextZ - z) / along) * -1.7, z + ((nextX - x) / along) * 1.7];
  const ground = height(at[0], at[1]);
  return [
    { at: [at[0], ground - 0.4, at[1]], size: [0.13, 1.4, 0.13], color: PALETTE.woodDark },
    { at: [at[0], ground + 0.72, at[1]], size: [0.15, 0.2, 0.15], color: PALETTE.podTrim, solid: false },
  ];
});

/** A ledge on the eastern mountain, looking out across the valley. */
export function Viewpoint() {
  return (
    <>
      <Blocks blocks={markers} />
      <group position={[VIEWPOINT.x, VIEWPOINT.height, VIEWPOINT.z]}>
        <Blocks blocks={BLOCKS} />
        <group position={[0.7, 0, 0.3]} rotation-y={1.15}>
          <Blocks blocks={BENCH} />
        </group>
        <Telescope
          id="frozen-outpost.telescope"
          position={[-1.5, -0.03, -1.4]}
          rotation={0.39}
          text={[
            'The moon is covered in fine straight lines. They are not cracks. They are paths, and every one of them leads somewhere.',
            'Lower down, the lens finds the cabin. From up here the lit window is the warmest thing in the whole valley.',
          ]}
        />
        <Inspectable
          id="frozen-outpost.cairn"
          prompt="Look at the cairn"
          position={[-1.3, 0, 1.5]}
          focusOffset={[0, 0.9, 0]}
          bodyRadius={0.8}
          markerOffset={0.85}
          inspection={{
            title: 'The cairn',
            text: [
              'Every stone is a different kind of rock. One is red and sandy. One has a trace of moss. One is not from any world you know.',
              'Nobody stacked this alone. Each visitor seems to have carried one stone here, set it on the pile and enjoyed the view.',
            ],
          }}
        >
          <Blocks blocks={CAIRN} />
        </Inspectable>
      </group>
    </>
  );
}
