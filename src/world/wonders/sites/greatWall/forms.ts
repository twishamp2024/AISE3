import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { blockSpanning, type Block } from '@/world/shared/Blocks';
import { gable } from '../../build';
import { hollow, rect, type Rect, type Room, type Span } from '../../carve';
import {
  barrierAt, BARRIERS, BREACH, CORRIDORS, groundAt, RUNS, runPoint, SECRET_GATE, stairwell, TOWER, TOWER_STAIR_RISE, treadTop, WALL,
  type Joint, type Run, type RunId,
} from './layout';

/*
 * The shapes the Great Wall is built from: stretches of wall stepping up and
 * down the ridges between parapets, hollow towers with vaulted corridors and a
 * guardhouse on the roof, plain platforms where the wall turns, and the
 * unrestored wall crumbling away beyond the last restored tower.
 */

export const BRICK = PALETTE.wallBrick;
export const BRICK_SHADE = PALETTE.wallBrickShade;
/** The dressed stone of the footings. */
export const GRANITE = '#a9a596';
export const GRANITE_SHADE = '#8a877b';
export const TILE = '#4d575c';
export const RED = '#9a3b2c';
export const TIMBER = PALETTE.wood;
export const TIMBER_DARK = PALETTE.woodDark;
export const PALE = '#d6cfbd';
export const DARK = '#2e2a26';
export const RUBBLE = '#7d776b';
export const SCRUB = '#6f8a4f';
export const SCRUB_DARK = '#4f6a3b';

type Look = Pick<Block, 'color' | 'solid' | 'wear'>;

export const box = (x: Span, y: Span, z: Span, look: Look): Block => blockSpanning(x, y, z, look);
export const slab = (r: Rect, y: Span, look: Look): Block => blockSpanning(r.x, y, r.z, look);

/** A block laid along a run: from u0 to u1 along it, v0 to v1 across it. */
export function along(run: Run, [u0, u1]: Span, [v0, v1]: Span, [y0, y1]: Span, look: Look): Block {
  const [x, z] = runPoint(run, (u0 + u1) / 2, (v0 + v1) / 2);
  return { at: [x, y0, z], size: [u1 - u0, y1 - y0, v1 - v0], yaw: run.yaw, ...look };
}

/** The lowest ground under a stretch of a run, less a little so nothing shows beneath it. */
function footing(run: Run, [u0, u1]: Span, [v0, v1]: Span): number {
  let low = Infinity;
  for (const u of [u0, (u0 + u1) / 2, u1]) {
    for (const v of [v0, 0, v1]) {
      const [x, z] = runPoint(run, u, v);
      low = Math.min(low, groundAt(x, z));
    }
  }
  return low - 1;
}

const ACROSS: Span = [-WALL.half, WALL.half];
const INNER: Span = [-WALL.half, -WALL.half + WALL.parapet];
const OUTER: Span = [WALL.half - WALL.battlement, WALL.half];

/** Whether a stretch of a run has fallen: the wild wall loses parts of its parapets and battlements. */
const fallen = (run: Run, u: number, salt: number, chance: number) => {
  if (run.kind !== 'wild') return false;
  const [x, z] = runPoint(run, u);
  return hashPoint(Math.round(x * 2), salt, Math.round(z * 2), 71) < chance * 2 - 1;
};

/** The heights of the treads a stretch of run covers. */
function treadsOver(run: Run, [u0, u1]: Span): Span {
  const first = Math.floor(u0 / run.tread + 1e-6);
  const last = Math.floor((u1 - 1e-6) / run.tread);
  const tops = [treadTop(run, first), treadTop(run, last)];
  return [Math.min(...tops), Math.max(...tops)];
}

/** The rubble that is left where a breach has opened: falling away to a gap at the ground. */
function breachHeight(run: Run, u: number): number {
  const [x, z] = runPoint(run, u);
  return groundAt(x, z) + 0.3 + Math.max(0, Math.abs(u - BREACH.u) - BREACH.core) * BREACH.slope;
}

