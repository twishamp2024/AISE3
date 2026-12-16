import { CuboidCollider, CylinderCollider } from '@react-three/rapier';
import { CylinderGeometry, Euler, Vector3 } from 'three';
import { facetMaterial } from '@/art/materials';
import { merge, paint, place, roughen, taperedBox, type FacetColor } from '@/art/geometry';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';

export interface Block {
  /** Centre of the base. */
  at: readonly [number, number, number];
  /** For round blocks, width is the diameter and depth is ignored. */
  size: readonly [width: number, height: number, depth: number];
  /** Makes a round block, such as a column, with this many sides. */
  sides?: number;
  yaw?: number;
  /** Leans the block about its base: around X, then around Z. */
  tilt?: readonly [x: number, z: number];
  color: FacetColor;
  /** Top size as a fraction of the base. */
  taper?: number;
  /** How far corners stray, for worn or hand-cut shapes. */
  wear?: number;
  /** Set to false for decoration the explorer can pass through. */
  solid?: boolean;
}

type Span = readonly [from: number, to: number];

/** Describes a block by its edges, which suits walls and floors that must meet. */
export const blockSpanning = (
  [x0, x1]: Span,
  [y0, y1]: Span,
  [z0, z1]: Span,
  look: Pick<Block, 'color' | 'wear' | 'solid'>,
): Block => ({
  at: [(x0 + x1) / 2, y0, (z0 + z1) / 2],
  size: [x1 - x0, y1 - y0, z1 - z0],
  ...look,
});

const rotationOf = ({ yaw = 0, tilt = [0, 0] }: Block): [number, number, number] => [
  tilt[0],
  yaw,
  tilt[1],
];

export function blockGeometry(block: Block, seed: number) {
  const { at, size, sides, color, taper = 1, wear = 0 } = block;
  const [width, height, depth] = size;
  const shape = sides
    ? place(new CylinderGeometry((width / 2) * taper, width / 2, height, sides), {
        at: [0, height / 2, 0],
      })
    : taperedBox([width, depth], [width * taper, depth * taper], height);
  return place(paint(roughen(shape, wear, seed), color), { at, rotate: rotationOf(block) });
}

function BlockCollider({ block }: { block: Block }) {
  const [width, height, depth] = block.size;
  const rotation = rotationOf(block);
  const center = new Vector3(0, height / 2, 0)
    .applyEuler(new Euler(...rotation))
    .add(new Vector3(...block.at))
    .toArray();
  const shared = { position: center, rotation, collisionGroups: ColliderGroup.solid };
  return block.sides ? (
    <CylinderCollider args={[height / 2, (width / 2) * 0.97]} {...shared} />
  ) : (
    <CuboidCollider args={[width / 2, height / 2, depth / 2]} {...shared} />
  );
}

/** Structures described as data: one merged mesh, with a collider per block. */
export function Blocks({ blocks }: { blocks: readonly Block[] }) {
  const geometry = useDisposable(() => merge(blocks.map(blockGeometry)));
  return (
    <>
      <mesh geometry={geometry} material={facetMaterial} castShadow receiveShadow />
      {blocks.map((block, index) =>
        block.solid === false ? null : <BlockCollider key={index} block={block} />,
      )}
    </>
  );
}
