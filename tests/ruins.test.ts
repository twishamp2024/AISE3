import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import { distanceToRect } from '@/lib/geometry2d';
import {
  CHAMBER,
  CHAMBER_DEPTH,
  CORRIDOR_FLOOR,
  COURT,
  COURT_FLOOR,
  GROUND_LEVEL,
  inside,
  PAVING_THICKNESS,
  shelterAt,
  SKYLIGHT,
  STAIR_OPENING,
  STAIRS,
} from '@/world/forgotten-ruins/courtyardLayout';
import { TERRAIN } from '@/world/forgotten-ruins/terrain';
import { buildTerrainMesh } from '@/world/shared/terrainMesh';

const { geometry } = buildTerrainMesh(TERRAIN);
const corners = geometry.getAttribute('position');

/** Triangles near the courtyard, relative to it. */
const triangles: [Vector3, Vector3, Vector3][] = [];
for (let i = 0; i < corners.count; i += 3) {
  const triangle = [0, 1, 2].map((j) =>
    new Vector3().fromBufferAttribute(corners, i + j).sub(new Vector3(COURT.x, COURT.y, COURT.z)),
  ) as [Vector3, Vector3, Vector3];
  if (triangle.some(({ x, z }) => distanceToRect(x, z, COURT_FLOOR) < 10)) triangles.push(triangle);
}

/** Highest ground at a point, relative to the paving. */
function groundAt(x: number, z: number): number {
  const ray = new Ray(new Vector3(x, 50, z), new Vector3(0, -1, 0));
  const hit = new Vector3();
  return Math.max(
    ...triangles.map(([a, b, c]) => (ray.intersectTriangle(a, b, c, false, hit) ? hit.y : -Infinity)),
  );
}

function* samples({ minX, maxX, minZ, maxZ }: typeof CHAMBER, spacing = 0.25) {
  for (let x = minX + 0.01; x < maxX; x += spacing) {
    for (let z = minZ + 0.01; z < maxZ; z += spacing) yield [x, z] as const;
  }
}

describe('the chamber under the courtyard', () => {
  it('has no ground poking up through its floor', () => {
    for (const [x, z] of samples(CHAMBER)) expect(groundAt(x, z)).toBeLessThan(-CHAMBER_DEPTH);
  });

  it('has no ground poking up through the stairs', () => {
    const { minX, maxX, top, tread, rise } = STAIRS;
    for (const [x, z] of samples({ minX, maxX, minZ: top, maxZ: CHAMBER.minZ })) {
      const step = Math.floor((z - top) / tread) + 1;
      expect(groundAt(x, z)).toBeLessThan(-step * rise);
    }
  });

  it('leaves no pit showing around the paving', () => {
    for (const [x, z] of samples({ minX: -9, maxX: 9, minZ: -11.4, maxZ: 10.5 })) {
      if (!inside(x, z, COURT_FLOOR)) expect(groundAt(x, z)).toBeGreaterThan(GROUND_LEVEL - COURT.y - 0.3);
    }
  });

  it('keeps ground below the paving and the corridor floor', () => {
    for (const floor of [COURT_FLOOR, CORRIDOR_FLOOR]) {
      for (const [x, z] of samples(floor, 0.5)) expect(groundAt(x, z)).toBeLessThan(0);
    }
  });

  it('has stairs the explorer can walk, with room to stand all the way down', () => {
    const { steps, tread, rise, top } = STAIRS;
    expect(rise).toBeLessThan(PLAYER.stepHeight);
    expect(top + (steps - 1) * tread).toBeLessThanOrEqual(CHAMBER.minZ);
    const stepUnderEdge = Math.floor((STAIR_OPENING.maxZ - top) / tread) + 1;
    expect(stepUnderEdge * rise - PAVING_THICKNESS).toBeGreaterThan(PLAYER.height + 0.2);
  });

  it('has its skylight above the chamber, clear of the stairs', () => {
    expect(SKYLIGHT.minX).toBeGreaterThan(CHAMBER.minX);
    expect(SKYLIGHT.maxX).toBeLessThan(CHAMBER.maxX);
    expect(SKYLIGHT.maxZ).toBeLessThan(CHAMBER.maxZ);
    expect(SKYLIGHT.minZ).toBeGreaterThan(STAIR_OPENING.maxZ);
  });
});

describe('shelterAt', () => {
  it('is zero in the open, partial in the corridor and full underground', () => {
    expect(shelterAt(0, 0, 0)).toBe(0);
    expect(shelterAt(3, 0, -14.7)).toBeCloseTo(0.45);
    expect(shelterAt(0, -CHAMBER_DEPTH, 1.5)).toBe(1);
  });

  it('deepens gradually on the way down the stairs', () => {
    const halfway = shelterAt(3, -2, -5);
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(1);
  });
});
