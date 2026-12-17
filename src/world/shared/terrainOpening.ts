import { BufferAttribute, BufferGeometry } from 'three';
import type { TerrainMesh } from './terrainMesh';

/** Corners of a convex shape on the ground, in order around it. */
export type Outline = readonly (readonly [x: number, z: number])[];

type Corner = readonly [x: number, y: number, z: number];

/** A regular outline, such as the mouth of a well. `turn` of 0 puts a corner on +Z. */
export const regularOutline = (x: number, z: number, radius: number, sides: number, turn = 0): Outline =>
  Array.from({ length: sides }, (_, index) => {
    const angle = turn + (index / sides) * Math.PI * 2;
    return [x + Math.sin(angle) * radius, z + Math.cos(angle) * radius] as const;
  });

/** Splits a flat shape along a vertical plane through `a` and `b`. */
function split(shape: readonly Corner[], a: readonly [number, number], b: readonly [number, number], inward: number) {
  const side = ([x, , z]: Corner) => ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) * inward;
  const inside: Corner[] = [];
  const outside: Corner[] = [];
  shape.forEach((corner, index) => {
    const next = shape[(index + 1) % shape.length];
    const [here, there] = [side(corner), side(next)];
    if (here >= 0) inside.push(corner);
    if (here <= 0) outside.push(corner);
    if (here * there < 0) {
      const t = here / (here - there);
      const crossing: Corner = [
        corner[0] + (next[0] - corner[0]) * t, corner[1] + (next[1] - corner[1]) * t, corner[2] + (next[2] - corner[2]) * t,
      ];
      inside.push(crossing);
      outside.push(crossing);
    }
  });
  return { inside, outside };
}

/** What is left of a triangle outside the outline, or null if they do not overlap. */
export function trim(triangle: readonly Corner[], outline: Outline): Corner[][] | null {
  // Positive if the outline runs one way round, negative if the other.
  const area = outline.reduce((sum, [x, z], index) => {
    const [nextX, nextZ] = outline[(index + 1) % outline.length];
    return sum + x * nextZ - nextX * z;
  }, 0);
  const kept: Corner[][] = [];
  let rest: readonly Corner[] = triangle;
  for (let index = 0; index < outline.length; index++) {
    const { inside, outside } = split(rest, outline[index], outline[(index + 1) % outline.length], Math.sign(area));
    if (inside.length < 3) return null;
    if (outside.length >= 3) kept.push(outside);
    rest = inside;
  }
  return kept;
}

/** Cuts a hole through both what is seen and what is walked on. Frees the old geometry. */
export function cutOpening({ vertices, indices, geometry }: TerrainMesh, outline: Outline): TerrainMesh {
  const names = ['position', 'normal', 'color'] as const;
  const old = names.map((name) => geometry.getAttribute(name).array);
  const seen: number[][] = names.map(() => []);
  const corners = Array.from(vertices);
  const walked: number[] = [];

  for (let start = 0; start < indices.length; start += 3) {
    const own = [0, 1, 2].map((corner) => indices[start + corner]);
    const triangle = own.map((index): Corner => [vertices[index * 3], vertices[index * 3 + 1], vertices[index * 3 + 2]]);
    const pieces = trim(triangle, outline);
    if (!pieces) {
      walked.push(...own);
      old.forEach((values, which) => {
        for (let i = start * 3; i < start * 3 + 9; i++) seen[which].push(values[i]);
      });
      continue;
    }
    for (const piece of pieces) {
      for (let i = 2; i < piece.length; i++) {
        for (const corner of [piece[0], piece[i - 1], piece[i]]) {
          walked.push(corners.length / 3);
          corners.push(...corner);
          seen[0].push(...corner);
          // Pieces keep the shade of the facet they came from, so no cuts show.
          for (const which of [1, 2]) for (let j = 0; j < 3; j++) seen[which].push(old[which][start * 3 + j]);
        }
      }
    }
  }

  geometry.dispose();
  const cut = new BufferGeometry();
  names.forEach((name, which) => cut.setAttribute(name, new BufferAttribute(new Float32Array(seen[which]), 3)));
  return { vertices: new Float32Array(corners), indices: new Uint32Array(walked), geometry: cut };
}
