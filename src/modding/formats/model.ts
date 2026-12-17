import { color, flag, list, number, object, oneOf, tuple, whole, withDefault, type Format, type Infer } from '../format';
import { degrees } from './shared';

export const SHAPES = ['block', 'column', 'cone', 'crystal', 'rock', 'ring'] as const;
export type ShapeName = (typeof SHAPES)[number];

const MOST_PARTS = 60;

/** One colour, or three: what faces up, sideways and down. */
const colors: Format<readonly [top: string, side: string, under: string]> = {
  read: (value, where, report) => {
    if (Array.isArray(value)) return tuple<[string, string, string]>([color, color, color], '[top, side, underside]').read(value, where, report);
    const single = color.read(value, where, report);
    return [single, single, single];
  },
};

const within = (reach: number) => tuple<[number, number, number]>(
  [number(-reach, reach), number(-reach, reach), number(-reach, reach)], '[x, y, z]',
);

/** A simple shape. Every one is faceted, which keeps all mods low-poly. */
const part = (largest: number, smallest: number) => object({
  shape: oneOf(SHAPES),
  /** Width, height and depth, in metres. */
  size: tuple<[number, number, number]>(
    [number(smallest, largest), number(smallest, largest), number(smallest, largest)], '[width, height, depth]',
  ),
  /** The middle of its base. */
  at: withDefault(within(largest), [0, 0, 0]),
  /** Turned about the middle of its base, in degrees. */
  turn: withDefault(tuple<[number, number, number]>([degrees, degrees, degrees], '[x, y, z] in degrees'), [0, 0, 0]),
  color: colors,
  /** How many sides a column or a cone has. */
  sides: withDefault(whole(3, 12), 7),
  /** Width of the top of a block or column, as a share of the base. */
  taper: withDefault(number(0, 2), 1),
  /** How far corners stray, as a share of the smallest side. */
  wear: withDefault(number(0, 0.4), 0),
  /** Shines whatever the light. */
  glows: withDefault(flag, false),
  /** Only matters for things standing in a world. Rings are never solid. */
  solid: withDefault(flag, true),
});

export type ModelPart = Infer<ReturnType<typeof part>>;

/** Something big enough to stand in a world. */
export const sceneryModel: Format<ModelPart[]> = list(part(24, 0.01), 1, MOST_PARTS);
/** Something to carry, or an emblem. */
export const smallModel: Format<ModelPart[]> = list(part(1.5, 0.004), 1, MOST_PARTS);

/** A ring never is, because its collider would fill the hole. */
export const isSolid = ({ solid, shape }: ModelPart) => solid && shape !== 'ring';

/** Triangles in one part. `tests/modding.test.ts` checks these against the real shapes. */
export function partFacets({ shape, sides }: Pick<ModelPart, 'shape' | 'sides'>): number {
  return { block: 12, column: sides * 4, cone: sides * 2, crystal: 8, rock: 80, ring: 120 }[shape];
}

export const solidParts = (parts: readonly ModelPart[]) => parts.filter(isSolid).length;
export const modelFacets = (parts: readonly ModelPart[]) => parts.reduce((sum, each) => sum + partFacets(each), 0);
