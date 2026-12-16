import { ConeGeometry, CylinderGeometry, type BufferGeometry } from 'three';
import { merge, paint, place, taperedBox, type FacetColor } from '@/art/geometry';
import { PALETTE } from '@/art/palette';

/*
 * The explorer, built from a handful of tapered boxes. Each part has its origin
 * at the joint it swings from. The face looks down -Z and the pack is on +Z.
 */

/** Joint heights and offsets in metres, used by the model's hierarchy. */
export const EXPLORER_JOINTS = {
  hipHeight: 0.86,
  hipSpread: 0.11,
  kneeDrop: 0.4,
  shoulderHeight: 0.46,
  shoulderSpread: 0.27,
  elbowDrop: 0.27,
  neckHeight: 0.53,
} as const;

const box = (
  base: [number, number],
  top: [number, number],
  height: number,
  color: FacetColor,
  at: [number, number, number] = [0, 0, 0],
  rotate: [number, number, number] = [0, 0, 0],
) => place(paint(taperedBox(base, top, height), color, 0.015), { at, rotate });

function torso(): BufferGeometry {
  return merge([
    // Jacket, with a flared hem and a belt
    box([0.42, 0.28], [0.36, 0.23], 0.14, PALETTE.jacketShade, [0, -0.08, 0]),
    box([0.375, 0.245], [0.375, 0.245], 0.05, PALETTE.boots, [0, 0.05, 0]),
    box([0.36, 0.23], [0.44, 0.27], 0.4, PALETTE.jacket, [0, 0.1, 0]),
    // Scarf, with a loose end over the chest
    box([0.29, 0.28], [0.22, 0.22], 0.1, PALETTE.scarf, [0, 0.46, 0]),
    box([0.07, 0.03], [0.1, 0.04], 0.24, PALETTE.scarf, [0.08, 0.27, -0.145], [0.06, 0, 0.12]),
    // Pack, with its flap, pocket and bedroll
    box([0.32, 0.17], [0.28, 0.14], 0.38, PALETTE.pack, [0, 0.1, 0.21]),
    box([0.33, 0.19], [0.26, 0.13], 0.09, PALETTE.packShade, [0, 0.42, 0.21]),
    box([0.2, 0.06], [0.18, 0.04], 0.15, PALETTE.packShade, [0, 0.14, 0.31]),
    place(paint(new CylinderGeometry(0.075, 0.075, 0.42, 7), PALETTE.canvasShade, 0.02), {
      at: [0, 0.055, 0.23],
      rotate: [0, 0, Math.PI / 2],
    }),
    // Straps
    box([0.05, 0.02], [0.05, 0.02], 0.36, PALETTE.packShade, [-0.13, 0.12, -0.13], [-0.04, 0, 0]),
    box([0.05, 0.02], [0.05, 0.02], 0.36, PALETTE.packShade, [0.13, 0.12, -0.13], [-0.04, 0, 0]),
  ]);
}

function head(): BufferGeometry {
  return merge([
    box([0.11, 0.11], [0.11, 0.11], 0.08, PALETTE.skin, [0, -0.02, 0]),
    box([0.19, 0.2], [0.24, 0.24], 0.24, PALETTE.skin, [0, 0.04, 0]),
    box([0.04, 0.04], [0.025, 0.015], 0.06, PALETTE.skin, [0, 0.12, -0.12]),
    box([0.03, 0.01], [0.03, 0.01], 0.045, PALETTE.ink, [-0.055, 0.165, -0.117]),
    box([0.03, 0.01], [0.03, 0.01], 0.045, PALETTE.ink, [0.055, 0.165, -0.117]),
    box([0.25, 0.13], [0.265, 0.17], 0.2, PALETTE.hair, [0, 0.08, 0.06]),
    // Wide-brimmed hat with a coloured band
    place(paint(new CylinderGeometry(0.24, 0.27, 0.03, 8), PALETTE.hat, 0.02), {
      at: [0, 0.275, 0],
    }),
    place(paint(new CylinderGeometry(0.152, 0.162, 0.05, 8), PALETTE.scarf, 0.01), {
      at: [0, 0.31, 0],
    }),
    place(paint(new CylinderGeometry(0.1, 0.15, 0.1, 8), PALETTE.hat, 0.02), { at: [0, 0.38, 0] }),
    place(paint(new ConeGeometry(0.1, 0.03, 8), PALETTE.hat, 0.02), { at: [0, 0.445, 0] }),
  ]);
}

const thigh = () =>
  merge([box([0.15, 0.16], [0.18, 0.2], 0.44, PALETTE.trousers, [0, -0.42, 0])]);

const shin = () =>
  merge([
    box([0.12, 0.13], [0.145, 0.155], 0.24, PALETTE.trousers, [0, -0.22, 0]),
    box([0.15, 0.17], [0.165, 0.18], 0.2, PALETTE.boots, [0, -0.4, 0]),
    box([0.15, 0.29], [0.13, 0.18], 0.1, PALETTE.boots, [0, -0.46, -0.05]),
  ]);

const upperArm = () =>
  merge([box([0.11, 0.12], [0.14, 0.16], 0.31, PALETTE.jacket, [0, -0.28, 0])]);

const forearm = () =>
  merge([
    box([0.1, 0.11], [0.11, 0.12], 0.2, PALETTE.jacketShade, [0, -0.19, 0]),
    box([0.08, 0.1], [0.09, 0.1], 0.1, PALETTE.skin, [0, -0.28, 0]),
  ]);

export interface ExplorerGeometry {
  torso: BufferGeometry;
  head: BufferGeometry;
  thigh: BufferGeometry;
  shin: BufferGeometry;
  upperArm: BufferGeometry;
  forearm: BufferGeometry;
  dispose(): void;
}

export function createExplorerGeometry(): ExplorerGeometry {
  const parts = {
    torso: torso(),
    head: head(),
    thigh: thigh(),
    shin: shin(),
    upperArm: upperArm(),
    forearm: forearm(),
  };
  return { ...parts, dispose: () => Object.values(parts).forEach((part) => part.dispose()) };
}