/** Where along the breached run the rubble starts and stops, on tread boundaries. */
export function breachSpan(run: Run): Span | null {
  if (RUNS[BREACH.run] !== run) return null;
  let u0 = BREACH.u;
  while (u0 > 0 && breachHeight(run, u0) < treadTop(run, Math.floor(u0 / run.tread))) u0 -= 0.05;
  let u1 = BREACH.u;
  while (u1 < run.length && breachHeight(run, u1) < treadTop(run, Math.floor(u1 / run.tread))) u1 += 0.05;
  return [Math.floor(u0 / run.tread) * run.tread, Math.ceil(u1 / run.tread) * run.tread];
}

/**
 * A stretch of wall: a tread at a time, each a solid block from the ground to
 * the walk, with the inner parapet, the battlement and its merlons on top.
 * The first and last treads reach into the joints either side.
 */
export function wallRun(id: RunId): Block[] {
  const run = RUNS[id];
  const blocks: Block[] = [];
  const wild = run.kind === 'wild';
  const body = { color: wild ? RUBBLE : BRICK, wear: wild ? 0.08 : 0.03 };
  const gate = SECRET_GATE.run === id ? [SECRET_GATE.u - SECRET_GATE.width / 2, SECRET_GATE.u + SECRET_GATE.width / 2] as Span : null;
  const breach = breachSpan(run);
  const gateTop = gate ? (() => {
    const [x, z] = runPoint(run, SECRET_GATE.u);
    return groundAt(x, z) + SECRET_GATE.height;
  })() : 0;

  for (let k = 0; k < run.count; k++) {
    let u0 = k * run.tread;
    let u1 = (k + 1) * run.tread;
    if (breach && u1 > breach[0] + 1e-6 && u0 < breach[1] - 1e-6) continue;
    if (k === 0) u0 -= 0.6;
    if (k === run.count - 1) u1 += 0.6;
    const top = treadTop(run, k);
    const bottom = footing(run, [u0, u1], ACROSS);
    if (gate && u1 > gate[0] && u0 < gate[1]) {
      // The hidden gate goes through the wall here, low and narrow.
      if (u0 < gate[0]) blocks.push(along(run, [u0, gate[0]], ACROSS, [bottom, top], body));
      if (u1 > gate[1]) blocks.push(along(run, [gate[1], u1], ACROSS, [bottom, top], body));
      blocks.push(along(run, [Math.max(u0, gate[0]), Math.min(u1, gate[1])], ACROSS, [gateTop, top], body));
    } else {
      blocks.push(along(run, [u0, u1], ACROSS, [bottom, top], body));
    }
    // Footings of dressed stone, and a band where the walk is laid
    const opening = gate && u1 > gate[0] && u0 < gate[1];
    if (!opening) blocks.push(along(run, [u0, u1], [-WALL.half - 0.08, WALL.half + 0.08], [bottom, bottom + 3], { color: wild ? RUBBLE : GRANITE, solid: false, wear: 0.04 }));
    blocks.push(along(run, [u0, u1], [-WALL.half + WALL.parapet, WALL.half - WALL.battlement], [top - 0.04, top], { color: k % 2 ? BRICK_SHADE : BRICK, solid: false }));
    if (!fallen(run, u0, 1, 0.35)) blocks.push(along(run, [u0, u1], INNER, [top, top + WALL.parapetHeight], { color: BRICK_SHADE, wear: wild ? 0.1 : 0.02 }));
    if (!fallen(run, u0, 2, 0.2)) blocks.push(along(run, [u0, u1], OUTER, [top, top + WALL.parapetHeight], { color: BRICK_SHADE, wear: wild ? 0.1 : 0.02 }));
  }

  // Merlons along the battlement, each spanning however many treads it covers
  for (let u = 0.5; u + WALL.merlonLength < run.length; u += WALL.merlonEvery) {
    const span: Span = [u, u + WALL.merlonLength];
    if (breach && span[1] > breach[0] && span[0] < breach[1]) continue;
    if (fallen(run, u, 3, 0.45)) continue;
    const [low, high] = treadsOver(run, span);
    blocks.push(along(run, span, OUTER, [low + WALL.parapetHeight - 0.05, high + WALL.merlonHeight], { color: BRICK, wear: wild ? 0.12 : 0.02 }));
    // A loophole in each merlon, and a drain spout through the inner parapet below
    blocks.push(along(run, [u + 0.42, u + 0.68], [WALL.half - 0.06, WALL.half + 0.02], [high + 1.15, high + 1.45], { color: DARK, solid: false }));
    if (Math.round(u / WALL.merlonEvery) % 6 === 0) {
      blocks.push(along(run, [u + 0.4, u + 0.7], [-WALL.half - 0.6, -WALL.half + 0.1], [low - 0.25, low - 0.05], { color: GRANITE_SHADE, solid: false }));
    }
  }

  if (breach) blocks.push(...rubble(run, breach));
  if (id === 'steep') blocks.push(...barriers(run));
  if (gate) blocks.push(...gateFrame(run, gateTop));
  return blocks;
}

