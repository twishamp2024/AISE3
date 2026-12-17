import { BufferAttribute, BufferGeometry, type ColorRepresentation } from 'three';
import { paint } from '@/art/geometry';
import { hashPoint } from '@/art/random';
import { distanceToRect, type Rect } from '@/lib/geometry2d';
import { cutOpening, type Outline } from './terrainOpening';
import { lerp, smoothstep } from '@/lib/math';

export type HeightAt = (x: number, z: number) => number;

export interface GroundPoint {
  x: number;
  y: number;
  z: number;
  /** 1 for level ground, falling to 0 for a vertical face. */
  upness: number;
}

export interface TerrainSpec {
  /** Width of the square patch, centred on the origin. */
  size: number;
  cell?: number;
  height: HeightAt;
  color: (point: GroundPoint) => ColorRepresentation;
  /** Holes cut right through, each a convex outline. Whatever frames a hole should hide its edge. */
  openings?: readonly Outline[];
  /** Faces down instead of up, for the roof of a cave. */
  overhead?: boolean;
}

export interface TerrainMesh {
  /** Shared corners, for physics. */
  vertices: Float32Array;
  indices: Uint32Array;
  /** The same triangles, split and coloured for rendering. */
  geometry: BufferGeometry;
}

export function buildTerrainMesh(spec: TerrainSpec): TerrainMesh {
  const { size, cell = 1.5, height, color, openings = [], overhead = false } = spec;
  const cells = Math.round(size / cell);
  const stride = cells + 1;
  const vertices = new Float32Array(stride * stride * 3);
  const indices = new Uint32Array(cells * cells * 6);

  for (let row = 0; row < stride; row++) {
    for (let column = 0; column < stride; column++) {
      // Shifting corners off the grid hides its regular pattern.
      const gridX = column * cell - size / 2;
      const gridZ = row * cell - size / 2;
      const x = gridX + hashPoint(gridX, 0, gridZ, 11) * cell * 0.26;
      const z = gridZ + hashPoint(gridX, 0, gridZ, 12) * cell * 0.26;
      vertices.set([x, height(x, z), z], (row * stride + column) * 3);
    }
  }

  let cursor = 0;
  for (let row = 0; row < cells; row++) {
    for (let column = 0; column < cells; column++) {
      const a = row * stride + column;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      // Alternating diagonals avoid a grain running across the ground.
      const quad = (row + column) % 2 === 0 ? [a, c, b, b, c, d] : [a, c, d, a, d, b];
      indices.set(overhead ? quad.toReversed() : quad, cursor);
      cursor += 6;
    }
  }

  const surface = new BufferGeometry();
  surface.setAttribute('position', new BufferAttribute(vertices, 3));
  surface.setIndex(new BufferAttribute(indices, 1));
  const geometry = paint(
    surface,
    ({ center, normal }) => color({ x: center.x, y: center.y, z: center.z, upness: normal.y }),
    0.018,
  );
  return openings.reduce(cutOpening, { vertices, indices, geometry });
}

/** Rise over run at a point. */
export function slopeAt(height: HeightAt, x: number, z: number): number {
  const reach = 0.6;
  const dx = height(x + reach, z) - height(x - reach, z);
  const dz = height(x, z + reach) - height(x, z - reach);
  return Math.hypot(dx, dz) / (2 * reach);
}

export interface LevelArea {
  x: number;
  z: number;
  radius: number;
  height: number;
}

/** Flattens ground for a structure, blending into what surrounds it. */
export function levelGround(current: number, x: number, z: number, area: LevelArea): number {
  const distance = Math.hypot(x - area.x, z - area.z);
  return lerp(area.height, current, smoothstep(area.radius * 0.75, area.radius * 1.25, distance));
}

/** Flattens a rectangle of ground, blending into what surrounds it over `margin`. */
export function levelRect(current: number, x: number, z: number, area: Rect, height: number, margin: number): number {
  return lerp(height, current, smoothstep(0, margin, distanceToRect(x, z, area)));
}

/** Corners of a trail that climbs: where they are, and how high. */
export type Trail = readonly (readonly [x: number, z: number, height: number])[];

/** Cuts a climbing trail into a hillside, or banks it up where the ground is low. */
export function levelTrail(
  current: number, x: number, z: number, trail: Trail, halfWidth: number, margin: number,
): number {
  let nearest = Infinity;
  let height = current;
  for (let i = 1; i < trail.length; i++) {
    const [ax, az, from] = trail[i - 1];
    const [bx, bz, to] = trail[i];
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const distance = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (distance < nearest) {
      nearest = distance;
      height = lerp(from, to, t);
    }
  }
  return lerp(height, current, smoothstep(halfWidth, halfWidth + margin, nearest));
}

/**
 * A steep ridge around a place. It is too steep to climb, so the edge of the
 * world reads as landscape and not as an invisible wall.
 */
export function enclosingRidge(x: number, z: number, radius: number, height: number): number {
  const angle = Math.atan2(z, x);
  const wander = Math.sin(angle * 5 + 0.7) * 1.3 + Math.sin(angle * 9) * 0.6;
  const crest = height * (1 + Math.sin(angle * 7 + 2) * 0.22);
  return crest * smoothstep(radius + wander, radius + wander + height * 0.62, Math.hypot(x, z));
}
