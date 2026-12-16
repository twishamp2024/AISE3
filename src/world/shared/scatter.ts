import { createRandom } from '@/art/random';
import { distanceToRect, type Rect } from '@/lib/geometry2d';
import type { Instance } from './Instances';
import { slopeAt, type HeightAt } from './terrainMesh';

export interface Circle {
  x: number;
  z: number;
  radius: number;
}

export interface ScatterArea {
  height: HeightAt;
  /** Items are placed inside this circle. */
  within: Circle;
  /** Landmarks to keep clear. */
  clear: readonly Circle[];
  /** Built-over ground, such as a paved floor. Nothing ever creeps inside. */
  floors?: readonly Rect[];
  distanceToPath?: (x: number, z: number) => number;
  /** Lowest ground that items may stand on, to keep them out of water. */
  minHeight?: number;
}

export interface ScatterRule {
  seed: number;
  count: number;
  /** Minimum distance between two items from this rule. */
  spacing?: number;
  scale: readonly [min: number, max: number];
  minHeight?: number;
  maxSlope?: number;
  pathClearance?: number;
  /** Sink into the ground, so slopes never show a gap underneath. */
  sink?: number;
  /** Extra room to leave around landmarks. Negative lets items creep closer. */
  landmarkMargin?: number;
  avoid?: readonly Instance[];
  avoidDistance?: number;
}

const near = (x: number, z: number, items: readonly Instance[], distance: number) =>
  items.some(({ position }) => Math.hypot(position[0] - x, position[2] - z) < distance);

/** Places items at random, keeping clear of paths, landmarks, water and cliffs. */
export function scatterIn(area: ScatterArea, rule: ScatterRule): Instance[] {
  const {
    spacing = 0,
    minHeight = area.minHeight ?? -Infinity,
    maxSlope = 0.55,
    pathClearance = 2,
    sink = 0.08,
    landmarkMargin = 0.5,
    avoid = [],
    avoidDistance = 0,
  } = rule;
  const { within, clear, floors = [], distanceToPath } = area;
  const random = createRandom(rule.seed);
  const items: Instance[] = [];

  for (let attempt = 0; attempt < rule.count * 25 && items.length < rule.count; attempt++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * within.radius;
    const x = within.x + Math.cos(angle) * distance;
    const z = within.z + Math.sin(angle) * distance;
    const height = area.height(x, z);

    if (height < minHeight || slopeAt(area.height, x, z) > maxSlope) continue;
    if (distanceToPath && distanceToPath(x, z) < pathClearance) continue;
    if (clear.some((c) => Math.hypot(x - c.x, z - c.z) < c.radius + landmarkMargin)) continue;
    if (floors.some((floor) => distanceToRect(x, z, floor) < Math.max(landmarkMargin, 0.15))) continue;
    if (spacing > 0 && near(x, z, items, spacing)) continue;
    if (avoidDistance > 0 && near(x, z, avoid, avoidDistance)) continue;

    const [minScale, maxScale] = rule.scale;
    items.push({
      position: [x, height - sink, z],
      yaw: random() * Math.PI * 2,
      scale: minScale + random() * (maxScale - minScale),
      tint: 0.9 + random() * 0.16,
    });
  }
  return items;
}