/** The breach: rubble across the whole wall, stepping down to the gap and up again. */
function rubble(run: Run, [b0, b1]: Span): Block[] {
  const blocks: Block[] = [];
  for (let u = b0; u < b1 - 1e-6; u += BREACH.tread) {
    const u1 = Math.min(u + BREACH.tread, b1);
    const top = Math.min(treadTop(run, Math.floor((u + u1) / 2 / run.tread)), breachHeight(run, (u + u1) / 2));
    blocks.push(along(run, [u, u1], [-WALL.half - 0.3, WALL.half + 0.3], [footing(run, [u, u1], ACROSS), top], { color: RUBBLE, wear: 0.12 }));
  }
  // Fallen bricks scattered either side of the gap
  for (let i = 0; i < 14; i++) {
    const u = BREACH.u + (hashPoint(i, 5, 0, 73) * 0.5) * (b1 - b0) * 0.9;
    const v = (i % 2 ? 1 : -1) * (WALL.half + 0.8 + Math.abs(hashPoint(i, 6, 0, 73)) * 3);
    const [x, z] = runPoint(run, u, v);
    const y = groundAt(x, z);
    const s = 0.5 + Math.abs(hashPoint(i, 7, 0, 73)) * 0.7;
    blocks.push({ at: [x, y - 0.1, z], size: [s, s * 0.6, s * 0.8], yaw: i * 1.3, color: i % 3 ? RUBBLE : BRICK_SHADE, wear: 0.15, solid: false });
  }
  return blocks;
}

/** Short walls across the steep walk, from the battlement two thirds of the way over, with loopholes. */
function barriers(run: Run): Block[] {
  const reach = WALL.half - WALL.battlement - (2 * WALL.half - WALL.parapet - WALL.battlement) * BARRIERS.reach;
  return barrierAt(run).flatMap((u) => {
    const span: Span = [u, u + BARRIERS.thick];
    const [low, high] = treadsOver(run, span);
    return [
      along(run, span, [reach, WALL.half], [low - 0.05, high + BARRIERS.height], { color: BRICK, wear: 0.02 }),
      along(run, [u - 0.02, u + BARRIERS.thick + 0.02], [reach + 0.5, reach + 0.75], [high + 1.1, high + 1.4], { color: DARK, solid: false }),
      along(run, [u - 0.02, u + BARRIERS.thick + 0.02], [reach + 1.6, reach + 1.85], [high + 1.1, high + 1.4], { color: DARK, solid: false }),
    ];
  });
}

/** A stone frame round each end of the hidden gate. */
function gateFrame(run: Run, top: number): Block[] {
  const half = SECRET_GATE.width / 2;
  const u = SECRET_GATE.u;
  return [-1, 1].flatMap((side) => {
    const v: Span = side > 0 ? [WALL.half - 0.02, WALL.half + 0.12] : [-WALL.half - 0.12, -WALL.half + 0.02];
    return [
      along(run, [u - half - 0.3, u - half], v, [top - SECRET_GATE.height, top + 0.3], { color: GRANITE, solid: false }),
      along(run, [u + half, u + half + 0.3], v, [top - SECRET_GATE.height, top + 0.3], { color: GRANITE, solid: false }),
      along(run, [u - half - 0.3, u + half + 0.3], v, [top, top + 0.35], { color: GRANITE_SHADE, solid: false }),
    ];
  });
}

/* Towers */

