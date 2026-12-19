import { smoothstep } from '@/lib/math';
import { rect, type Rect, type Room, type Span } from '../../carve';

/*
 * Where everything on the Great Wall stands, in metres above the valley floor
 * (the site adds the yard's height). The factory lands at the south end of a
 * valley like the Guangou valley below Badaling, on the Chinese side of the
 * wall; north, away from the factory, is +z. A pass fort closes the valley,
 * and the wall leaves its northern corners to climb the ridges east and west,
 * from tower to tower. Distances and heights are shorter than the real ones.
 */

export type Point = [number, number, number];
export type XZ = [number, number];

/** No step anywhere is higher than this, so every climb can be walked. */
export const RISE = 0.25;
/** The narrowest tread, on the steepest stretch. */
export const MIN_TREAD = 0.3;

/** The wall in section: how high above the ground, how wide, and its parapets. */
export const WALL = {
  height: 7,
  /** Across the top, from the inner parapet's back to the battlement's face. */
  half: 3,
  /** The inner parapet, facing home, and the crenellated battlement, facing the steppe. */
  parapet: 0.45,
  battlement: 0.5,
  parapetHeight: 1,
  merlonHeight: 1.9,
  merlonEvery: 1.8,
  merlonLength: 1.1,
};

/** Where a stretch of wall meets a tower or the fort, and what stands there. */
export interface Joint {
  at: XZ;
  /** The walk's height through it. */
  floor: number;
  half: number;
  kind: 'fort' | 'hollow' | 'platform' | 'ruin';
}

export const JOINTS = {
  west3: { at: [-160, 60], floor: 30, half: 3.5, kind: 'platform' },
  west2: { at: [-100, 70], floor: 22, half: 3.5, kind: 'platform' },
  west1: { at: [-56, 60], floor: 16, half: 5.5, kind: 'hollow' },
  fortWest: { at: [-18.5, 66.5], floor: 8, half: 3.5, kind: 'fort' },
  fortEast: { at: [18.5, 66.5], floor: 8, half: 3.5, kind: 'fort' },
  east1: { at: [50, 72], floor: 12, half: 5.5, kind: 'hollow' },
  east2: { at: [92, 66], floor: 32, half: 5.5, kind: 'hollow' },
  east3: { at: [148, 56], floor: 26, half: 3.5, kind: 'ruin' },
  east4: { at: [190, 48], floor: 34, half: 3.5, kind: 'platform' },
} satisfies Record<string, Joint>;

export type JointId = keyof typeof JOINTS;

/**
 * A straight stretch of wall from one joint's east face to the next one's west
 * face, its walk a flight of equal steps. The first and last are level with the
 * joints, so the walk runs into them without a sill.
 */
export interface Run {
  from: XZ;
  /** Unit vector along the run, west to east. */
  dir: XZ;
  /** Unit vector across it, pointing out towards the steppe. */
  out: XZ;
  yaw: number;
  length: number;
  y: Span;
  /** How many level treads, and how long each is. */
  count: number;
  tread: number;
  kind: 'restored' | 'wild';
}

function runOf(a: Joint, b: Joint, kind: Run['kind']): Run {
  const from: XZ = [a.at[0] + a.half, a.at[1]];
  const to: XZ = [b.at[0] - b.half, b.at[1]];
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dir: XZ = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const steps = Math.ceil(Math.abs(b.floor - a.floor) / RISE - 1e-9);
  const count = steps + 1;
  return {
    from, dir, out: [-dir[1], dir[0]], yaw: Math.atan2(-dir[1], dir[0]), length, y: [a.floor, b.floor], count, tread: length / count, kind,
  };
}

export const RUNS = {
  farWest: runOf(JOINTS.west3, JOINTS.west2, 'restored'),
  west: runOf(JOINTS.west2, JOINTS.west1, 'restored'),
  toFortWest: runOf(JOINTS.west1, JOINTS.fortWest, 'restored'),
  fromFortEast: runOf(JOINTS.fortEast, JOINTS.east1, 'restored'),
  steep: runOf(JOINTS.east1, JOINTS.east2, 'restored'),
  wild: runOf(JOINTS.east2, JOINTS.east3, 'wild'),
  farEast: runOf(JOINTS.east3, JOINTS.east4, 'wild'),
} satisfies Record<string, Run>;

export type RunId = keyof typeof RUNS;

