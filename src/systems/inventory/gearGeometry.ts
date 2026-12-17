import { ConeGeometry, CylinderGeometry, OctahedronGeometry, TorusGeometry, type BufferGeometry } from 'three';
import { merge, paint, place, taperedBox } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import type { ItemId } from './equipment';

/*
 * One small model for each thing. The same shapes lie in the world, hang from
 * the explorer and are drawn in the bag. Hanging things hang from their origin.
 */

export interface GearGeometry {
  solid: BufferGeometry;
  /** Parts that shine whatever the light. */
  glow?: BufferGeometry;
}

const flat: [number, number, number] = [Math.PI / 2, 0, 0];

function lamp(): GearGeometry {
  const posts = [0, 1, 2, 3].map((index) => {
    const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
    return place(paint(new CylinderGeometry(0.008, 0.008, 0.16, 3), PALETTE.brass), {
      at: [Math.cos(angle) * 0.075, -0.21, Math.sin(angle) * 0.075],
    });
  });
  return {
    solid: merge([
      place(paint(new TorusGeometry(0.04, 0.009, 4, 7), PALETTE.brass), { at: [0, -0.035, 0] }),
      place(paint(new CylinderGeometry(0.03, 0.105, 0.06, 6), PALETTE.brass), { at: [0, -0.1, 0] }),
      place(paint(new CylinderGeometry(0.09, 0.1, 0.05, 6), PALETTE.brass), { at: [0, -0.315, 0] }),
      ...posts,
    ]),
    glow: place(paint(new OctahedronGeometry(0.05), PALETTE.ember, 0.04), { at: [0, -0.21, 0], scale: [1, 1.4, 1] }),
  };
}

function bells(): GearGeometry {
  const bell = (x: number, y: number, size: number) => [
    place(paint(new CylinderGeometry(0.018 * size, 0.06 * size, 0.085 * size, 7), PALETTE.brass, 0.05), { at: [x, y, 0] }),
    place(paint(new CylinderGeometry(0.066 * size, 0.066 * size, 0.014 * size, 7), PALETTE.brass, 0.05), {
      at: [x, y - 0.045 * size, 0],
    }),
    place(paint(new OctahedronGeometry(0.018 * size), PALETTE.ink), { at: [x, y - 0.06 * size, 0] }),
  ];
  return {
    solid: merge([
      place(paint(new TorusGeometry(0.035, 0.01, 4, 7), PALETTE.rope), { at: [0, -0.03, 0] }),
      place(paint(new CylinderGeometry(0.01, 0.01, 0.3, 4), PALETTE.rope), { at: [0, -0.2, 0] }),
      place(paint(new CylinderGeometry(0.008, 0.008, 0.14, 4), PALETTE.rope), { at: [0.04, -0.12, 0], rotate: [0, 0, 1] }),
      place(paint(new CylinderGeometry(0.008, 0.008, 0.14, 4), PALETTE.rope), { at: [-0.04, -0.21, 0], rotate: [0, 0, -1] }),
      ...bell(0.095, -0.19, 0.95),
      ...bell(-0.095, -0.28, 1.05),
      ...bell(0, -0.385, 1.2),
    ]),
  };
}

const WOOL = [PALETTE.canvasShade, PALETTE.snowField] as const;

/** Wound twice, so it sits over the collar the explorer already has. */
export const scarfLoop = () =>
  merge([
    place(
      paint(new TorusGeometry(0.17, 0.06, 5, 10), ({ center }) =>
        WOOL[Math.floor(((Math.atan2(center.y, center.x) + Math.PI) / (Math.PI * 2)) * 10) % 2],
      ),
      { rotate: flat },
    ),
    place(
      paint(new TorusGeometry(0.155, 0.055, 5, 10), ({ center }) =>
        WOOL[(Math.floor(((Math.atan2(center.y, center.x) + Math.PI) / (Math.PI * 2)) * 10) + 1) % 2],
      ),
      { at: [0, 0.07, 0], rotate: [Math.PI / 2 + 0.08, 0, 0.3] },
    ),
  ]);