const lowestUnder = ([x0, x1]: Span, [z0, z1]: Span) =>
  Math.min(...[x0, (x0 + x1) / 2, x1].flatMap((x) => [z0, (z0 + z1) / 2, z1].map((z) => groundAt(x, z)))) - 1;

/** Merlons round a square roof's edge, with a gap where something comes up. */
function crenellate(cx: number, cz: number, half: number, y: number, look: Look, skip: (x: number, z: number) => boolean = () => false): Block[] {
  const blocks: Block[] = [];
  const count = Math.max(2, Math.round((half * 2) / WALL.merlonEvery));
  for (let i = 0; i < count; i++) {
    const t = -half + (i + 0.5) * ((half * 2) / count);
    for (const side of [-1, 1]) {
      const w = WALL.merlonLength / 2;
      if (!skip(cx + t, cz + side * (half - 0.25))) blocks.push(box([cx + t - w, cx + t + w], [y, y + 0.9], [cz + side * half - 0.25, cz + side * half + 0.25], look));
      if (!skip(cx + side * (half - 0.25), cz + t)) blocks.push(box([cx + side * half - 0.25, cx + side * half + 0.25], [y, y + 0.9], [cz + t - w, cz + t + w], look));
    }
  }
  return blocks;
}

/** A parapet round a square roof, broken where `gap` says. */
function parapetRing(cx: number, cz: number, half: number, y: number, look: Look, gaps: Rect[] = []): Block[] {
  const t = 0.5;
  const edges: Rect[] = [
    rect([cx - half, cx + half], [cz - half, cz - half + t]),
    rect([cx - half, cx + half], [cz + half - t, cz + half]),
    rect([cx - half, cx - half + t], [cz - half + t, cz + half - t]),
    rect([cx + half - t, cx + half], [cz - half + t, cz + half - t]),
  ];
  return edges.flatMap((edge) => hollow(edge, gaps.map((gap) => ({ rect: gap, y: [y, y + WALL.parapetHeight] })), [y, y + WALL.parapetHeight], look));
}

/**
 * A hollow tower in the manner of Qi Jiguang's: a solid footing, a lower
 * storey of vaulted corridors three each way round four great piers, with
 * doors where the wall runs in and arrow windows all round, a stair up the
 * south corridor to the roof, and a guardhouse on the roof behind a
 * crenellated parapet.
 */