/** A point on a run: so far along it and so far across it (out is positive). */
export const runPoint = (run: Run, u: number, v = 0): XZ => [
  run.from[0] + run.dir[0] * u + run.out[0] * v,
  run.from[1] + run.dir[1] * u + run.out[1] * v,
];

/** The walk's height on the tread that covers `u`. */
export function treadTop(run: Run, index: number): number {
  const k = Math.min(Math.max(index, 0), run.count - 1);
  return run.count === 1 ? run.y[0] : run.y[0] + ((run.y[1] - run.y[0]) * k) / (run.count - 1);
}
export const walkAt = (run: Run, u: number) => treadTop(run, Math.floor(u / run.tread));

/** The middle of a tread, where to stand on it. */
export const treadMiddle = (run: Run, index: number) => (index + 0.5) * run.tread;

/* Barrier walls across the steep stretch: short walls from the battlement two thirds of the way across. */
export const BARRIERS = { every: 5.2, first: 4.6, reach: 2 / 3, height: 2.1, thick: 0.5 };
export const barrierAt = (run: Run): number[] => {
  const list: number[] = [];
  for (let u = BARRIERS.first; u < run.length - 3.5; u += BARRIERS.every) list.push(u);
  return list;
};

/* A hidden gate through the foot of the wall below the first tower east of the fort. */
export const SECRET_GATE = { run: 'fromFortEast' as RunId, u: 16, width: 1.2, height: 2.3 };

/* The breach in the wild wall: rubble falling away on both sides to a gap at the ground. */
export const BREACH = { run: 'wild' as RunId, u: 24, core: 1.5, slope: 0.75, tread: 0.3 };

/* The hollow towers: two storeys, a vaulted lower storey of three corridors each way, and a roof. */
export const TOWER = {
  wall: 1.4,
  corridor: 1.8,
  pier: 1.4,
  storey: 3.4,
  roof: 4.3,
  door: { width: 1.4, height: 2.6 },
  window: { width: 0.7, y: [1, 2] as Span },
  /** The stair to the roof, up the south corridor from its west crossing. */
  stair: { from: -2.3, steps: 18, tread: 0.3 },
  hut: { x: [-2, 2] as Span, z: [0.6, 4] as Span, wall: 0.3, height: 2.6, door: 1 },
};
/** Where the corridors run, measured from the tower's middle. */
export const CORRIDORS = [-3.2, 0, 3.2];
export const TOWER_STAIR_RISE = TOWER.roof / TOWER.stair.steps;
/** The hole in the vault over the stair, so it has headroom all the way up. */
export const stairwell = (half: number): Rect => {
  const inner = half - TOWER.wall;
  return rect([TOWER.stair.from - 0.3, TOWER.stair.from + TOWER.stair.steps * TOWER.stair.tread], [-inner, -inner + TOWER.corridor]);
};

/* The pass fort across the valley, with a gate south towards home and north towards the steppe. */
export const FORT = {
  outline: rect([-22, 22], [30, 70]),
  court: rect([-15, 15], [37, 63]),
  top: 8,
  /** Dressed stone up to here, brick above. */
  stone: 2.4,
  gate: { half: 2.2, height: 4.8 },
  /** The ramps up the inside of the east and west walls. */
  ramp: { x: 13.5, width: 3, from: 40, steps: 32, rise: 0.25, tread: 0.4 },
  landing: [52.8, 55] as Span,
  hall: { half: 6, height: 3.4, wall: 0.4, door: 1.6 },
};
export const SOUTH_HALL = rect([-FORT.hall.half, FORT.hall.half], [31, 36]);
export const NORTH_HALL = rect([-FORT.hall.half, FORT.hall.half], [64, 69]);
export const BARRACKS = { rect: rect([-11, -3], [44, 56]), height: 3.2, wall: 0.4, door: [49.2, 50.8] as Span };
export const VAULTS: Rect[] = [rect([-12, -9], [63, 67.5]), rect([-7.5, -4.5], [63, 67.5]), rect([4.5, 7.5], [63, 67.5]), rect([9, 12], [63, 67.5])];
export const VAULT_HEIGHT = 3.2;

/* A beacon tower on a knoll south-west of the fort, apart from the wall. */
export const BEACON = {
  at: [-46, 16] as XZ,
  base: 8,
  half: 3.5,
  top: 17,
  knoll: [9, 26] as Span,
  stair: { x: -41.7, width: 1.6, from: 7.7, steps: 36, rise: 0.25, tread: 0.3 },
};

