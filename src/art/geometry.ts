import { BoxGeometry, BufferAttribute, Color, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { BufferGeometry, ColorRepresentation } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hashPoint } from './random';

/*
 * Building blocks for the game's low-poly look. Everything is made in code:
 * take a simple shape, nudge its corners, colour each facet, then merge.
 */

export interface Placement {
  at?: readonly [number, number, number];
  rotate?: readonly [number, number, number];
  scale?: number | readonly [number, number, number];
}

export interface FacetInfo {
  center: Vector3;
  normal: Vector3;
}

export type FacetColor = ColorRepresentation | ((facet: FacetInfo) => ColorRepresentation);

/** Moves a geometry into position. Changes it in place and returns it. */
export function place<T extends BufferGeometry>(geometry: T, placement: Placement): T {
  const { at = [0, 0, 0], rotate = [0, 0, 0], scale = 1 } = placement;
  const size = typeof scale === 'number' ? ([scale, scale, scale] as const) : scale;
  return geometry.applyMatrix4(
    new Matrix4().compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(...rotate)),
      new Vector3(...size),
    ),
  ) as T;
}

/**
 * Pushes corners about for a hand-cut look. Corners that share a position move
 * together, so no gaps open between facets.
 */
export function roughen<T extends BufferGeometry>(geometry: T, amount: number, seed = 1): T {
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    position.setXYZ(
      i,
      x + hashPoint(x, y, z, seed) * amount,
      y + hashPoint(x, y, z, seed + 1) * amount,
      z + hashPoint(x, y, z, seed + 2) * amount,
    );
  }
  return geometry;
}

/**
 * Splits a shape into separate flat facets with one colour each. `variation`
 * shifts each facet's lightness a little, so large surfaces stay lively.
 */
export function paint(source: BufferGeometry, color: FacetColor, variation = 0.03): BufferGeometry {
  const geometry = source.index ? source.toNonIndexed() : source;
  if (geometry !== source) source.dispose();
  for (const name of Object.keys(geometry.attributes)) {
    if (name !== 'position') geometry.deleteAttribute(name);
  }
  // Without an index, this gives every facet its own flat normal.
  geometry.computeVertexNormals();

  const position = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(position.count * 3);
  const facet: FacetInfo = { center: new Vector3(), normal: new Vector3() };
  const corner = new Vector3();
  const shade = new Color();

  for (let i = 0; i < position.count; i += 3) {
    facet.center.set(0, 0, 0);
    for (let j = 0; j < 3; j++) {
      facet.center.add(corner.fromBufferAttribute(position, i + j));
    }
    facet.center.divideScalar(3);
    facet.normal.fromBufferAttribute(normals, i);

    shade.set(typeof color === 'function' ? color(facet) : color);
    const { x, y, z } = facet.center;
    shade.offsetHSL(0, 0, hashPoint(x, y, z, 7) * variation);
    for (let j = 0; j < 3; j++) shade.toArray(colors, (i + j) * 3);
  }

  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

/** Combines painted parts into one geometry, and so one draw call. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts);
  if (!merged) throw new Error('Only painted geometries can be merged together.');
  parts.forEach((part) => part.dispose());
  return merged;
}

/** A box whose top can be a different size from its base. Sits on y = 0. */
export function taperedBox(
  base: readonly [width: number, depth: number],
  top: readonly [width: number, depth: number],
  height: number,
): BufferGeometry {
  const geometry = new BoxGeometry(1, 1, 1);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const upper = position.getY(i) > 0;
    const [width, depth] = upper ? top : base;
    position.setXYZ(i, position.getX(i) * width, upper ? height : 0, position.getZ(i) * depth);
  }
  return geometry;
}
