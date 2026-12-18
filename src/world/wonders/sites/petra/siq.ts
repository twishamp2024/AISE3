import type { Block } from '@/world/shared/Blocks';
import { carve } from '../../carve';
import { CLIFF, MOUTH, SIQ, SIQ_WALL, TUNNEL, type XZ } from './layout';
import { band, CREAM, ROSE, ROSE_DEEP, ROSE_LIGHT, SHADOW, TERRACOTTA } from './rock';

/*
 * The Siq: sheer walls either side of a winding floor, the cut channel along
 * its left side and the line of clay pipes along its right, the caravan
 * relief, niches with their god-blocks, the arch over its mouth, and outside
 * it the dam and the tunnel that turned the floods away.
 */

type Side = -1 | 1;

/** A box standing on the ground, centred between two points, turned to run from one to the other. */
function along(a: XZ, b: XZ, offset: number, width: number, y: readonly [number, number], look: Pick<Block, 'color' | 'solid'>): Block {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(dx, dz);
  const [nx, nz] = [-dz / length, dx / length];
  return {
    at: [(a[0] + b[0]) / 2 + nx * offset, y[0], (a[1] + b[1]) / 2 + nz * offset],
    size: [length, y[1] - y[0], width],
    yaw: -Math.atan2(dz, dx),
    ...look,
  };
}

/** The Siq's edge on one side, with mitred corners so the walls meet cleanly. */
function edge(side: Side, extra: number): XZ[] {
  return SIQ.map(({ at, half }, i) => {
    const before = SIQ[Math.max(0, i - 1)].at;
    const after = SIQ[Math.min(SIQ.length - 1, i + 1)].at;
    const [dx, dz] = [after[0] - before[0], after[1] - before[1]];
    const length = Math.hypot(dx, dz);
    let [nx, nz] = [-dz / length, dx / length];
    if (i > 0 && i < SIQ.length - 1) {
      const [ax, az] = [at[0] - before[0], at[1] - before[1]];
      const la = Math.hypot(ax, az);
      const cos = Math.abs((-az / la) * nx + (ax / la) * nz);
      [nx, nz] = [nx / cos, nz / cos];
    }
    return [at[0] + nx * side * (half + extra), at[1] + nz * side * (half + extra)] as XZ;
  });
}

/** The walls, each stretch a tall slab whose face follows the gorge's edge. */
function walls(): Block[] {
  const blocks: Block[] = [];
  for (const side of [-1, 1] as Side[]) {
    const face = edge(side, 0);
    for (let i = 1; i < face.length; i++) {
      const [a, b] = side > 0 ? [face[i - 1], face[i]] : [face[i], face[i - 1]];
      blocks.push(along(a, b, SIQ_WALL / 2, SIQ_WALL, [-0.5, CLIFF - 2], { color: i % 2 ? ROSE : ROSE_DEEP }));
      // Light bands across the walls where the sandstone changes
      for (const y of [6, 13, 19]) blocks.push(along(a, b, -0.03, 0.06, [y + i * 0.4, y + i * 0.4 + 1.1], { color: band(y + i), solid: false }));
    }
  }
  return blocks;
}

/** The covered channel cut along the left-hand wall, and the clay pipes set into the right-hand one. */
function water(): Block[] {
  const blocks: Block[] = [];
  const left = edge(-1, -0.25);
  const right = edge(1, 0);
  for (let i = 1; i < SIQ.length; i++) {
    blocks.push(
      along(left[i], left[i - 1], 0, 0.5, [-0.2, 0.55], { color: ROSE_LIGHT }),
      along(left[i], left[i - 1], 0, 0.18, [0.55, 0.57], { color: SHADOW, solid: false }),
      along(right[i - 1], right[i], 0, 0.3, [0.85, 1.25], { color: SHADOW, solid: false }),
      along(right[i - 1], right[i], -0.08, 0.22, [0.92, 1.14], { color: TERRACOTTA, solid: false }),
    );
  }
  return blocks;
}

/** A point on the Siq's middle line, between bend i and bend i + 1, and the way across. */
function at(i: number, t: number): { x: number; z: number; nx: number; nz: number; yaw: number } {
  const [a, b] = [SIQ[i].at, SIQ[i + 1].at];
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(dx, dz);
  return { x: a[0] + dx * t, z: a[1] + dz * t, nx: -dz / length, nz: dx / length, yaw: -Math.atan2(dz, dx) };
}

/** Something carved on one wall, `forward` metres along from a point and `up` above the floor. */
function onWall(i: number, t: number, side: Side, forward: number, up: number, size: readonly [number, number, number], color: string): Block {
  const p = at(i, t);
  const half = SIQ[i].half + (SIQ[i + 1].half - SIQ[i].half) * t;
  const [dx, dz] = [p.nz, -p.nx];
  const out = side * (half - size[2] / 2 + 0.02);
  return { at: [p.x + p.nx * out + dx * forward, up, p.z + p.nz * out + dz * forward], size, yaw: p.yaw, color, solid: false };
}

