import { describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import { distanceToLine } from '@/lib/geometry2d';
import { pathOf, standingPose } from '@/systems/climbing/climber';
import { turned } from '@/systems/climbing/climbPath';
import { dimensions, RING_WORLDS } from '@/systems/dimensions/catalogue';
import { loadPlace } from '@/systems/dimensions/loadPlace';
import { resolveArrival } from '@/systems/dimensions/place';
import { turnToPortal } from '@/systems/inventory/bearing';
import { journalPages } from '@/systems/journal/journalPages';
import { destinationsFrom } from '@/systems/portals/destinations';
import { parseSave, SAVE_VERSION } from '@/systems/save/saveData';
import { TOWN, WELL } from '@/world/red-frontier/settlementLayout';
import { TERRAIN } from '@/world/red-frontier/terrain';
import { buildTerrainMesh, slopeAt, type TerrainMesh } from '@/world/shared/terrainMesh';
import { regularOutline, trim } from '@/world/shared/terrainOpening';
import { ISLAND, LANDING, LANDING_CEILING, MERE, PATHS, RADIUS, SITES, WATER } from '@/world/undermere/layout';
import { steppingStones } from '@/world/undermere/steppingStones';
import { ceiling, FLOOR, height, PAVING, ROOF } from '@/world/undermere/terrain';
import { DEPTH, gloomAt, SEAM, SHAFT, WELL_CLIMB } from '@/world/well/passage';
import { shaftGeometry, widthAt } from '@/world/well/wellGeometry';

/** Area covered on the ground, seen from above. */
function coverage({ vertices, indices }: TerrainMesh): number {
  let area = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
    area += Math.abs(
      (vertices[b] - vertices[a]) * (vertices[c + 2] - vertices[a + 2]) - (vertices[c] - vertices[a]) * (vertices[b + 2] - vertices[a + 2]),
    ) / 2;
  }
  return area;
}

/** True if the ground covers a point. */
function covers({ vertices, indices }: TerrainMesh, x: number, z: number): boolean {
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((corner) => [vertices[indices[i + corner] * 3], vertices[indices[i + corner] * 3 + 2]]);
    const side = (p: number[], q: number[]) => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]);
    const sides = [side(a, b), side(b, c), side(c, a)];
    if (sides.every((value) => value > 0) || sides.every((value) => value < 0)) return true;
  }
  return false;
}

describe('an opening in the ground', () => {
  const flat = { size: 12, height: () => 0, color: () => '#fff' };
  const hole = regularOutline(0.3, -0.4, 1.1, 8);

  it('takes away exactly its own area, however it winds', () => {
    const area = (8 / 2) * 1.1 ** 2 * Math.sin(Math.PI / 4);
    const whole = coverage(buildTerrainMesh(flat));
    for (const outline of [hole, hole.toReversed()]) {
      expect(whole - coverage(buildTerrainMesh({ ...flat, openings: [outline] }))).toBeCloseTo(area, 3);
    }
  });

  it('leaves distant triangles alone', () => {
    expect(trim([[5, 0, 5], [6, 0, 5], [5, 0, 6]], hole)).toBeNull();
  });

  it('draws what it lets people walk on', () => {
    const { indices, geometry } = buildTerrainMesh({ ...flat, openings: [hole] });
    expect(geometry.getAttribute('position').count).toBe(indices.length);
    expect(geometry.getAttribute('color').count).toBe(indices.length);
  });
});

describe('the well', () => {
  const path = pathOf(WELL_CLIMB);
  const [ox, , oz] = WELL_CLIMB.top.origin;

  it('opens the ground of the square, but only inside its stones', () => {
    const ground = buildTerrainMesh(TERRAIN);
    expect(covers(ground, ox + 0.05, oz + 0.03)).toBe(false);
    for (let angle = 0; angle < 6.2; angle += 0.4) {
      const reach = WELL.radius + WELL.stone / 2;
      expect(covers(ground, ox + Math.sin(angle) * reach, oz + Math.cos(angle) * reach)).toBe(true);
    }
  });

  it('opens the roof of the cavern below', () => {
    const roof = buildTerrainMesh(ROOF);
    const [bx, , bz] = WELL_CLIMB.bottom.origin;
    expect(covers(roof, bx + 0.05, bz + 0.03)).toBe(false);
    expect(covers(roof, bx + SHAFT.radius + 0.1, bz)).toBe(true);
    expect(LANDING.height + DEPTH + SHAFT.bottom).toBeCloseTo(LANDING_CEILING);
  });

  it('stands the explorer on solid ground at both ends', () => {
    for (const side of WELL_CLIMB.sides) {
      const top = standingPose(WELL_CLIMB, 'down', side).position;
      expect(top[1]).toBeCloseTo(TOWN.y);
      expect(Math.hypot(top[0] - ox, top[2] - oz)).toBeGreaterThan(WELL.radius + WELL.stone / 2 + PLAYER.radius);
      const [x, y, z] = standingPose(WELL_CLIMB, 'up', side).position;
      expect(y - PAVING).toBeCloseTo(height(x, z), 1);
    }
  });

  it('lets the explorer through without touching the stones, the roof or the walls', () => {
    for (let along = 0; along <= path.length; along += 0.05) {
      const { position: [, y, z], tuck } = path.at(along);
      const overStones = y > -2 && Math.abs(z - WELL.radius) < WELL.stone / 2 + 0.05;
      if (overStones) expect(y + tuck * 0.42).toBeGreaterThan(WELL.rim - 0.02);
      if (z < 1.6) expect(y + PLAYER.height).toBeLessThan(WELL.roof);
      if (y < SHAFT.shoulder && y > SHAFT.bottom) expect(z + PLAYER.radius).toBeLessThan(SHAFT.radius);
    }
  });

  it('keeps the guided camera out of everything solid', () => {
    const ball = 0.12;
    for (let along = 0; along <= path.length; along += 0.05) {
      const { camera: [, y, z], guided } = path.at(along);
      if (guided < 1) continue;
      if (y > WELL.rim + ball) {
        if (z < 1.1) expect(y, `under the roof at ${along}`).toBeLessThan(WELL.roof - ball);
      } else expect(z + ball, `inside the shaft at ${along}`).toBeLessThan(y > 0 ? WELL.radius - WELL.stone / 2 : widthAt(y) - 0.05);
    }
  });

  it('is dark where the worlds meet, and bright at both ends', () => {
    expect(gloomAt(SEAM)).toBe(1);
    expect(gloomAt(SEAM + PLAYER.height)).toBe(1);
    expect([gloomAt(0), gloomAt(SHAFT.bottom), gloomAt(-DEPTH)]).toEqual([0, 0, 0]);
  });

  it('has a shaft that faces inwards', () => {
    const shaft = shaftGeometry();
    const [at, normal] = [shaft.getAttribute('position'), shaft.getAttribute('normal')];
    for (let i = 0; i < at.count; i += 3) {
      expect(at.getX(i) * normal.getX(i) + at.getZ(i) * normal.getZ(i)).toBeLessThan(0);
    }
  });
});

