import { blockSpanning, type Block } from './Blocks';

/** A door or window, measured along the wall and up from the floor. */
export interface Opening {
  from: number;
  to: number;
  /** Height of the sill. Leave out for a doorway. */
  sill?: number;
  top: number;
}

interface WallSpec {
  /** The direction the wall runs in. */
  along: 'x' | 'z';
  from: number;
  to: number;
  /** Centre line of the wall, on the other axis. */
  at: number;
  thickness: number;
  height: number;
  /** Depth of the footing below the floor, so slopes never show a gap. */
  footing?: number;
  openings?: readonly Opening[];
  look: Pick<Block, 'color' | 'wear'>;
}

/** Splits a straight wall into blocks around its doors and windows. */
export function wallBlocks(spec: WallSpec): Block[] {
  const { along, from, to, at, thickness, height, footing = 0.4, openings = [], look } = spec;
  const piece = (start: number, end: number, bottom: number, top: number): Block[] => {
    if (end - start < 0.01 || top - bottom < 0.01) return [];
    const across = [at - thickness / 2, at + thickness / 2] as const;
    const length = [start, end] as const;
    return [
      along === 'x'
        ? blockSpanning(length, [bottom, top], across, look)
        : blockSpanning(across, [bottom, top], length, look),
    ];
  };

  const blocks: Block[] = [];
  let reached = from;
  for (const { from: start, to: end, sill, top } of [...openings].sort((a, b) => a.from - b.from)) {
    blocks.push(...piece(reached, start, -footing, height));
    if (sill !== undefined) blocks.push(...piece(start, end, -footing, sill));
    blocks.push(...piece(start, end, top, height));
    reached = end;
  }
  return [...blocks, ...piece(reached, to, -footing, height)];
}
