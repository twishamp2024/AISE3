import { describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import { BOUNDARY_RADIUS, BRIDGE, CAMP, OVERLOOK, PATHS, RUINS, WATER_LEVEL } from '@/world/glade/layout';
import { scatter } from '@/world/glade/scatter';
import { SPAWN } from '@/world/glade/spawn';
import { distanceToPath, terrainHeight, terrainSlope } from '@/world/glade/terrain';

describe('the glade', () => {
  it('gives landmarks level ground', () => {
    for (const { x, z, height } of [CAMP, RUINS]) {
      expect(terrainHeight(x, z)).toBeCloseTo(height);
      expect(terrainSlope(x, z)).toBeLessThan(0.01);
    }
  });

  it('starts the explorer on dry land', () => {
    expect(SPAWN.position[1]).toBeGreaterThan(WATER_LEVEL + 1);
  });

  it('has paths that can be walked from end to end', () => {
    const climbable = Math.tan(PLAYER.maxClimbAngle);
    for (const path of PATHS) {
      for (let i = 1; i < path.length; i++) {
        for (let t = 0; t <= 1; t += 0.05) {
          const x = path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t;
          const z = path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t;
          expect(terrainSlope(x, z)).toBeLessThan(climbable);
          expect(terrainHeight(x, z)).toBeGreaterThan(WATER_LEVEL);
        }
      }
    }
  });

  it('joins the bridge to both banks without a tall step', () => {
    for (const end of [-1, 1]) {
      const bank = terrainHeight(BRIDGE.x, BRIDGE.z + end * (BRIDGE.length / 2 + 0.4));
      expect(Math.abs(BRIDGE.height + 0.14 - bank)).toBeLessThan(PLAYER.stepHeight);
    }
    expect(terrainHeight(BRIDGE.x, BRIDGE.z)).toBeLessThan(WATER_LEVEL);
  });

  it('keeps the hill climbable from every side', () => {
    for (let angle = 0; angle < Math.PI * 2; angle += 0.2) {
      for (let distance = 0; distance < OVERLOOK.radius; distance += 1) {
        const x = OVERLOOK.x + Math.cos(angle) * distance;
        const z = OVERLOOK.z + Math.sin(angle) * distance;
        if (Math.hypot(x, z) > 36) continue;
        expect(terrainSlope(x, z)).toBeLessThan(Math.tan(PLAYER.maxClimbAngle));
      }
    }
  });

  it('stops at the shore in water shallow enough to wade', () => {
    for (let angle = 0; angle < Math.PI * 2; angle += 0.1) {
      const depth = terrainHeight(Math.cos(angle) * BOUNDARY_RADIUS, Math.sin(angle) * BOUNDARY_RADIUS);
      expect(depth).toBeLessThan(WATER_LEVEL);
      expect(depth).toBeGreaterThan(WATER_LEVEL - 1.25);
    }
  });
});

describe('scatter', () => {
  const rule = { seed: 9, count: 60, spacing: 3, scale: [1, 1.5] as const };

  it('is the same on every visit', () => {
    expect(scatter(rule)).toEqual(scatter(rule));
  });

  it('keeps paths and landmarks clear', () => {
    const items = scatter(rule);
    expect(items.length).toBeGreaterThan(40);
    for (const { position: [x, , z] } of items) {
      expect(distanceToPath(x, z)).toBeGreaterThanOrEqual(2);
      expect(Math.hypot(x - CAMP.x, z - CAMP.z)).toBeGreaterThan(CAMP.radius);
    }
  });
});
