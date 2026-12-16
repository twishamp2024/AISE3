import { describe, expect, it } from 'vitest';
import {
  HOME, HOME_ROOF, MEETING_HOUSE, ROOF_STAIRS, shelterAt, TOWN, TOWN_GROUND,
} from '@/world/red-frontier/settlementLayout';
import { height } from '@/world/red-frontier/terrain';
import type { Block } from '@/world/shared/Blocks';
import { wallBlocks } from '@/world/shared/walls';

const WALL = { from: 0, to: 6, at: 0, thickness: 0.4, height: 3, footing: 0.5, look: { color: '#fff' } };
const DOOR = { from: 1, to: 2.5, top: 2.3 };
const WINDOW = { from: 4, to: 5, sill: 1.1, top: 2.1 };

/** True if the wall is solid at a distance along it and a height. */
const solidAt = (blocks: Block[], along: 'x' | 'z', distance: number, y: number) =>
  blocks.some(({ at, size }) => {
    const axis = along === 'x' ? 0 : 2;
    return Math.abs(at[axis] - distance) < size[axis] / 2 && y > at[1] && y < at[1] + size[1];
  });

describe('wallBlocks', () => {
  it.each(['x', 'z'] as const)('leaves doors and windows open in a wall along %s', (along) => {
    const blocks = wallBlocks({ ...WALL, along, openings: [WINDOW, DOOR] });
    expect(solidAt(blocks, along, 1.75, 1)).toBe(false);
    expect(solidAt(blocks, along, 1.75, 2.6)).toBe(true);
    expect(solidAt(blocks, along, 4.5, 1.6)).toBe(false);
    expect(solidAt(blocks, along, 4.5, 0.6)).toBe(true);
    for (const distance of [0.5, 3, 5.5]) expect(solidAt(blocks, along, distance, 1.6)).toBe(true);
  });

  it('makes a single block when there are no openings', () => {
    expect(wallBlocks({ ...WALL, along: 'x' })).toHaveLength(1);
  });
});

describe('the settlement', () => {
  it('stands on level ground', () => {
    for (let x = TOWN_GROUND.minX; x <= TOWN_GROUND.maxX; x += 1.5) {
      for (let z = TOWN_GROUND.minZ; z <= TOWN_GROUND.maxZ; z += 1.5) {
        expect(height(x, z)).toBeCloseTo(TOWN.y, 1);
      }
    }
  });

  it('keeps both houses on that ground', () => {
    for (const house of [HOME, MEETING_HOUSE]) {
      expect(house.minX + TOWN.x).toBeGreaterThan(TOWN_GROUND.minX);
      expect(house.minZ + TOWN.z).toBeGreaterThan(TOWN_GROUND.minZ);
    }
  });

  it('has roof stairs the explorer can climb without jumping', () => {
    expect(ROOF_STAIRS.rise).toBeLessThanOrEqual(0.38);
    expect(HOME_ROOF).toBeGreaterThan(2.7);
  });

  it('is shady indoors, but not on the roof or in the square', () => {
    expect(shelterAt(-7, 0.2, 1)).toBeGreaterThan(0);
    expect(shelterAt(0, 0.2, -6)).toBeGreaterThan(0);
    expect(shelterAt(-7, HOME_ROOF, 1)).toBe(0);
    expect(shelterAt(0, 0.2, 2)).toBe(0);
  });
});