/** One loose end, hanging down from its origin. */
export const scarfTail = (stripes: number) =>
  merge([
    ...Array.from({ length: stripes }, (_, index) =>
      place(paint(taperedBox([0.13, 0.028], [0.125, 0.03], 0.1), WOOL[index % 2]), { at: [0, -0.1 * (index + 1), 0] }),
    ),
    ...[-0.04, 0, 0.04].map((x) =>
      place(paint(taperedBox([0.02, 0.014], [0.026, 0.02], 0.06), WOOL[1]), { at: [x, -0.1 * stripes - 0.055, 0] }),
    ),
  ]);

const scarf = (): GearGeometry => ({
  solid: merge([scarfLoop(), place(scarfTail(4), { at: [0.06, 0.02, 0.215], rotate: [0.05, 0, 0.06] })]),
});

function compass(): GearGeometry {
  const needle = (color: string, turn: number) =>
    place(place(paint(new ConeGeometry(0.014, 0.062, 4), color), { at: [0, 0.031, 0] }), {
      at: [0, 0.028, 0], rotate: [Math.PI / 2, 0, turn],
    });
  return {
    solid: merge([
      paint(new CylinderGeometry(0.095, 0.09, 0.036, 9), PALETTE.brass, 0.05),
      place(paint(new CylinderGeometry(0.078, 0.078, 0.006, 9), PALETTE.petalWhite), { at: [0, 0.02, 0] }),
      needle(PALETTE.coral, 0.5),
      needle(PALETTE.ink, 0.5 + Math.PI),
      place(paint(new TorusGeometry(0.028, 0.008, 4, 7), PALETTE.brass), { at: [0, 0, -0.118], rotate: flat }),
    ]),
  };
}

/** A crown of down above a hanging seed, like a dandelion's but half a metre wide. */
function seed(): GearGeometry {
  const SPOKES = 9;
  const spokes = Array.from({ length: SPOKES }, (_, index) => {
    const turn = (index / SPOKES) * Math.PI * 2;
    const lean = index % 3 ? 1 : 0.45;
    const length = 0.26;
    const tip: [number, number, number] = [Math.sin(lean) * length, Math.cos(lean) * length, 0];
    const around = { rotate: [0, turn, 0] as const };
    return {
      stalk: place(
        place(paint(new CylinderGeometry(0.004, 0.006, length, 3), PALETTE.builderPearl), {
          at: [tip[0] / 2, tip[1] / 2, 0], rotate: [0, 0, -lean],
        }),
        around,
      ),
      down: place(
        place(paint(new OctahedronGeometry(0.055), PALETTE.builderPearl, 0.06), {
          at: tip, rotate: [0, 0, -lean], scale: [1, 0.45, 1],
        }),
        around,
      ),
      spark: place(place(paint(new OctahedronGeometry(0.014), PALETTE.alienGlow), { at: [tip[0], tip[1] + 0.035, 0] }), around),
    };
  });
  return {
    solid: merge([
      ...spokes.flatMap(({ stalk, down }) => [stalk, down]),
      place(paint(new CylinderGeometry(0.007, 0.007, 0.26, 4), PALETTE.alienStem), { at: [0, -0.13, 0] }),
    ]),
    glow: merge([
      place(paint(new OctahedronGeometry(0.045), PALETTE.alienGlow, 0.06), { at: [0, -0.29, 0], scale: [1, 1.5, 1] }),
      ...spokes.map(({ spark }) => spark),
    ]),
  };
}

export const gearGeometry: Record<ItemId, () => GearGeometry> = { lamp, bells, scarf, compass, seed };

/** For `useDisposable`, which frees everything a thing is made of. */
export function createGear(item: ItemId): GearGeometry & { dispose(): void } {
  const gear = gearGeometry[item]();
  return {
    ...gear,
    dispose: () => {
      gear.solid.dispose();
      gear.glow?.dispose();
    },
  };
}
