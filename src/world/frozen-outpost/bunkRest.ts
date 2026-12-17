import { PLAYER } from '@/config/player';
import type { Rest, RestSpot } from '@/systems/resting/restState';
import { BUNK, CABIN, CABIN_YAW, FLOOR_LIFT, toWorld } from './cabinLayout';

/** With the gap that walking keeps, so that getting up leaves nobody touching the boards. */
const FLOOR = CABIN.height + FLOOR_LIFT + PLAYER.skin;

const onFloor = (x: number, z: number): [number, number, number] => {
  const [worldX, worldZ] = toWorld(x, z);
  return [worldX, FLOOR, worldZ];
};

const EDGE = BUNK.x + BUNK.width / 2;
/** Between the pillow and the foot of the bunk, and clear of the table. */
const SEAT_Z = BUNK.z + 0.1;

/** On the edge, with the room ahead. */
const SEAT: RestSpot = {
  position: onFloor(EDGE - 0.14, SEAT_Z),
  heading: CABIN_YAW - Math.PI / 2,
  recline: 0,
  hips: BUNK.blanket + 0.1,
};

/** Along the middle, with the head on the pillow. */
const BED: RestSpot = {
  position: onFloor(BUNK.x, BUNK.z),
  heading: CABIN_YAW,
  recline: 1,
  hips: BUNK.blanket + 0.12,
};

const beside = onFloor(EDGE + 0.42, SEAT_Z);

export const SIT: Rest = {
  beside,
  spots: [SEAT],
  // From across the room, since there is a wall behind, and past the lantern.
  views: { first: { yaw: 0, pitch: -0.08 }, third: { yaw: Math.PI + 1.1, pitch: -0.2 } },
  leave: 'Stand up',
};

export const LIE: Rest = {
  beside,
  spots: [SEAT, BED],
  views: { first: { yaw: 0, pitch: 0.55 }, third: { yaw: 2.6, pitch: -0.42 } },
  leave: 'Get up',
};