/* The land. A flat valley floor between ridges that the wall follows, with the beacon's knoll. */
const KNOTS = Object.values(JOINTS)
  .flatMap(({ at: [x, z], floor, half }) => [[x - half, z, floor - WALL.height], [x + half, z, floor - WALL.height]])
  .sort((a, b) => a[0] - b[0]);

function profile(x: number): [crest: number, ridge: number] {
  if (x <= KNOTS[0][0]) return [KNOTS[0][2], KNOTS[0][1]];
  for (let i = 1; i < KNOTS.length; i++) {
    const [x1, z1, y1] = KNOTS[i];
    if (x <= x1) {
      const [x0, z0, y0] = KNOTS[i - 1];
      const t = (x - x0) / (x1 - x0);
      return [y0 + (y1 - y0) * t, z0 + (z1 - z0) * t];
    }
  }
  const last = KNOTS[KNOTS.length - 1];
  return [last[2], last[1]];
}

/** The valley floor is level out to here either side. */
const VALLEY = [22, 38] as const;

export function groundAt(x: number, z: number): number {
  const [crest, ridge] = profile(x);
  const away = Math.abs(z - ridge);
  // Ridges fall away gently either side of the wall, with folds further off.
  const folds = (Math.sin(x * 0.071 + z * 0.023) * Math.cos(z * 0.052 - x * 0.017) * 3 + Math.sin(x * 0.19) * 0.6) * smoothstep(8, 34, away);
  const hills = crest - crest * 0.5 * smoothstep(5, 80, away) + folds;
  const land = Math.max(0, hills - 16 * (1 - smoothstep(VALLEY[0], VALLEY[1], Math.abs(x))));
  const fromBeacon = Math.hypot(x - BEACON.at[0], z - BEACON.at[1]);
  return Math.max(land, BEACON.base - (BEACON.base - land) * smoothstep(BEACON.knoll[0], BEACON.knoll[1], fromBeacon));
}

/** Inside, out of the weather: the gate passages, halls, vaults, barracks and towers. */
export const INDOORS: Room[] = [
  { rect: rect([-FORT.gate.half, FORT.gate.half], [30, 37]), y: [-0.5, FORT.gate.height] },
  { rect: rect([-FORT.gate.half, FORT.gate.half], [63, 70]), y: [-0.5, FORT.gate.height] },
  ...VAULTS.map((vault) => ({ rect: vault, y: [-0.5, VAULT_HEIGHT] as Span })),
  { rect: SOUTH_HALL, y: [FORT.top - 0.5, FORT.top + FORT.hall.height] },
  { rect: NORTH_HALL, y: [FORT.top - 0.5, FORT.top + FORT.hall.height] },
  { rect: BARRACKS.rect, y: [-0.5, BARRACKS.height] },
  ...Object.values(JOINTS)
    .filter((joint) => joint.kind === 'hollow')
    .flatMap(({ at: [x, z], floor, half }) => [
      { rect: rect([x - half, x + half], [z - half, z + half]), y: [floor - 0.5, floor + TOWER.storey] as Span },
      { rect: rect([x + TOWER.hut.x[0], x + TOWER.hut.x[1]], [z + TOWER.hut.z[0], z + TOWER.hut.z[1]]), y: [floor + TOWER.roof - 0.5, floor + TOWER.roof + TOWER.hut.height] as Span },
    ]),
];

/* Where to stand in each space, and where its plaque is. */
const onRun = (id: RunId, u: number, v = 0): Point => {
  const run = RUNS[id];
  const [x, z] = runPoint(run, u, v);
  return [x, walkAt(run, u), z];
};
const towerAt = (id: JointId, dx: number, dz: number, up = 0): Point => {
  const { at: [x, z], floor } = JOINTS[id];
  return [x + dx, floor + up, z + dz];
};
const gateFloor = (() => {
  const [x, z] = runPoint(RUNS[SECRET_GATE.run], SECRET_GATE.u);
  return groundAt(x, z);
})();
const breachFloor = (() => {
  const [x, z] = runPoint(RUNS[BREACH.run], BREACH.u);
  return groundAt(x, z) + 0.3;
})();
/** Faces back along a run, towards someone walking it from the west. */
const facingWest = (id: RunId) => Math.atan2(-RUNS[id].dir[0], -RUNS[id].dir[1]);
const steepBetween = (k: number) => (barrierAt(RUNS.steep)[k] + barrierAt(RUNS.steep)[k + 1]) / 2;
const stairAt = (k: number): Point => [BEACON.stair.x, BEACON.base + (k + 1) * BEACON.stair.rise, BEACON.stair.from + (k + 0.5) * BEACON.stair.tread];

