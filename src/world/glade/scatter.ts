import { scatterIn, type ScatterArea, type ScatterRule } from '@/world/shared/scatter';
import { BRIDGE, CAMP, OVERLOOK, RUINS } from './layout';
import { SPAWN } from './spawn';
import { distanceToPath, terrainHeight } from './terrain';

const AREA: ScatterArea = {
  height: terrainHeight,
  within: { x: 0, z: 0, radius: 46 },
  minHeight: 0.85,
  distanceToPath,
  clear: [
    CAMP,
    RUINS,
    { x: OVERLOOK.x, z: OVERLOOK.z, radius: 4.5 },
    // Keeps the opening view clear, including behind the explorer.
    { x: SPAWN.position[0], z: SPAWN.position[2] + 3, radius: 8 },
    { x: BRIDGE.x, z: BRIDGE.z - BRIDGE.length / 2, radius: 3 },
    { x: BRIDGE.x, z: BRIDGE.z + BRIDGE.length / 2, radius: 3 },
  ],
};

export const scatter = (rule: ScatterRule) => scatterIn(AREA, rule);
