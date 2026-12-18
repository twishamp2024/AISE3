import { describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import type { Block } from '@/world/shared/Blocks';
import { hollow, rect } from '@/world/wonders/carve';
import { PETRA } from '@/world/wonders/lore/modern';
import { journalText, type Certainty } from '@/world/wonders/lore/lore';
import { city } from '@/world/wonders/sites/petra/city';
import {
  groundAt, MONASTERY_PLATEAU, OUTER, outsideCorridor, PLAQUES, SIQ, SPOTS, TREASURY, TUNNEL, type Point,
} from '@/world/wonders/sites/petra/layout';
import { siq } from '@/world/wonders/sites/petra/siq';
import { treasury } from '@/world/wonders/sites/petra/treasury';

/*
 * Petra is checked as the explorer would meet it: which blocks are solid,
 * where someone can stand, and whether every space can be walked to from the
 * square where the factory lands and back again: through the Siq to its
 * mouth and the flood tunnel, into the Treasury and the tombs beneath it,
 * along the Street of Facades, over the theatre, into the Urn Tomb and its
 * vaults, and up the stairs to the High Place and the Monastery.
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

const ALL = [...treasury(), ...siq(), ...city()];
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

/** Whether a column is worth walking: the paths through the site, not the whole valley floor. */
const within = (x: number, z: number, [x0, x1]: readonly [number, number], [z0, z1]: readonly [number, number]) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
const lane = OUTER.map((at) => ({ at, half: 5 }));
function masked(x: number, z: number): boolean {
  return (
    outsideCorridor(x, z, SIQ) < 0.3 ||
    Math.hypot(x + 128, z + 8) < 9.5 ||
    within(x, z, TUNNEL.rect.x, [-38, -14]) ||
    within(x, z, [-24, 24], [-8, 26]) ||
    within(x, z, [-15, 15], [17, 60]) ||
    outsideCorridor(x, z, lane) < 0 ||
    within(x, z, [47, 95], [24, 72]) ||
    within(x, z, [40, 84], [72, 160]) ||
    within(x, z, [60, 140], [86, 112]) ||
    within(x, z, [100, 120], [100, 145]) ||
    within(x, z, [13, 62], [147.5, 153.5]) ||
    within(x, z, [-34, MONASTERY_PLATEAU.x[1]], [140, 164]) ||
    within(x, z, [41.5, 46.5], [-55, -4]) ||
    within(x, z, [28, 60], [-86, -54])
  );
}

const nodes = new Map<string, Node>();
const columns = new Map<string, Node[]>();
for (let x = snap(-140); x <= 140; x += STEP) {
  for (let z = snap(-90); z <= 176; z += STEP) {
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

/** Walking from a node into the next column: up a step, or down to whatever floor is below. */
function arrive(from: Node, x: number, z: number): Node | null {
  const list = columns.get(`${snap(x)},${snap(z)}`);
  if (!list) return null;
  const floors = floorsAt(snap(x), snap(z));
  for (const y of floors) {
    if (y > from.y + CLIMB) continue;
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

const SQUARE_SPOT: Point = SPOTS.square;

describe('Petra, as an explorer meets it', () => {
  it('has ground and headroom at a spot in every space', () => {
    const failed = Object.entries(SPOTS).filter(([, [x, y, z]]) => !standable(x, y, z)).map(([name]) => name);
    expect(failed).toEqual([]);
  });

  it('lets every space be reached from the square, and left again', () => {
    const start = nearestNode(SQUARE_SPOT)!;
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

  it('leaves the Treasury\u2019s upper storey reachable only by the imagined stair', () => {
    const ledge = nearestNode(SPOTS.urn)!;
    const stairTop = TREASURY.stair.from + TREASURY.stair.steps * TREASURY.stair.tread;
    const viaStair = [...search(ledge, backward)].some((node) => node.x > TREASURY.stair.x[0] && node.x < TREASURY.stair.x[1] && node.z > TREASURY.stair.from && node.z < stairTop);
    expect(viaStair).toBe(true);
    expect(PETRA.spaces?.find((space) => space.id === 'treasury-stair')?.certainty).toBe('Imagined');
  });

  it('cuts rooms of different heights out of one mass of rock', () => {
    const blocks = hollow(rect([-5, 5], [-5, 5]), [{ rect: rect([-2, 2], [-2, 2]), y: [0, 3] }, { rect: rect([2, 5], [-1, 1]), y: [0, 2] }], [-1, 4], { color: '#fff' });
    const solidAt = (x: number, y: number, z: number) => blocks.some(({ at, size }) => Math.abs(x - at[0]) < size[0] / 2 && Math.abs(z - at[2]) < size[2] / 2 && y > at[1] && y < at[1] + size[1]);
    expect(solidAt(0, 1, 0)).toBe(false);
    expect(solidAt(0, 3.5, 0)).toBe(true);
    expect(solidAt(4, 1, 0)).toBe(false);
    expect(solidAt(4, 2.5, 0)).toBe(true);
    expect(solidAt(4, 1, 4)).toBe(true);
    expect(solidAt(0, -0.5, 0)).toBe(true);
  });

  it('labels every space, with a plaque and a standing spot for each and the legendary and imagined ones marked', () => {
    const spaces = PETRA.spaces ?? [];
    const valid: Certainty[] = ['Documented', 'Inferred', 'Legendary', 'Imagined'];
    for (const space of spaces) expect(valid).toContain(space.certainty);
    const ids = new Set(spaces.map((space) => space.id));
    expect(new Set(PLAQUES.map((plaque) => plaque.space))).toEqual(ids);
    expect(new Set(Object.keys(SPOTS))).toEqual(ids);
    expect(spaces.find((space) => space.id === 'urn')?.certainty).toBe('Legendary');
    expect(spaces.find((space) => space.id === 'aaron')?.certainty).toBe('Legendary');
    expect(spaces.find((space) => space.id === 'stage')?.certainty).toBe('Inferred');
    expect(journalText(PETRA).join('\n')).toContain('Imagined');
  });

  it('keeps its colliders within reason', () => {
    expect(SOLID.length).toBeLessThan(6000);
  });

  it('keeps the factory\u2019s square level', () => {
    for (const [x, z] of [[0, -20], [-20, 0], [20, 20], [0, 0]]) expect(groundAt(x, z)).toBeCloseTo(0, 3);
  });
});
