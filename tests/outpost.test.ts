import { describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import {
  CABIN, ceilingAt, FLOOR_LIFT, HALF, shelterAt, toCabin, toWorld, WALL_HEIGHT,
} from '@/world/frozen-outpost/cabinLayout';
import { height, TRAIL, VIEWPOINT } from '@/world/frozen-outpost/terrain';

const FLOOR = CABIN.height + FLOOR_LIFT;
const indoors = (x: number, y: number, z: number) => {
  const [worldX, worldZ] = toWorld(x, z);
  return shelterAt(worldX, FLOOR + y, worldZ);
};

describe('the cabin', () => {
  it('converts between its own coordinates and the world', () => {
    const [x, z] = toCabin(...toWorld(1.5, -2));
    expect(x).toBeCloseTo(1.5);
    expect(z).toBeCloseTo(-2);
  });

  it('has no snow drifting up through the floor', () => {
    for (let x = -HALF.x; x <= HALF.x; x += 0.4) {
      for (let z = -HALF.z; z <= HALF.z; z += 0.4) {
        expect(height(...toWorld(x, z))).toBeLessThan(FLOOR - 0.1);
      }
    }
  });

  it('is sheltered up to the roof, and nowhere else', () => {
    expect(indoors(0, 1, 0)).toBeGreaterThan(0);
    expect(indoors(0, ceilingAt(0) - 0.1, 0)).toBeGreaterThan(0);
    expect(indoors(0, ceilingAt(0) + 0.5, 0)).toBe(0);
    expect(indoors(0, WALL_HEIGHT + 1, HALF.z - 0.3)).toBe(0);
    expect(indoors(1.5, 1, HALF.z + 1)).toBe(0);
  });
});

describe('the way up to the viewpoint', () => {
  it('is never too steep to walk', () => {
    const steepest = Math.tan(PLAYER.maxClimbAngle) * 0.7;
    for (let i = 1; i < TRAIL.length; i++) {
      const [[ax, az], [bx, bz]] = [TRAIL[i - 1], TRAIL[i]];
      const length = Math.hypot(bx - ax, bz - az);
      for (let along = 0.5; along <= length; along += 0.5) {
        const at = (distance: number) =>
          height(ax + ((bx - ax) * distance) / length, az + ((bz - az) * distance) / length);
        expect(Math.abs(at(along) - at(along - 0.5)) / 0.5).toBeLessThan(steepest);
      }
    }
  });

  it('ends on a level ledge', () => {
    for (let angle = 0; angle < Math.PI * 2; angle += 0.4) {
      const ground = height(VIEWPOINT.x + Math.cos(angle) * 3.2, VIEWPOINT.z + Math.sin(angle) * 3.2);
      expect(ground).toBeCloseTo(VIEWPOINT.height, 1);
    }
  });

  it('has the mountain behind it, with no gully in between', () => {
    for (const [x, z] of [[29, 6], [28.5, 4], [VIEWPOINT.x, VIEWPOINT.z], [28, 0.5]]) {
      const out = Math.hypot(x, z);
      const ledge = height(x, z);
      for (let distance = 0; distance < 12; distance += 0.5) {
        const scale = (out + distance) / out;
        expect(height(x * scale, z * scale)).toBeGreaterThan(ledge - 0.6);
      }
    }
  });
});
