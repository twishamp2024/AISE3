import { describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import type { Block } from '@/world/shared/Blocks';
import { GREAT_WALL } from '@/world/wonders/lore/modern';
import { journalText, type Certainty } from '@/world/wonders/lore/lore';
import { breachSpan } from '@/world/wonders/sites/greatWall/forms';
import { beacon, fort } from '@/world/wonders/sites/greatWall/fort';
import {
  BREACH, groundAt, JOINTS, MIN_TREAD, PLAQUES, RISE, RUNS, runPoint, SECRET_GATE, SPOTS, TOWER, TOWER_STAIR_RISE, walkAt, WALL, type Point,
} from '@/world/wonders/sites/greatWall/layout';
import { wall } from '@/world/wonders/sites/greatWall/wall';

/*
 * The Great Wall is checked as the explorer would meet it: which blocks are
 * solid, where someone can stand, and whether every space can be walked to
 * from where the factory lands and back again: through the fort's gates and
 * up its ramps, along the wall into the towers and up to their roofs, up the
 * steep climb past the barrier walls, down into the breach, through the
 * hidden gate and up the beacon tower.
 */

/** A solid block as a box turned about its base: its middle, its turn, its half-sizes and its heights. */
interface Box {
  x: number;
  z: number;
  cos: number;
  sin: number;
  hw: number;
  hd: number;
  y0: number;
  y1: number;
  bounds: readonly [number, number, number, number];
}

const boxOf = ({ at: [x, y, z], size: [w, h, d], sides, yaw = 0 }: Block): Box => {
  const hw = w / 2;
  const hd = (sides ? w : d) / 2;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const ex = Math.abs(cos) * hw + Math.abs(sin) * hd;
  const ez = Math.abs(sin) * hw + Math.abs(cos) * hd;
  return { x, z, cos, sin, hw, hd, y0: y, y1: y + h, bounds: [x - ex, x + ex, z - ez, z + ez] };
};

const ALL = [...wall(), ...fort(), ...beacon()];
const SOLID: Box[] = ALL.filter((block) => block.solid !== false).map(boxOf);

const CELL = 2;
const buckets = new Map<string, Box[]>();
for (const box of SOLID) {
  const [x0, x1, z0, z1] = box.bounds;
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
    for (let k = Math.floor(z0 / CELL); k <= Math.floor(z1 / CELL); k++) {
      const key = `${i},${k}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(box);
    }
  }
}
const boxesAt = (x: number, z: number) => buckets.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];

/** Whether a point is inside a box, in the box's own frame: local x runs along (cos, -sin). */
const inBox = (box: Box, x: number, z: number) => {
  const dx = x - box.x;
  const dz = z - box.z;
  const u = dx * box.cos - dz * box.sin;
  const v = dx * box.sin + dz * box.cos;
  return Math.abs(u) < box.hw && Math.abs(v) < box.hd;
};

const inside = (x: number, y: number, z: number) =>
  y < groundAt(x, z) || boxesAt(x, z).some((box) => y > box.y0 && y < box.y1 && inBox(box, x, z));

const RADIUS = PLAYER.radius - 0.04;
const AROUND = [[0, 0], [RADIUS, 0], [-RADIUS, 0], [0, RADIUS], [0, -RADIUS]] as const;

function standable(x: number, y: number, z: number): boolean {
  if (!inside(x, y - 0.03, z)) return false;
  for (let up = 0.2 + PLAYER.stepHeight; up <= PLAYER.height + 0.02; up += 0.3) {
    for (const [dx, dz] of AROUND) if (inside(x + dx, y + up, z + dz)) return false;
  }
  return !inside(x, y + PLAYER.height + 0.02, z);
}

/** Every floor at a point, highest first: the tops of solid blocks there, and the ground, unless something is laid over it. */
const floorsAt = (x: number, z: number) =>
  [...new Set([groundAt(x, z), ...boxesAt(x, z).filter((box) => inBox(box, x, z)).map((box) => box.y1)].map((y) => Math.round(y * 1000) / 1000))]
    .filter((y) => !inside(x, y + 0.01, z))
    .sort((a, b) => b - a);

/* The walkable graph, on a grid over the parts of the site worth walking. */
const STEP = 0.25;
const SHIFT = STEP / 2;
const snap = (value: number) => Math.round((value - SHIFT) / STEP) * STEP + SHIFT;

interface Node {
  key: string;
  x: number;
  y: number;
  z: number;
}

/** Whether a column is worth walking: the paths and buildings, not the whole forest. */
const within = (x: number, z: number, [x0, x1]: readonly [number, number], [z0, z1]: readonly [number, number]) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
const masked = (x: number, z: number) =>
  within(x, z, [-30, 30], [-8, 104]) ||
  within(x, z, [-62, -22], [-2, 32]) ||
  within(x, z, [18, 156], [48, 86]) ||
  within(x, z, [-106, -18], [50, 80]) ||
  within(x, z, [18, 50], [28, 100]);

const nodes = new Map<string, Node>();
const columns = new Map<string, Node[]>();
for (let x = snap(-106); x <= 156; x += STEP) {
  for (let z = snap(-8); z <= 104; z += STEP) {
    const [sx, sz] = [snap(x), snap(z)];
    if (!masked(sx, sz)) continue;
    const list: Node[] = [];
    for (const y of floorsAt(sx, sz)) {
      if (!standable(sx, y, sz)) continue;
      const node = { key: `${sx},${y},${sz}`, x: sx, y, z: sz };
      nodes.set(node.key, node);
      list.push(node);
    }
    if (list.length) columns.set(`${sx},${sz}`, list);
  }
}

/** The physics steps up to 0.42 m, but only climbs a stair smoothly when each step is well below that. */
const CLIMB = 0.36;

/** Stepping up, the physics first lifts the whole body by its full step height, so there must be room for that. */
const lifts = ({ x, y, z }: Node, [dx, dz]: readonly [number, number]) => {
  const top = y + PLAYER.stepHeight + PLAYER.height - 0.05;
  // Its front meets the riser anywhere within a grid step ahead, so its back may be that much further behind
  const back = (PLAYER.radius + STEP) / STEP;
  return [[0, 0], [-dx * back, -dz * back], [dz / STEP * PLAYER.radius, dx / STEP * PLAYER.radius], [-dz / STEP * PLAYER.radius, -dx / STEP * PLAYER.radius]]
    // Only a ceiling counts: where the body itself could not be, there is a wall, not a roof
    .every(([ox, oz]) => !inside(x + ox, top, z + oz) || inside(x + ox, y + 1, z + oz));
};

/** Walking from a node into the next column: up a step, or down to whatever floor is below. */
function arrive(from: Node, x: number, z: number): Node | null {
  const way = [x - from.x, z - from.z] as const;
  const list = columns.get(`${snap(x)},${snap(z)}`);
  if (!list) return null;
  const floors = floorsAt(snap(x), snap(z));
  for (const y of floors) {
    if (y > from.y + CLIMB) continue;
    if (y > from.y + 0.01 && !lifts(from, way)) return null;
    return list.find((node) => node.y === y) ?? null;
  }
  return null;
}

const forward = new Map<Node, Node[]>();
const backward = new Map<Node, Node[]>();
for (const node of nodes.values()) {
  for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
    const other = arrive(node, node.x + dx, node.z + dz);
    if (!other) continue;
    forward.set(node, [...(forward.get(node) ?? []), other]);
    backward.set(other, [...(backward.get(other) ?? []), node]);
  }
}

function search(start: Node, edges: Map<Node, Node[]>): Set<Node> {
  const seen = new Set<Node>([start]);
  const queue = [start];
  while (queue.length) {
    for (const other of edges.get(queue.pop()!) ?? []) {
      if (!seen.has(other)) {
        seen.add(other);
        queue.push(other);
      }
    }
  }
  return seen;
}

function nearestNode([x, y, z]: Point): Node | null {
  let best: Node | null = null;
  let distance = 0.6;
  for (const node of nodes.values()) {
    if (Math.abs(node.x - x) > 0.6 || Math.abs(node.z - z) > 0.6) continue;
    const d = Math.hypot(node.x - x, (node.y - y) * 2, node.z - z);
    if (d < distance) [best, distance] = [node, d];
  }
  return best;
}

describe('The Great Wall, as an explorer meets it', () => {
  it('has ground and headroom at a spot in every space', () => {
    const failed = Object.entries(SPOTS).filter(([, [x, y, z]]) => !standable(x, y, z)).map(([name]) => name);
    expect(failed).toEqual([]);
  });

  it('lets every space be reached from where the factory lands, and left again', () => {
    const start = nearestNode(SPOTS.valley)!;
    expect(start).toBeTruthy();
    const reached = search(start, forward);
    const leaving = search(start, backward);
    const unreached: string[] = [];
    const trapped: string[] = [];
    for (const [name, spot] of Object.entries(SPOTS)) {
      const node = nearestNode(spot);
      if (!node || !reached.has(node)) unreached.push(name);
      if (!node || !leaving.has(node)) trapped.push(name);
    }
    expect(unreached).toEqual([]);
    expect(trapped).toEqual([]);
  });

  it('never steps higher than a quarter of a metre, or narrower than the steep stretch allows', () => {
    for (const run of Object.values(RUNS)) {
      expect(run.tread).toBeGreaterThanOrEqual(MIN_TREAD);
      if (run.count > 1) expect(Math.abs(run.y[1] - run.y[0]) / (run.count - 1)).toBeLessThanOrEqual(RISE + 1e-9);
    }
    expect(TOWER_STAIR_RISE).toBeLessThanOrEqual(RISE);
    expect(RUNS.steep.tread).toBeLessThan(0.5);
  });

  it('keeps the walk well above the ground, so the wall stands as high as it should', () => {
    for (const run of Object.values(RUNS)) {
      for (let u = 0; u < run.length; u += 0.5) {
        for (const v of [-WALL.half, 0, WALL.half]) {
          const [x, z] = runPoint(run, u, v);
          expect(walkAt(run, u) - groundAt(x, z)).toBeGreaterThan(5.5);
        }
      }
    }
  });

  it('lets the hidden gate be walked through the foot of the wall', () => {
    const run = RUNS[SECRET_GATE.run];
    const inside = nearestNode((() => { const [x, z] = runPoint(run, SECRET_GATE.u, -WALL.half - 1.5); return [x, groundAt(x, z), z] as Point; })())!;
    const outside = nearestNode((() => { const [x, z] = runPoint(run, SECRET_GATE.u, WALL.half + 1.5); return [x, groundAt(x, z), z] as Point; })())!;
    const middle = nearestNode(SPOTS['secret-gate'])!;
    expect(inside && outside && middle).toBeTruthy();
    expect(search(inside, forward).has(outside)).toBe(true);
    expect(middle.y).toBeLessThan(walkAt(run, SECRET_GATE.u) - 5);
  });

  it('opens a breach in the wild wall down to the ground, which can be climbed into and out of', () => {
    const run = RUNS[BREACH.run];
    const span = breachSpan(run)!;
    expect(span).toBeTruthy();
    const gap = nearestNode(SPOTS['meng-jiangnu'])!;
    const [x, z] = runPoint(run, BREACH.u);
    expect(gap.y).toBeLessThan(groundAt(x, z) + 0.6);
    const walk = nearestNode(SPOTS['wild-wall'])!;
    expect(search(walk, forward).has(gap)).toBe(true);
    expect(search(gap, forward).has(walk)).toBe(true);
  });

  it('lets the roof of every reachable hollow tower be climbed to from its lower storey', () => {
    for (const id of ['east1', 'east2', 'west1'] as const) {
      const { at: [x, z], floor } = JOINTS[id];
      const below = nearestNode([x + 3.2, floor, z + 3.2]);
      const roof = nearestNode([x + 3.4, floor + TOWER.roof, z - 1]);
      expect(below && roof && search(below, forward).has(roof)).toBe(true);
      expect(below && roof && search(roof, forward).has(below)).toBe(true);
    }
  });

  it('labels every space, with a plaque and a standing spot for each and the legendary and imagined ones marked', () => {
    const spaces = GREAT_WALL.spaces ?? [];
    const valid: Certainty[] = ['Documented', 'Inferred', 'Legendary', 'Imagined'];
    for (const space of spaces) expect(valid).toContain(space.certainty);
    const ids = new Set(spaces.map((space) => space.id));
    expect(new Set(PLAQUES.map((plaque) => plaque.space))).toEqual(ids);
    expect(new Set(Object.keys(SPOTS))).toEqual(ids);
    expect(spaces.find((space) => space.id === 'meng-jiangnu')?.certainty).toBe('Legendary');
    expect(spaces.find((space) => space.id === 'beacon-stair')?.certainty).toBe('Imagined');
    expect(spaces.find((space) => space.id === 'vaults')?.certainty).toBe('Imagined');
    expect(spaces.find((space) => space.id === 'gate-tower')?.certainty).toBe('Inferred');
    expect(journalText(GREAT_WALL).join('\n')).toContain('Imagined');
  });

  it('puts no plaque inside a wall', () => {
    const blocked = PLAQUES.filter(({ at: [x, y, z] }) => inside(x, y + 0.3, z)).map(({ space }) => space);
    expect(blocked).toEqual([]);
  });

  it('keeps its colliders within reason', () => {
    expect(SOLID.length).toBeLessThan(6000);
  });

  it('keeps the factory\u2019s landing level', () => {
    for (const [x, z] of [[0, -20], [-10, -10], [10, -6], [0, 0]]) expect(groundAt(x, z)).toBeCloseTo(0, 3);
  });
});