/** The caravan: two camels and their drivers walking towards the city, worn away above the knee. */
function caravan(): Block[] {
  const blocks: Block[] = [];
  const [i, t, side] = [2, 0.5, -1 as Side];
  const stone = ROSE_LIGHT;
  for (const [offset, camel] of [[-3.2, true], [-1.6, false], [0.6, true], [2.2, false]] as const) {
    if (camel) {
      for (const leg of [-0.6, -0.4, 0.4, 0.6]) blocks.push(onWall(i, t, side, offset + leg, 0, [0.14, 1.3, 0.2], stone));
      blocks.push(onWall(i, t, side, offset, 1.3, [1.7, 0.7, 0.24], stone), onWall(i, t, side, offset - 0.1, 2.0, [0.7, 0.25, 0.2], ROSE));
    } else {
      for (const leg of [-0.1, 0.1]) blocks.push(onWall(i, t, side, offset + leg, 0, [0.12, 0.95, 0.18], stone));
      blocks.push(onWall(i, t, side, offset, 0.95, [0.38, 0.4, 0.16], ROSE));
    }
  }
  return blocks;
}

/** Niches cut into the right-hand wall, each with a plain block standing for a god. */
function betyls(): Block[] {
  return [0.35, 0.62].flatMap((t, index) => [
    onWall(4, t, 1, 0, 1.6, [1.3, 1.9, 0.12], SHADOW),
    onWall(4, t, 1, 0, 3.5, [1.7, 0.25, 0.3], ROSE_LIGHT),
    onWall(4, t, 1, 0, 1.4, [1.7, 0.25, 0.3], ROSE_LIGHT),
    onWall(4, t, 1, 0, 1.65, [0.55, 1.05 - index * 0.2, 0.32], CREAM),
  ]);
}

/** The arch over the Siq's mouth: its abutments survive, the span fell in 1896. */
function arch(): Block[] {
  const last = SIQ.length - 2;
  const blocks: Block[] = [];
  for (const side of [-1, 1] as Side[]) {
    blocks.push({ ...onWall(last, 0.85, side, 0, 0, [1.4, 9, 0.7], ROSE_LIGHT), solid: true });
    blocks.push(onWall(last, 0.85, side, 0, 4, [0.7, 1.6, 0.74], SHADOW));
  }
  const p = at(last, 0.85);
  const half = SIQ[last + 1].half * 0.85 + SIQ[last].half * 0.15 - 0.7;
  for (let k = 0; k <= 8; k++) {
    const angle = (k / 8) * Math.PI;
    const across = Math.cos(angle) * half;
    blocks.push({
      at: [p.x + p.nx * across, 9 + Math.sin(angle) * half, p.z + p.nz * across],
      size: [1.4, 0.7, 0.9],
      yaw: p.yaw,
      color: k % 2 ? ROSE_LIGHT : ROSE,
      solid: false,
    });
  }
  return blocks;
}

/** The dam across the wadi before the mouth, leaving a path round its end, and the tunnel the floods were sent down instead. */
function dam(): Block[] {
  const p = at(SIQ.length - 2, 1);
  const half = SIQ[SIQ.length - 1].half;
  const [cx, cz] = [p.x + p.nz * 2.5, p.z - p.nx * 2.5];
  const tunnel = TUNNEL.rect;
  return [
    {
      at: [cx - p.nx * 0.9, -0.3, cz - p.nz * 0.9],
      size: [1, 1.9, half * 2 + 1.2],
      yaw: p.yaw,
      color: ROSE_LIGHT,
    },
    // The wadi's dry bed, swept round towards the tunnel
    { at: [MOUTH.at[0] + 1, 0.01, MOUTH.at[1] - 4], size: [2.4, 0.04, 10], color: '#c9a585', solid: false },
    ...carve(TUNNEL.mass, [tunnel], [0, TUNNEL.top], { color: ROSE }),
    ...carve(TUNNEL.mass, [], [TUNNEL.top, CLIFF - 1], { color: ROSE_DEEP }),
    // The tunnel's mouth, squared and framed
    { at: [(tunnel.x[0] + tunnel.x[1]) / 2, TUNNEL.top, TUNNEL.mass.z[1] + 0.15], size: [tunnel.x[1] - tunnel.x[0] + 1, 0.5, 0.3], color: ROSE_LIGHT, solid: false },
  ];
}

export function siq(): Block[] {
  return [...walls(), ...water(), ...caravan(), ...betyls(), ...arch(), ...dam()];
}