export function hollowTower(joint: Joint): Block[] {
  const { at: [cx, cz], floor, half } = joint;
  const inner = half - TOWER.wall;
  const outline = rect([cx - half, cx + half], [cz - half, cz + half]);
  const local = (r: Rect): Rect => rect([cx + r.x[0], cx + r.x[1]], [cz + r.z[0], cz + r.z[1]]);
  const c = TOWER.corridor / 2;
  const rooms: Room[] = [];
  for (const offset of CORRIDORS) {
    rooms.push({ rect: local(rect([-inner, inner], [offset - c, offset + c])), y: [floor, floor + TOWER.storey] });
    rooms.push({ rect: local(rect([offset - c, offset + c], [-inner, inner])), y: [floor, floor + TOWER.storey] });
  }
  const door = TOWER.door.width / 2;
  for (const side of [-1, 1]) {
    // Doors east and west where the wall runs through
    rooms.push({ rect: local(rect(side > 0 ? [inner - 0.1, half + 0.1] : [-half - 0.1, -inner + 0.1], [-door, door])), y: [floor, floor + TOWER.door.height] });
    const w = TOWER.window.width / 2;
    for (const offset of CORRIDORS) {
      // Arrow windows north and south, and east and west beside the doors
      rooms.push({ rect: local(rect([offset - w, offset + w], side > 0 ? [inner - 0.1, half + 0.1] : [-half - 0.1, -inner + 0.1])), y: [floor + TOWER.window.y[0], floor + TOWER.window.y[1]] });
      if (offset !== 0) rooms.push({ rect: local(rect(side > 0 ? [inner - 0.1, half + 0.1] : [-half - 0.1, -inner + 0.1], [offset - w, offset + w])), y: [floor + TOWER.window.y[0], floor + TOWER.window.y[1]] });
    }
  }
  const stone = { color: GRANITE, wear: 0.03 };
  const brick = { color: BRICK, wear: 0.02 };
  const footing = lowestUnder([cx - half, cx + half], [cz - half, cz + half]);
  const blocks: Block[] = [
    // The footing of dressed stone, then the storey of brick
    slab(outline, [footing, floor], stone),
    ...hollow(outline, rooms, [floor, floor + TOWER.storey], brick),
  ];
  // The vault over the corridors, with the stairwell through it
  const well = local(stairwell(half));
  blocks.push(...hollow(outline, [{ rect: well, y: [floor + TOWER.storey, floor + TOWER.roof] }], [floor + TOWER.storey, floor + TOWER.roof], { color: BRICK_SHADE }));
  // The stair up the south corridor
  const { from, steps, tread } = TOWER.stair;
  for (let k = 0; k < steps; k++) {
    blocks.push(box([cx + from + k * tread, cx + from + (k + 1) * tread], [floor, floor + (k + 1) * TOWER_STAIR_RISE], [cz - inner, cz - inner + TOWER.corridor], { color: k % 2 ? GRANITE : GRANITE_SHADE }));
  }
  // Vaults suggested by arches across the corridors, and a stone tablet recording the builders
  for (const offset of CORRIDORS) {
    for (const edge of [-inner, inner]) {
      blocks.push(box([cx + offset - c, cx + offset + c], [floor + TOWER.storey - 0.35, floor + TOWER.storey], [cz + edge - 0.1, cz + edge + 0.1], { color: BRICK_SHADE, solid: false }));
    }
  }
  blocks.push(box([cx - 0.5, cx + 0.5], [floor + 0.9, floor + 2.3], [cz + inner - 0.06, cz + inner], { color: PALE, solid: false }));
  blocks.push(box([cx - 0.35, cx + 0.35], [floor + 1.05, floor + 2.15], [cz + inner - 0.08, cz + inner - 0.05], { color: GRANITE_SHADE, solid: false }));
  // Arched heads over the windows and doors, on the outside
  for (const side of [-1, 1]) {
    for (const offset of CORRIDORS) {
      blocks.push(box([cx + offset - 0.55, cx + offset + 0.55], [floor + 2, floor + 2.35], [cz + side * half - 0.05, cz + side * half + 0.05], { color: BRICK_SHADE, solid: false }));
    }
    blocks.push(box([cx + side * half - 0.05, cx + side * half + 0.05], [floor + TOWER.door.height, floor + TOWER.door.height + 0.4], [cz - door - 0.2, cz + door + 0.2], { color: BRICK_SHADE, solid: false }));
  }

  // The roof: a parapet with merlons and the guardhouse
  const roof = floor + TOWER.roof;
  blocks.push(...parapetRing(cx, cz, half, roof, { color: BRICK_SHADE }));
  blocks.push(...crenellate(cx, cz, half, roof + WALL.parapetHeight, { color: BRICK }));
  blocks.push(box([cx - half - 0.1, cx + half + 0.1], [roof - 0.25, roof], [cz - half - 0.1, cz + half + 0.1], { color: GRANITE_SHADE, solid: false }));
  blocks.push(...guardhouse(cx, cz, roof));
  // A low kerb round the stairwell on the roof, except where the stair arrives
  blocks.push(box([well.x[0], well.x[1] - 0.6], [roof, roof + 0.25], [well.z[1], well.z[1] + 0.15], { color: GRANITE, solid: false }));
  return blocks;
}

/** The small guardhouse on a tower's roof, with a door facing south and a tiled roof. */
function guardhouse(cx: number, cz: number, y: number): Block[] {
  const { x, z, wall, height, door } = TOWER.hut;
  const outline = rect([cx + x[0], cx + x[1]], [cz + z[0], cz + z[1]]);
  const inside = rect([cx + x[0] + wall, cx + x[1] - wall], [cz + z[0] + wall, cz + z[1] - wall]);
  const doorway = rect([cx - door / 2, cx + door / 2], [cz + z[0] - 0.1, cz + z[0] + wall + 0.1]);
  return [
    ...hollow(outline, [{ rect: inside, y: [y, y + height] }, { rect: doorway, y: [y, y + 2.2] }], [y, y + height], { color: BRICK, wear: 0.02 }),
    slab(rect([outline.x[0] - 0.3, outline.x[1] + 0.3], [outline.z[0] - 0.3, outline.z[1] + 0.3]), [y + height, y + height + 0.2], { color: TILE }),
    ...gable([cx, y + height + 0.15, cz + (z[0] + z[1]) / 2], x[1] - x[0] + 0.8, z[1] - z[0] + 0.8, 1.1, TILE, 'x'),
    box([cx - door / 2 - 0.12, cx + door / 2 + 0.12], [y + 2.2, y + 2.4], [cz + z[0] - 0.05, cz + z[0] + 0.05], { color: TIMBER_DARK, solid: false }),
  ];
}