export const SPOTS: Record<string, Point> = {
  valley: [0, 0, 4],
  'south-gate': [0, 0, 33.5],
  fort: [0, 0, 50],
  'gate-tower': [0, FORT.top, 33.5],
  'fort-wall': [18.5, FORT.top, 45],
  barracks: [-6, 0, 50],
  vaults: [-11, 0, 64.6],
  'north-gate': [0, 0, 66.5],
  'wall-walk': onRun('fromFortEast', 9, -0.5),
  'secret-gate': (() => {
    const [x, z] = runPoint(RUNS[SECRET_GATE.run], SECRET_GATE.u, 0);
    return [x, gateFloor, z];
  })(),
  'hollow-tower': towerAt('east1', 3.2, 3.2),
  'tower-roof': towerAt('east1', 3.4, -1, TOWER.roof),
  steep: onRun('steep', steepBetween(1), -1.7),
  barrier: onRun('steep', steepBetween(3), -1.7),
  summit: towerAt('east2', 3.4, -1, TOWER.roof),
  'wild-wall': onRun('wild', 7, -0.4),
  'meng-jiangnu': (() => {
    const [x, z] = runPoint(RUNS[BREACH.run], BREACH.u, 0);
    return [x, breachFloor, z];
  })(),
  beacon: [-43.8, BEACON.top, 16.5],
  'beacon-stair': stairAt(17),
};

const plaqueOn = (id: RunId, u: number, v: number) => {
  const [x, , z] = onRun(id, u, v);
  return [x, walkAt(RUNS[id], u), z] as Point;
};

/** Each plaque: which space, where its post stands and which way it faces (0 faces +z, north). */
export const PLAQUES: { space: string; at: Point; yaw: number }[] = [
  { space: 'valley', at: [4.5, 0, 8], yaw: Math.PI },
  { space: 'south-gate', at: [-4.5, 0, 27.5], yaw: Math.PI },
  { space: 'fort', at: [4, 0, 40], yaw: Math.PI },
  { space: 'gate-tower', at: [3, FORT.top, 31.8], yaw: 0 },
  { space: 'fort-wall', at: [18.5, FORT.top, 41], yaw: Math.PI },
  { space: 'barracks', at: [-1.6, 0, 46.5], yaw: Math.PI / 2 },
  { space: 'vaults', at: [-8.2, 0, 61.2], yaw: Math.PI },
  { space: 'north-gate', at: [4.5, 0, 60.5], yaw: Math.PI },
  { space: 'wall-walk', at: plaqueOn('fromFortEast', 5, -2), yaw: facingWest('fromFortEast') },
  { space: 'secret-gate', at: (() => {
    const [x, z] = runPoint(RUNS[SECRET_GATE.run], SECRET_GATE.u - 1.6, -4.4);
    return [x, groundAt(x, z), z] as Point;
  })(), yaw: Math.PI },
  { space: 'hollow-tower', at: towerAt('east1', -3.2, 3.2), yaw: Math.PI / 2 },
  { space: 'tower-roof', at: towerAt('east1', 3.6, -3.2, TOWER.roof), yaw: -Math.PI / 2 },
  { space: 'steep', at: plaqueOn('steep', 1.2, -2), yaw: facingWest('steep') },
  { space: 'barrier', at: plaqueOn('steep', barrierAt(RUNS.steep)[3] - 0.9, -2.1), yaw: facingWest('steep') },
  { space: 'summit', at: towerAt('east2', 3.6, -3.2, TOWER.roof), yaw: -Math.PI / 2 },
  { space: 'wild-wall', at: plaqueOn('wild', 2.5, -2), yaw: facingWest('wild') },
  { space: 'meng-jiangnu', at: (() => {
    const [x, z] = runPoint(RUNS[BREACH.run], BREACH.u, -5);
    return [x, groundAt(x, z), z] as Point;
  })(), yaw: Math.PI },
  { space: 'beacon', at: [-48, BEACON.base, 7.6], yaw: Math.PI },
  { space: 'beacon-stair', at: [-43.6, BEACON.base, 8], yaw: Math.PI },
];
