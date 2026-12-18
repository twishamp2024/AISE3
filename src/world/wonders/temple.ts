import type { FacetColor } from '@/art/geometry';
import { blockSpanning, type Block } from '@/world/shared/Blocks';
import { alongRect, column, gable } from './build';

/**
 * A Greek temple, its door facing north towards the factory: steps all round,
 * a colonnade (doubled for a dipteral temple), and a walled cella inside it
 * with a roof on top. In the temple's own coordinates, its middle at the origin.
 */
export interface TempleSpec {
  halfX: number;
  halfZ: number;
  steps: number;
  rise: number;
  columnHeight: number;
  columnWidth: number;
  columnEvery: number;
  order: 'doric' | 'ionic';
  /** A second ring of columns inside the first. */
  dipteral?: boolean;
  cella: { halfX: number; halfZ: number; door: number; height?: number };
  stone: FacetColor;
  shade: FacetColor;
  roof: FacetColor;
}

export interface Temple {
  blocks: Block[];
  /** Height of the floor the columns stand on. */
  floor: number;
  /** Height of the ceiling inside the cella. */
  ceiling: number;
}

export function temple(spec: TempleSpec): Temple {
  const { halfX, halfZ, steps, rise, columnHeight, columnWidth, columnEvery, order, cella, stone, shade, roof } = spec;
  const blocks: Block[] = [];
  const reach = (step: number) => (steps - step) * 0.6;
  for (let step = 0; step < steps; step++) {
    blocks.push(
      blockSpanning([-halfX - reach(step), halfX + reach(step)], [step * rise, (step + 1) * rise], [-halfZ - reach(step), halfZ + reach(step)], { color: step % 2 ? stone : shade, wear: 0.03 }),
    );
  }
  const floor = steps * rise;
  const ring = (inset: number) =>
    alongRect(halfX - columnWidth - inset, halfZ - columnWidth - inset, columnEvery).flatMap(([x, z]) =>
      column({ at: [x, floor, z], height: columnHeight, width: columnWidth, color: stone, order }),
    );
  blocks.push(...ring(0));
  if (spec.dipteral) blocks.push(...ring(columnEvery * 0.8));

  // The cella: four walls, with a door in the north one.
  const wall = 0.6;
  const height = cella.height ?? columnHeight;
  const top = floor + height;
  const { halfX: cx, halfZ: cz, door } = cella;
  blocks.push(
    blockSpanning([-cx, -door / 2], [floor, top], [-cz, -cz + wall], { color: shade }),
    blockSpanning([door / 2, cx], [floor, top], [-cz, -cz + wall], { color: shade }),
    blockSpanning([-door / 2, door / 2], [floor + Math.min(height - 0.5, columnHeight * 0.72), top], [-cz, -cz + wall], { color: shade, solid: false }),
    blockSpanning([-cx, cx], [floor, top], [cz - wall, cz], { color: shade }),
    blockSpanning([-cx, -cx + wall], [floor, top], [-cz, cz], { color: shade }),
    blockSpanning([cx - wall, cx], [floor, top], [-cz, cz], { color: shade }),
  );

  // Entablature on the columns, a ceiling, then the roof.
  const beam = floor + columnHeight;
  blocks.push(
    blockSpanning([-halfX, halfX], [beam, beam + 0.9], [-halfZ, -halfZ + 1.2], { color: stone, solid: false }),
    blockSpanning([-halfX, halfX], [beam, beam + 0.9], [halfZ - 1.2, halfZ], { color: stone, solid: false }),
    blockSpanning([-halfX, -halfX + 1.2], [beam, beam + 0.9], [-halfZ, halfZ], { color: stone, solid: false }),
    blockSpanning([halfX - 1.2, halfX], [beam, beam + 0.9], [-halfZ, halfZ], { color: stone, solid: false }),
    blockSpanning([-halfX, halfX], [beam + 0.9, beam + 1.2], [-halfZ, halfZ], { color: shade, solid: false }),
    // The roof runs north to south, so the gables face the door.
    ...gable([0, beam + 1.2, 0], halfZ * 2 + 1, halfX * 2 + 1, Math.min(halfX * 0.5, 4), roof, 'z'),
  );
  return { blocks, floor, ceiling: Math.min(top, beam) };
}

/** Moves blocks from a temple's own coordinates to where it stands. */
export const placed = (blocks: readonly Block[], [x, y, z]: readonly [number, number, number]): Block[] =>
  blocks.map((block) => ({ ...block, at: [block.at[0] + x, block.at[1] + y, block.at[2] + z] }));
