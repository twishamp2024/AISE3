import { describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import { slopeAt } from '@/world/shared/terrainMesh';
import { BLOOMS } from '@/world/unknown-planet/ShyBlooms';
import {
  CHAMBER, CHAMBER_REACH, CHAMBER_WALL, CIRCLE, FLOOR_LIFT, LOOKOUT, PASSAGE, PATHS, shelterAt, SLAB, SLABS, STAIR, TINES,
} from '@/world/unknown-planet/structuresLayout';
import { height, RADIUS } from '@/world/unknown-planet/terrain';

describe('the hanging stair', () => {
  it('can be climbed and descended without jumping', () => {
    let below = 0;
    for (const { top } of [...SLABS, LOOKOUT]) {
      expect(top - below).toBeGreaterThan(0);
      expect(top - below).toBeLessThan(Math.min(PLAYER.stepHeight, PLAYER.snapToGround));
      below = top;
    }
  });

  it('leaves no gap to fall through along its middle', () => {
    for (let i = 1; i < SLABS.length; i++) {
      const [[ax, az], [bx, bz]] = [SLABS[i - 1].at, SLABS[i].at];
      expect(Math.hypot(bx - ax, bz - az)).toBeLessThan(SLAB.deep);
    }
    const last = SLABS[SLABS.length - 1];
    const gap = Math.hypot(LOOKOUT.x - last.at[0], LOOKOUT.z - last.at[1]) - LOOKOUT.radius * Math.cos(Math.PI / 8);
    expect(gap).toBeLessThan(SLAB.deep / 2);
  });

  it('has level ground beneath it', () => {
    for (const { at: [x, z] } of SLABS) {
      expect(height(STAIR.x + x, STAIR.z + z)).toBeCloseTo(STAIR.height, 1);
    }
  });
});

describe('the stone circle', () => {
  it('leaves room to walk between neighbouring stones', () => {
    for (let i = 1; i < TINES.length; i++) {
      const [[ax, az], [bx, bz]] = [TINES[i - 1].at, TINES[i].at];
      expect(Math.hypot(bx - ax, bz - az)).toBeGreaterThan(1.2 + PLAYER.radius * 4);
    }
  });

  it('stands on level ground', () => {
    for (const { at: [x, z] } of TINES) {
      expect(height(CIRCLE.x + x, CIRCLE.z + z)).toBeCloseTo(CIRCLE.height, 0);
    }
  });
});

describe('the chamber', () => {
  const floor = CHAMBER.height + FLOOR_LIFT;

  it('has no ground coming up through the floor', () => {
    for (let angle = 0; angle < Math.PI * 2; angle += 0.3) {
      for (let reach = 0; reach <= CHAMBER_REACH; reach += 0.5) {
        const [x, z] = [CHAMBER.x + Math.cos(angle) * reach, CHAMBER.z + Math.sin(angle) * reach];
        expect(height(x, z)).toBeLessThan(floor - 0.05);
      }
    }
  });

  it('is sheltered inside, and nowhere else', () => {
    expect(shelterAt(CHAMBER.x, floor + 1, CHAMBER.z)).toBeGreaterThan(0);
    expect(shelterAt(CHAMBER.x, floor + CHAMBER_WALL.height + 0.5, CHAMBER.z)).toBe(0);
    expect(shelterAt(CHAMBER.x, floor + 1, CHAMBER.z + CHAMBER_REACH + 0.3)).toBe(0);
    // Outside the cut corner, though inside the square around the room.
    expect(shelterAt(CHAMBER.x + 4.2, floor + 1, CHAMBER.z + 4.2)).toBe(0);
  });

  it('has a level way in', () => {
    for (let z: number = PASSAGE.minZ; z <= PASSAGE.maxZ; z += 0.5) {
      expect(height(CHAMBER.x, z)).toBeCloseTo(CHAMBER.height, 1);
    }
  });
});

describe('the planet', () => {
  it('has trails that are easy to walk', () => {
    for (const path of PATHS) {
      for (let i = 1; i < path.length; i++) {
        const [[ax, az], [bx, bz]] = [path[i - 1], path[i]];
        for (let t = 0; t <= 1; t += 0.05) {
          expect(slopeAt(height, ax + (bx - ax) * t, az + (bz - az) * t)).toBeLessThan(0.7);
        }
      }
    }
  });

  it('keeps its flowers inside the valley', () => {
    for (const [x, z] of BLOOMS) expect(Math.hypot(x, z)).toBeLessThan(RADIUS - 4);
  });
});
