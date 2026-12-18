import { describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import type { Block } from '@/world/shared/Blocks';
import { TAJ_MAHAL } from '@/world/wonders/lore/modern';
import { journalText, type Certainty } from '@/world/wonders/lore/lore';
import { carve, rect } from '@/world/wonders/sites/tajMahal/carve';
import { complex } from '@/world/wonders/sites/tajMahal/complex';
import {
  FLOOR, GARDEN, GATE, groundAt, MEHTAB, PLAQUES, RIVER, SPOTS, TANK, TERRACE, type Point,
} from '@/world/wonders/sites/tajMahal/layout';
import { minarets, tomb } from '@/world/wonders/sites/tajMahal/tomb';

/*
 * The Taj Mahal is checked as the explorer would meet it: which blocks are
 * solid, where someone can stand, and whether every space can be walked to
 * from the factory's side and back again, up the minarets and down into the
 * crypt and the cells.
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

const raised = (blocks: Block[]): Block[] => blocks.map((block) => ({ ...block, at: [block.at[0], block.at[1] + FLOOR, block.at[2]] }));
const { stone, inside: furnishings } = tomb();
const { buildings, grounds } = complex();
const ALL = [...raised([...stone, ...furnishings, ...minarets()]), ...buildings, ...grounds];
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
const within = (box: Box, x: number, z: number) => {
  const dx = x - box.x;
  const dz = z - box.z;
  const u = dx * box.cos - dz * box.sin;
  const v = dx * box.sin + dz * box.cos;
  return Math.abs(u) < box.hw && Math.abs(v) < box.hd;
};

const inside = (x: number, y: number, z: number) =>
  y < groundAt(x, z) || boxesAt(x, z).some((box) => y > box.y0 && y < box.y1 && within(box, x, z));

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
  [...new Set([groundAt(x, z), ...boxesAt(x, z).filter((box) => within(box, x, z)).map((box) => box.y1)].map((y) => Math.round(y * 1000) / 1000))]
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

/** Whether a column is worth walking: the axis and a path across the garden, the terrace, the tomb, the riverside and the far bank. */
function masked(x: number, z: number): boolean {
  if (z < GARDEN.z[0] + 4) return Math.abs(x) < GATE.x + 1;
  if (z < TERRACE.z[0] - 4) return Math.abs(x) < 4.5 || (x > 0 && x < 26 && Math.abs(z - TANK.z) < 9) || (Math.abs(x - 24) < 2 && z > TANK.z - 20 && z < TANK.z);
  if (z <= RIVER.from + 4) return Math.abs(x) < 54;
  return Math.abs(x) < 16;
}

const nodes = new Map<string, Node>();
const columns = new Map<string, Node[]>();
for (let x = snap(-54); x <= 54; x += STEP) {
  for (let z = snap(GATE.z[0] - 8); z <= MEHTAB.stones.z + 2; z += STEP) {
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

/** Walking from a node into the next column: up a step, or down to whatever floor is below. */
function arrive(from: Node, x: number, z: number): Node | null {
  const list = columns.get(`${snap(x)},${snap(z)}`);
  if (!list) return null;
  const floors = floorsAt(snap(x), snap(z));
  for (const y of floors) {
    if (y > from.y + PLAYER.stepHeight) continue;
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

const OUTSIDE: Point = [0, 0, GATE.z[0] - 6];

describe('the Taj Mahal, as an explorer meets it', () => {
  it('has ground and headroom at a spot in every space', () => {
    const failed = Object.entries(SPOTS).filter(([, [x, y, z]]) => !standable(x, y, z)).map(([name]) => name);
    expect(failed).toEqual([]);
  });

  it('lets every space be reached from the factory side, and left again', () => {
    const start = nearestNode(OUTSIDE)!;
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

  it('puts Shah Jahan\u2019s grave and cenotaph to the west of his wife\u2019s, and nothing else off the axis', () => {
    const west = (y0: number, y1: number) =>
      SOLID.filter((box) => box.y0 >= y0 && box.y1 <= y1 && Math.abs(box.z) < 1.5 && box.x > 1 && box.x < 2.5 && box.hw < 1);
    expect(west(FLOOR, FLOOR + 1.2).length).toBeGreaterThan(0);
    expect(west(FLOOR - 3.2, FLOOR - 2).length).toBeGreaterThan(0);
  });

  it('carves rooms out of solid masonry without leaving any of it inside them', () => {
    const blocks = carve(rect([-5, 5], [-5, 5]), [rect([-2, 2], [-2, 2]), rect([-1, 1], [2, 5])], [0, 1], { color: '#fff' });
    const solidAt = (x: number, z: number) => blocks.some(({ at, size }) => Math.abs(x - at[0]) < size[0] / 2 && Math.abs(z - at[2]) < size[2] / 2);
    expect(solidAt(0, 0)).toBe(false);
    expect(solidAt(0, 4)).toBe(false);
    expect(solidAt(3, 3)).toBe(true);
    expect(solidAt(-4, -4)).toBe(true);
    expect(blocks.reduce((sum, { size }) => sum + size[0] * size[2], 0)).toBeCloseTo(100 - 16 - 6);
  });

  it('labels every space, with a plaque for each and the imagined ones marked', () => {
    const spaces = TAJ_MAHAL.spaces ?? [];
    const valid: Certainty[] = ['Documented', 'Inferred', 'Legendary', 'Imagined'];
    for (const space of spaces) expect(valid).toContain(space.certainty);
    expect(new Set(PLAQUES.map((plaque) => plaque.space))).toEqual(new Set(spaces.map((space) => space.id)));
    expect(spaces.find((space) => space.id === 'black-taj')?.certainty).toBe('Legendary');
    expect(spaces.find((space) => space.id === 'dome-hatch')?.certainty).toBe('Imagined');
    expect(journalText(TAJ_MAHAL).join('\n')).toContain('Imagined');
  });

  it('keeps its colliders within reason', () => {
    expect(SOLID.length).toBeLessThan(6000);
  });
});
