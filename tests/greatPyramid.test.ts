import { describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import type { Block } from '@/world/shared/Blocks';
import { GREAT_PYRAMID } from '@/world/wonders/lore/ancient';
import { journalText, type Certainty } from '@/world/wonders/lore/lore';
import { details } from '@/world/wonders/sites/greatPyramid/details';
import {
  AX, CLIMBS, GALLERY_FOOT, HALF, ORIGIN, PLAQUES, reachAt, SPOTS, topOf, VOIDS, cellsIn, type Point,
} from '@/world/wonders/sites/greatPyramid/layout';
import { courses, kingsChamber, madeGood, stairs } from '@/world/wonders/sites/greatPyramid/masonry';

/*
 * The pyramid is checked as the explorer would meet it: which blocks are solid,
 * where someone can stand, and whether every space can be walked or climbed to
 * from outside and back again.
 */

type Box = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];

const boxOf = ({ at: [x, y, z], size: [w, h, d], sides }: Block): Box =>
  sides ? [x - w / 2, x + w / 2, y, y + h, z - w / 2, z + w / 2] : [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];

const SOLID: Box[] = [...courses(), ...madeGood(), ...stairs(), ...kingsChamber(), ...details()]
  .filter((block) => block.solid !== false)
  .map(boxOf);
// The ground outside the pyramid, where the walk begins.
SOLID.push([-12, 12, -1, 0, -80, -HALF]);

