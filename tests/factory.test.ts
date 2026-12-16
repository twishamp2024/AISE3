import { describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import { distanceToRect } from '@/lib/geometry2d';
import {
  CONTROL_ROOM, CONVEYOR, FIRST_CASTING, FLOOR, HALL, HALL_GROUND, LOADING_DOOR, SIDE_DOOR, shelterAt, STAIRS,
} from '@/world/iron-district/factoryLayout';
import { CROSSING_X, distanceToPath, height, PORTAL, RAILS_Z, YARD_HEIGHT } from '@/world/iron-district/terrain';

describe('the factory hall', () => {
  it('keeps the yard below its floor and above its footings', () => {
    for (let x = HALL_GROUND.minX; x <= HALL_GROUND.maxX; x += 1.5) {
      for (let z = HALL_GROUND.minZ; z <= HALL_GROUND.maxZ; z += 1.5) {
        expect(height(x, z)).toBeLessThan(YARD_HEIGHT + FLOOR - 0.02);
        expect(height(x, z)).toBeGreaterThan(YARD_HEIGHT - 0.3);
      }
    }
  });

  it('has doors the explorer fits through, with a path to each', () => {
    for (const door of [LOADING_DOOR, SIDE_DOOR]) {
      expect(door.to - door.from).toBeGreaterThan(PLAYER.radius * 4);
      expect(door.top - FLOOR).toBeGreaterThan(PLAYER.height + 0.3);
    }
    expect(distanceToPath(PORTAL.position[0], PORTAL.position[2] - 3)).toBeLessThan(0.1);
    expect(distanceToPath(CROSSING_X, RAILS_Z)).toBeCloseTo(0);
    expect(distanceToPath(HALL.x, HALL_GROUND.maxZ)).toBeLessThan(0.6);
    expect(distanceToPath(HALL_GROUND.maxX + 1, HALL.z + 3.8)).toBeLessThan(0.6);
  });

  it('is sheltered inside, but not on the roof or in the yard', () => {
    expect(shelterAt(0, 1, 0)).toBeGreaterThan(0);
    expect(shelterAt(9, CONTROL_ROOM.floor, -4)).toBeGreaterThan(0);
    expect(shelterAt(0, HALL.height + 1, 0)).toBe(0);
    expect(shelterAt(0, 1, HALL.depth / 2 + 1)).toBe(0);
  });
});

describe('the control room', () => {
  it('is reached by stairs that need no jumping', () => {
    expect(STAIRS.rise).toBeLessThan(PLAYER.stepHeight);
    expect(FLOOR + STAIRS.steps * STAIRS.rise).toBeCloseTo(CONTROL_ROOM.floor);
    expect(STAIRS.bottom + STAIRS.steps * STAIRS.tread).toBeCloseTo(CONTROL_ROOM.minX);
  });

  it('fits under the roof, with headroom above and below', () => {
    expect(CONTROL_ROOM.floor + CONTROL_ROOM.height).toBeLessThan(HALL.height);
    expect(CONTROL_ROOM.height).toBeGreaterThan(PLAYER.height + 0.3);
    expect(CONTROL_ROOM.floor - 0.4 - FLOOR).toBeGreaterThan(PLAYER.height + 0.3);
  });
});

describe('the conveyor', () => {
  // The belt jumps back by one space at a time. Nobody should see that happen.
  it('hides the first and last castings whenever the belt starts again', () => {
    const half = CONVEYOR.castingLength / 2;
    const last = FIRST_CASTING + (CONVEYOR.castings - 1) * CONVEYOR.spacing;
    expect(FIRST_CASTING - half).toBeGreaterThan(CONVEYOR.west.from);
    expect(FIRST_CASTING + half).toBeLessThan(CONVEYOR.west.to);
    expect(last + CONVEYOR.spacing - half).toBeGreaterThan(CONVEYOR.east.from);
    expect(last + CONVEYOR.spacing + half).toBeLessThan(CONVEYOR.east.to);
  });

  it('leaves room to walk past it', () => {
    const wall = HALL.depth / 2 - HALL.wall;
    expect(wall - (CONVEYOR.z + 0.75)).toBeGreaterThan(PLAYER.radius * 2);
    expect(distanceToRect(0, 0, { minX: CONVEYOR.west.from, maxX: CONVEYOR.east.to, minZ: 1.95, maxZ: 3.45 })).toBeGreaterThan(1);
  });
});