describe('Undermere', () => {
  it('belongs to no portal, and leaves the others as they were', () => {
    expect(dimensions().map(({ id }) => id)).toEqual([...RING_WORLDS]);
    for (const id of ['nexus', ...RING_WORLDS]) expect(destinationsFrom(id)).not.toContain('undermere');
  });

  it('always has a way out, beside the rope', async () => {
    const undermere = await loadPlace('undermere');
    const { position } = resolveArrival(undermere, { by: 'start' });
    expect(Math.hypot(position[0] - LANDING.x, position[2] - LANDING.z)).toBeLessThan(2);
    const [x, , z] = turned([0, 0, 5], 0);
    expect(turnToPortal([undermere.start!], { x: x + LANDING.x, z: z + LANDING.z }, 0)).not.toBeNull();
  });

  it('can be saved in and resumed', async () => {
    const pose = { position: [-20, 1.9, 4] as [number, number, number], heading: 1 };
    const save = {
      version: SAVE_VERSION, place: 'undermere', revision: 0, pose,
      visited: ['nexus', 'red-frontier', 'undermere'], journal: [], bag: { found: [], inUse: [] },
    };
    expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
    expect(resolveArrival(await loadPlace('undermere'), { by: 'resume', pose })).toEqual(pose);
  });

  it('has a page in the journal once it has been visited', () => {
    expect(journalPages([], ['nexus', 'undermere'])).toEqual([{ place: 'undermere', entries: [] }]);
  });

  it('stands its landmarks on level ground', () => {
    for (const site of SITES) {
      const ground = height(site.x, site.z);
      for (let angle = 0; angle < 6.2; angle += 0.5) {
        const reach = site.radius * 0.6;
        expect(height(site.x + Math.sin(angle) * reach, site.z + Math.cos(angle) * reach)).toBeCloseTo(ground, 1);
      }
    }
  });

  it('has room to stand up everywhere, with rock all round', () => {
    for (let x = -RADIUS; x <= RADIUS; x += 2) {
      for (let z = -RADIUS; z <= RADIUS; z += 2) {
        if (Math.hypot(x, z) < RADIUS) expect(ceiling(x, z) - height(x, z), `${x}, ${z}`).toBeGreaterThan(4);
      }
    }
    for (let angle = 0; angle < 6.3; angle += 0.2) {
      const [x, z] = [Math.sin(angle) * (RADIUS + 14), Math.cos(angle) * (RADIUS + 14)];
      expect(height(x, z), `wall at ${angle}`).toBeGreaterThan(ceiling(x, z));
    }
  });

  it('has paths that can be walked, and water that can be waded', () => {
    for (const path of PATHS) {
      for (let x = -RADIUS; x < RADIUS; x++) {
        for (let z = -RADIUS; z < RADIUS; z++) {
          if (distanceToLine(x, z, path) < 0.5) expect(slopeAt(height, x, z), `${x}, ${z}`).toBeLessThan(0.75);
        }
      }
    }
    for (let reach = 0; reach < MERE.radius; reach++) expect(height(MERE.x + reach, MERE.z)).toBeGreaterThan(WATER - 1);
  });

  it('has stepping stones that reach the island and both shores', () => {
    const stones = steppingStones();
    const north = stones.filter(([, z]) => z < ISLAND.z);
    const south = stones.filter(([, z]) => z > ISLAND.z);
    for (const row of [north, south]) {
      for (let i = 1; i < row.length; i++) {
        expect(Math.hypot(row[i][0] - row[i - 1][0], row[i][1] - row[i - 1][1])).toBeLessThan(1.6);
      }
      expect(height(...row[0])).toBeGreaterThan(-0.2);
      expect(height(...row.at(-1)!)).toBeGreaterThan(-0.2);
    }
  });

  it('puts every part of its floor the right way up, and its roof upside down', () => {
    for (const [spec, way] of [[FLOOR, 1], [ROOF, -1]] as const) {
      const normals = buildTerrainMesh(spec).geometry.getAttribute('normal');
      for (let i = 0; i < normals.count; i += 3) expect(normals.getY(i) * way).toBeGreaterThan(0);
    }
  });
});