/** Boxes bucketed by two-metre squares, so asking what is solid somewhere stays quick. */
const CELL = 2;
const buckets = new Map<string, Box[]>();
for (const box of SOLID) {
  for (let i = Math.floor(box[0] / CELL); i <= Math.floor(box[1] / CELL); i++) {
    for (let k = Math.floor(box[4] / CELL); k <= Math.floor(box[5] / CELL); k++) {
      const key = `${i},${k}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(box);
    }
  }
}
const boxesAt = (x: number, z: number) => buckets.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
const boxAround = (x: number, y: number, z: number) =>
  boxesAt(x, z).find(([x0, x1, y0, y1, z0, z1]) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1);
const inside = (x: number, y: number, z: number) => boxAround(x, y, z) !== undefined;

// The whole body, with the gap the physics keeps round it.
const RADIUS = PLAYER.radius + PLAYER.skin;
const DIAGONAL = RADIUS * Math.SQRT1_2;
const AROUND = [
  [0, 0], [RADIUS, 0], [-RADIUS, 0], [0, RADIUS], [0, -RADIUS],
  [DIAGONAL, DIAGONAL], [DIAGONAL, -DIAGONAL], [-DIAGONAL, DIAGONAL], [-DIAGONAL, -DIAGONAL],
] as const;

/** Ground underfoot, and room for the explorer's body above it. */
function standable(x: number, y: number, z: number): boolean {
  if (!inside(x, y - 0.03, z)) return false;
  for (let up = 0.2 + PLAYER.stepHeight; up <= PLAYER.height + 0.02; up += 0.3) {
    for (const [dx, dz] of AROUND) if (inside(x + dx, y + up, z + dz)) return false;
  }
  // Something low beside the explorer, such as a heap of spoil, only lets them by if they could
  // step up onto it and still stand there, with room to spare for the physics and worn edges.
  for (const dx of [RADIUS, -RADIUS]) {
    const low = boxAround(x + dx, y + 0.2, z);
    if (low && (low[3] - y > PLAYER.stepHeight || inside(x + dx, low[3] + PLAYER.height + 0.15, z))) return false;
  }
  return !inside(x, y + PLAYER.height + 0.02, z);
}

/** The tops of solid blocks at a point, highest first: the floors one might stand on there. */
const floorsAt = (x: number, z: number) =>
  [...new Set(boxesAt(x, z).filter(([x0, x1, , , z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1).map((box) => box[3]))].sort((a, b) => b - a);

const local = ([x, y, z]: readonly number[]): Point => [x - ORIGIN.x, y - ORIGIN.y, z - ORIGIN.z];
const add = (a: readonly number[], b: readonly number[]): Point => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* The walkable graph: nodes on a grid, inside every void and on the approach. */
const STEP = 0.25;
// Off the quarter-metre grid most edges lie on, so no sample sits exactly on one.
const SHIFT = STEP / 2;
const snap = (value: number) => Math.round((value - SHIFT) / STEP) * STEP + SHIFT;
const nodeKey = (x: number, y: number, z: number) => `${snap(x)},${y.toFixed(3)},${snap(z)}`;

interface Node {
  x: number;
  y: number;
  z: number;
}

const columns = new Set<string>();
const addArea = (x0: number, x1: number, z0: number, z1: number) => {
  for (let x = snap(x0 - 0.5); x <= x1 + 0.5; x += STEP) for (let z = snap(z0 - 0.5); z <= z1 + 0.5; z += STEP) columns.add(`${snap(x)},${snap(z)}`);
};
for (const v of VOIDS) {
  const cells = cellsIn(v);
  addArea(v.x[0], v.x[1], Math.min(...cells.map((cell) => cell.z[0])), Math.max(...cells.map((cell) => cell.z[1])));
}
addArea(-2, 6, -72, -51);

const nodes = new Map<string, Node>();
for (const column of columns) {
  const [x, z] = column.split(',').map(Number);
  for (const y of floorsAt(x, z)) if (standable(x, y, z)) nodes.set(nodeKey(x, y, z), { x, y, z });
}

/** Where someone walking from `from` into the next column ends up: stepping up a little, or dropping to the floor below. */
function arrive(from: Node, x: number, z: number): Node | null {
  for (const y of floorsAt(x, z)) {
    if (y > from.y + PLAYER.stepHeight) continue;
    // To step up, the physics first lifts the whole body by a full step, then moves it on:
    // there must be room for that over the step, or the explorer is stopped at its foot.
    if (y > from.y + 0.01) {
      // The body is lifted whole, so the room it needs is over all of it, not only its middle
      const lifted = from.y + PLAYER.stepHeight + PLAYER.height + 2 * PLAYER.skin + 0.03;
      if (AROUND.some(([dx, dz]) => inside(x + dx, lifted, z + dz))) return null;
    }
    return nodes.get(nodeKey(x, y, z)) ?? null;
  }
  return null;
}

function nearestNode([x, y, z]: Point): Node | null {
  let best: Node | null = null;
  let distance = 0.6;
  for (const node of nodes.values()) {
    const d = Math.hypot(node.x - x, (node.y - y) * 2, node.z - z);
    if (d < distance) [best, distance] = [node, d];
  }
  return best;
}

const climbEnds = CLIMBS.map((climb) => {
  const origin = local(climb.top.origin);
  return { top: add(origin, climb.path[0].at), bottom: add(origin, climb.path[climb.path.length - 1].at), id: climb.id };
});

function reachable(start: Node): Set<Node> {
  const climbLinks = new Map<Node, Node[]>();
  for (const { top, bottom } of climbEnds) {
    const [a, b] = [nearestNode(top), nearestNode(bottom)];
    if (!a || !b) continue;
    climbLinks.set(a, [...(climbLinks.get(a) ?? []), b]);
    climbLinks.set(b, [...(climbLinks.get(b) ?? []), a]);
  }
  const seen = new Set<Node>([start]);
  const queue = [start];
  while (queue.length) {
    const node = queue.pop()!;
    const next = [
      ...[[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]].map(([dx, dz]) => arrive(node, snap(node.x + dx), snap(node.z + dz))),
      ...(climbLinks.get(node) ?? []),
    ];
    for (const other of next) {
      if (other && !seen.has(other)) {
        seen.add(other);
        queue.push(other);
      }
    }
  }
  return seen;
}

const OUTSIDE: Point = [0, 0, -64];

describe('the Great Pyramid, as an explorer meets it', () => {
  it('has ground and headroom at a spot in every space, and at both ends of every climb', () => {
    for (const [name, [x, y, z]] of Object.entries(SPOTS)) expect(standable(x, y, z), name).toBe(true);
    for (const { id, top, bottom } of climbEnds) {
      expect(standable(...top), `${id} top`).toBe(true);
      expect(standable(...bottom), `${id} bottom`).toBe(true);
    }
  });

  it('lets every space be reached from outside, and left again', () => {
    const start = nearestNode(OUTSIDE)!;
    expect(start).toBeTruthy();
    const out = reachable(start);
    for (const [name, spot] of Object.entries(SPOTS)) {
      const node = nearestNode(spot);
      expect(node, name).toBeTruthy();
      expect(out.has(node!), `reach ${name}`).toBe(true);
      expect(reachable(node!).has(start), `leave ${name}`).toBe(true);
    }
  }, 60_000);

  it('leaves the passage under the gallery\u2019s missing floor open, with nothing over it at head height', () => {
    for (let z = -21.25; z < -15.5; z += 0.5) {
      for (let y = GALLERY_FOOT + 2.6; y < 17; y += 0.25) expect(inside(AX, y, z), `at z ${z}, height ${y}`).toBe(false);
    }
  });

  /**
   * Walking only forward, as people do on a stair, from one point to a distance along the z axis,
   * never stopped and never left straddling two heights of step for long, which makes climbing stumble.
   */
  const straight = (from: Point, toZ: number) => {
    // Keeping to the exact line given, between the points of the grid
    const near = nearestNode(from);
    expect(near && standable(from[0], near.y, near.z), `start ${from}`).toBe(true);
    let node: Node | null = { ...near!, x: from[0] };
    let straddled = 0;
    for (let z = node!.z; z < toZ; ) {
      const here: Node = node!;
      // Beside a stair that climbs too, such as a ramp's edge, rather than beside something level
      const straddling = [-1, 1].some((side) => {
        const beside = (z: number) => floorsAt(here.x + side * (RADIUS - 0.1), z).find((y) => y < here.y + PLAYER.height);
        const under = beside(here.z);
        const climbing = under !== undefined && under !== beside(here.z - STEP);
        return climbing && Math.abs(under - here.y) > 0.05 && Math.abs(under - here.y) <= PLAYER.stepHeight;
      });
      straddled = straddling ? straddled + 1 : 0;
      expect(straddled, `straddling two heights along z ${here.z}, x ${here.x}`).toBeLessThan(4);
      const next = arrive(here, here.x, snap(z + STEP));
      // Still on the line walked, not the nearest point of the grid, with room there for the body
      const fits = next !== null && standable(here.x, next.y, next.z);
      expect(fits, `blocked at x ${here.x}, z ${z.toFixed(2)}, height ${here.y}`).toBe(true);
      node = { ...next!, x: here.x };
      z += STEP;
    }
  };

  it('keeps the corbelled walls of the gallery clear of a climber\u2019s head, right by the west wall', () => {
    // Room to lift the body a whole step, and some to spare, over every step and the steps either side
    const needed = PLAYER.stepHeight + PLAYER.height + 0.25;
    for (let z = -15.375; z < 0.5; z += 0.25) {
      const line = GALLERY_FOOT + 0.25 * (Math.floor((z + 21.5) / 0.5) + 1);
      const floor = floorsAt(AX - 1.3, z).find((y) => y <= line + 0.5)!;
      for (let near = z - 0.5; near <= z + 0.5; near += 0.125) {
        for (let up = 0.5; up < needed; up += 0.1) {
          expect(inside(AX - 1.65, floor + up, near), `over z ${z}, ${up.toFixed(1)} up, at z ${near}`).toBe(false);
        }
      }
    }
  });

  it('lets someone walk straight up the gallery, by the wooden stair or the middle, into the King\u2019s Chamber', () => {
    // Anywhere across the wooden stair\u2019s width, not along one narrow line, even close by the
    // corbelled west wall, all the way up
    for (const x of [AX - 1.33, AX - 1.25, AX - 1.1, AX - 0.9]) straight([x, 13.25, -21.2], 0.4);
    straight([AX, 16.25, -15.2], 12.5);
    // Close by the east handrail, too
    straight([AX + 0.75, 16.25, -15.2], 0);
  });

  it('lets someone walk straight up the Ascending Passage and on into the Queen\u2019s Chamber', () => {
    straight([AX, 7.5, -32.75], 2);
  });

  it('keeps every room inside the masonry, apart from the ways in through the north face', () => {
    const throughFace = new Set(['entrance', 'robbers', 'north-face-corridor']);
    for (const v of VOIDS) {
      if (throughFace.has(v.id)) continue;
      for (const cell of cellsIn(v)) {
        // The top of the Descending Passage opens through the face at the entrance.
        if (v.id === 'descending' && cell.z[0] < -46) continue;
        const { height } = topOf(v);
        const reach = reachAt(Math.max(cell.top + height, 0)) - 1;
        const far = Math.max(...v.x.map(Math.abs), ...cell.z.map(Math.abs));
        expect(far, v.id).toBeLessThan(reach);
      }
    }
  });
});

describe('the pyramid, as it is drawn', () => {
  it('has no two faces in one plane where they can be seen, which would flicker', () => {
    const drawn = [...courses(), ...madeGood(), ...stairs(), ...kingsChamber(), ...details()]
      .filter((block) => !block.yaw && !block.tilt && !block.sides)
      .map(boxOf);
    // Faces grouped by the plane they lie in, facing the same way
    const planes = new Map<string, Box[]>();
    for (const box of drawn) {
      for (let axis = 0; axis < 3; axis++) {
        for (const side of [0, 1]) {
          const key = `${axis}${side}${box[axis * 2 + side].toFixed(5)}`;
          if (!planes.has(key)) planes.set(key, []);
          planes.get(key)!.push(box);
        }
      }
    }
    const shared: string[] = [];
    for (const [key, boxes] of planes) {
      const [axis, side] = [Number(key[0]), Number(key[1])];
      const [u, v] = [0, 1, 2].filter((k) => k !== axis);
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [a, b] = [boxes[i], boxes[j]];
          const lo = [Math.max(a[u * 2], b[u * 2]), Math.max(a[v * 2], b[v * 2])];
          const hi = [Math.min(a[u * 2 + 1], b[u * 2 + 1]), Math.min(a[v * 2 + 1], b[v * 2 + 1])];
          if (hi[0] - lo[0] < 0.005 || hi[1] - lo[1] < 0.005) continue;
          // Seen if any of the shared patch has open space just in front of it
          for (let p = 0; p < 25; p++) {
            const point = [0, 0, 0];
            point[axis] = a[axis * 2 + side] + (side ? 0.01 : -0.01);
            point[u] = lo[0] + ((hi[0] - lo[0]) * ((p % 5) + 0.5)) / 5;
            point[v] = lo[1] + ((hi[1] - lo[1]) * (Math.floor(p / 5) + 0.5)) / 5;
            if (!inside(point[0], point[1], point[2])) {
              shared.push(`${'xyz'[axis]} = ${a[axis * 2 + side].toFixed(2)} near ${point.map((n) => n.toFixed(2)).join(', ')}`);
              break;
            }
          }
        }
      }
    }
    expect(shared).toEqual([]);
  });
});

describe('falling out of the pyramid', () => {
  it('only happens below every floor, so the rooms in the bedrock do not send the explorer back to the factory', async () => {
    const { default: place } = await import('@/world/wonders/sites/greatPyramid');
    const deepest = Math.min(...Object.values(SPOTS).map(([, y]) => y + ORIGIN.y), ...SOLID.map(([, , y0]) => y0 + ORIGIN.y));
    // The usual safety net is above the deepest rooms: that is why the pyramid sets its own.
    expect(deepest).toBeLessThan(PLAYER.respawnBelow);
    expect(place.respawnBelow).toBeLessThan(deepest);
    expect(place.respawnBelow).toBeLessThan(place.height!(ORIGIN.x, ORIGIN.z));
  });
});

describe('what the explorer reads about it', () => {
  const certainties: readonly Certainty[] = ['Documented', 'Inferred', 'Legendary', 'Imagined'];
  const spaces = GREAT_PYRAMID.spaces ?? [];

  it('labels every space with how certain it is, and uses every label', () => {
    expect(spaces.length).toBeGreaterThan(15);
    expect(new Set(spaces.map(({ id }) => id)).size).toBe(spaces.length);
    for (const certainty of certainties) expect(spaces.some((space) => space.certainty === certainty), certainty).toBe(true);
  });

  it('never presents the island, the void or the ways into them as fact', () => {
    const byId = Object.fromEntries(spaces.map((space) => [space.id, space]));
    expect(byId.island.certainty).toBe('Legendary');
    for (const id of ['void', 'void-crawl', 'squeeze', 'corridor-gap']) expect(byId[id].certainty, id).toBe('Imagined');
  });

  it('puts a plaque beside every space, each for a space that exists', () => {
    const ids = new Set(spaces.map(({ id }) => id));
    for (const { space } of PLAQUES) expect(ids.has(space), space).toBe(true);
    expect(new Set(PLAQUES.map(({ space }) => space))).toEqual(ids);
  });

  it('writes each space in the journal with its certainty', () => {
    const lines = journalText(GREAT_PYRAMID);
    for (const space of spaces) expect(lines).toContain(`${space.name} (${space.certainty}): ${space.text}`);
  });
});