/** A plain platform where the wall turns: solid to the walk, with a crenellated parapet. */
export function platformTower(joint: Joint): Block[] {
  const { at: [cx, cz], floor, half } = joint;
  const footing = lowestUnder([cx - half, cx + half], [cz - half, cz + half]);
  const gaps = [rect([cx - half - 1, cx - half + 1], [cz - 2.6, cz + 2.6]), rect([cx + half - 1, cx + half + 1], [cz - 2.6, cz + 2.6])];
  return [
    slab(rect([cx - half, cx + half], [cz - half, cz + half]), [footing, floor - 2.5], { color: GRANITE, wear: 0.03 }),
    slab(rect([cx - half, cx + half], [cz - half, cz + half]), [floor - 2.5, floor], { color: BRICK, wear: 0.02 }),
    ...parapetRing(cx, cz, half, floor, { color: BRICK_SHADE }, gaps),
  ];
}

/** The stump of a tower on the wild wall: its footing and a broken storey, open to the sky. */
export function ruinedTower(joint: Joint): Block[] {
  const { at: [cx, cz], floor, half } = joint;
  const footing = lowestUnder([cx - half, cx + half], [cz - half, cz + half]);
  const blocks: Block[] = [
    slab(rect([cx - half, cx + half], [cz - half, cz + half]), [footing, floor], { color: RUBBLE, wear: 0.08 }),
  ];
  // Broken walls standing to different heights, with gaps where the walk runs in
  const pieces: [Span, Span, number][] = [
    [[cx - half, cx - 0.8], [cz + half - 0.8, cz + half], 2.6],
    [[cx + 0.6, cx + half], [cz + half - 0.8, cz + half], 1.4],
    [[cx - half, cx + half - 1.4], [cz - half, cz - half + 0.8], 0.9],
    [[cx + half - 0.8, cx + half], [cz + 1.8, cz + half - 0.8], 3.1],
    [[cx - half, cx - half + 0.8], [cz - half + 0.8, cz - 1.6], 1.8],
  ];
  for (const [x, z, h] of pieces) blocks.push(box(x, [floor, floor + h], z, { color: BRICK_SHADE, wear: 0.14 }));
  for (let i = 0; i < 6; i++) {
    const x = cx + hashPoint(i, 1, 0, 79) * (half - 1);
    const z = cz + hashPoint(i, 2, 0, 79) * (half - 1);
    blocks.push({ at: [x, floor - 0.05, z], size: [0.6, 0.35, 0.45], yaw: i, color: RUBBLE, wear: 0.15, solid: false });
  }
  return blocks;
}

/** Scrub growing out of the wild wall's walk and footings. */
export function scrub(run: Run, count: number, seed: number): Block[] {
  const blocks: Block[] = [];
  const breach = breachSpan(run);
  for (let i = 0; i < count; i++) {
    const u = (0.5 + hashPoint(i, seed, 0, 83) * 0.5) * run.length;
    if (breach && u > breach[0] - 0.5 && u < breach[1] + 0.5) continue;
    const v = hashPoint(i, seed, 1, 83) * (WALL.half - 0.8);
    const [x, z] = runPoint(run, u, v);
    const y = treadTop(run, Math.floor(u / run.tread));
    const s = 0.4 + Math.abs(hashPoint(i, seed, 2, 83)) * 0.5;
    blocks.push({ at: [x, y, z], size: [s, s * 0.7, s], sides: 6, taper: 0.4, color: i % 2 ? SCRUB : SCRUB_DARK, solid: false });
  }
  return blocks;
}
