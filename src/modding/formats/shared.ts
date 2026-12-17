import { pattern, tuple, number, type Format } from '../format';

/** How far from the middle of a world anything can be. */
const FAR = 60;

/** Across the ground, from the middle of the world. North is -z. */
export const spot: Format<readonly [x: number, z: number]> = tuple([number(-FAR, FAR), number(-FAR, FAR)], '[x, z]');

/** In degrees, because they are easier to write by hand. */
export const degrees = number(-360, 360);
export const radians = (angle: number) => (angle * Math.PI) / 180;

/**
 * The name of something defined elsewhere: in this mod, in the game, or, with
 * the other mod's id in front, in a mod this one depends on.
 */
export const reference = pattern(
  /^(?=.{1,81}$)(?:[a-z][a-z0-9]*(?:-[a-z0-9]+)*:)?[a-z][a-zA-Z0-9]*(?:-[a-z0-9]+)*$/,
  'must be a name such as "pluck", or "other-mod:name"',
);
