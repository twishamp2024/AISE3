import { PLAYER } from '@/config/player';
import type { Rest, RestSpot } from '@/systems/resting/restState';
import { CONTROL_ROOM, HALL } from '../factoryLayout';
import { YARD_HEIGHT } from '../terrain';

/** The stool in the control room, in the factory's own coordinates. */
export const STOOL = { x: 9.1, z: -3.1, seat: 0.54 } as const;

/** With the gap that walking keeps, so getting up leaves nobody touching the boards. */
const FLOOR = YARD_HEIGHT + CONTROL_ROOM.floor + PLAYER.skin;
/** Facing south, towards the console and the window over the hall. */
const TO_CONSOLE = Math.PI;

const onFloor = (x: number, z: number): [number, number, number] => [HALL.x + x, FLOOR, HALL.z + z];

const SEAT: RestSpot = {
  position: onFloor(STOOL.x, STOOL.z - 0.04),
  heading: TO_CONSOLE,
  recline: 0,
  hips: STOOL.seat + 0.07,
};

/** Behind the stool, between it and the switchboard. */
export const STOOL_BESIDE = onFloor(STOOL.x, STOOL.z - 0.72);

/** Everything about sitting at the console except what the console does. */
export const STOOL_SEAT: Omit<Rest, 'use' | 'held'> = {
  beside: STOOL_BESIDE,
  spots: [SEAT],
  // Down at the console, or from over the shoulder.
  views: { first: { yaw: 0, pitch: -0.32 }, third: { yaw: 0.55, pitch: -0.38 } },
  leave: 'Stand up',
};
