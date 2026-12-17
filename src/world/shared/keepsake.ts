import type { Instance } from './Instances';

/** Places a plant or rock beside a portal, sunk a little into the platform. */
export const beside = (x: number, z: number, scale: number, yaw = 0, sink = 0.05): Instance => ({
  position: [x, -sink, z],
  yaw,
  scale,
  tint: 1,
});
