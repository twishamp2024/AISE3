import type { Pose } from '@/systems/dimensions/place';
import { terrainHeight } from './terrain';

const X = 1.5;
const Z = 21.5;

/** Beside the camp, facing the hill and the ruins. */
export const SPAWN: Pose = {
  position: [X, terrainHeight(X, Z) + 0.1, Z],
  heading: 0.12,
};
