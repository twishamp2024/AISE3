import { describe, expect, it } from 'vitest';
import { DIMENSION_IDS } from '@/systems/dimensions/catalogue';
import { loadPlace } from '@/systems/dimensions/loadPlace';
import { emergePose, resolveArrival } from '@/systems/dimensions/place';
import * as ruins from '@/world/forgotten-ruins/terrain';
import * as frozen from '@/world/frozen-outpost/terrain';
import * as iron from '@/world/iron-district/terrain';
import * as red from '@/world/red-frontier/terrain';
import { slopeAt } from '@/world/shared/terrainMesh';
import * as unknown from '@/world/unknown-planet/terrain';

const TERRAINS = {
  'forgotten-ruins': ruins,
  'red-frontier': red,
  'frozen-outpost': frozen,
  'iron-district': iron,
  'unknown-planet': unknown,
};

describe('the Nexus', () => {
  it('has one portal per dimension', async () => {
    const { portals } = await loadPlace('nexus');
    expect(portals.map(({ leadsTo }) => leadsTo)).toEqual([...DIMENSION_IDS]);
  });

  it('brings travellers out of the portal they came from', async () => {
    const nexus = await loadPlace('nexus');
    for (const from of DIMENSION_IDS) {
      const { position } = resolveArrival(nexus, { by: 'portal', from });
      const portal = nexus.portals.find(({ leadsTo }) => leadsTo === from)!;
      expect(Math.hypot(position[0] - portal.position[0], position[2] - portal.position[2])).toBeLessThan(1.5);
      // Towards the middle, not off the edge.
      expect(Math.hypot(position[0], position[2])).toBeLessThan(Math.hypot(portal.position[0], portal.position[2]));
    }
  });
});

describe.each(DIMENSION_IDS)('%s', (id) => {
  const terrain = TERRAINS[id];

  it('has exactly one portal', async () => {
    const { portals } = await loadPlace(id);
    expect(portals).toHaveLength(1);
    expect(portals[0].leadsTo).toBeUndefined();
  });

  it('stands its portal on level ground, with level ground in front', () => {
    const [x, y, z] = terrain.PORTAL.position;
    const [outX, , outZ] = emergePose(terrain.PORTAL).position;
    const [forwardX, forwardZ] = [(outX - x) / 1.25, (outZ - z) / 1.25];
    for (const distance of [-1, 0, 1.25, 3, 5]) {
      const height = terrain.height(x + forwardX * distance, z + forwardZ * distance);
      expect(height).toBeCloseTo(y, 1);
    }
  });

  it('is enclosed by slopes too steep to climb', () => {
    for (let step = 0; step < 72; step++) {
      const angle = (step / 72) * Math.PI * 2;
      let steepest = 0;
      for (let radius = terrain.RADIUS; radius < terrain.RADIUS + 12; radius += 0.5) {
        const [x, z] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
        steepest = Math.max(steepest, slopeAt(terrain.height, x, z));
      }
      expect(steepest).toBeGreaterThan(1.2);
    }
  });
});

describe('resolveArrival', () => {
  it('resumes exactly where the explorer stopped', async () => {
    const pose = { position: [1, 2, 3], heading: 1 } as const;
    expect(resolveArrival(await loadPlace('red-frontier'), { by: 'resume', pose })).toBe(pose);
  });
});
