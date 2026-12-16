import { DoubleSide, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { PALETTE } from './palette';

/*
 * A small set of materials for the whole game. Colour lives in the vertices, so
 * unrelated objects can share a material and be merged or instanced together.
 * These last as long as the page and are never disposed.
 */

/** Default for everything lit and solid. */
export const facetMaterial = new MeshLambertMaterial({ vertexColors: true });

/** Thin sheets seen from both sides, such as canvas. */
export const sheetMaterial = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });

/** Ignores light and haze, for the sky and things far beyond the world. */
export const backdropMaterial = new MeshBasicMaterial({
  vertexColors: true,
  fog: false,
  side: DoubleSide,
});

/** Unlit but still hazy with distance: crystals, windows and glowing caps. */
export const radiantMaterial = new MeshBasicMaterial({ vertexColors: true });

/** Flat and bright, for the interaction marker. */
export const glowMaterial = new MeshBasicMaterial({ color: PALETTE.petalGold });

export const flameMaterial = new MeshBasicMaterial({ color: PALETTE.ember });
