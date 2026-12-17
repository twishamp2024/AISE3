import { flag, list, number, object, oneOf, optional, text, tuple, withDefault, type Infer } from '../format';
import { localName } from '../manifest';
import { smallModel } from './model';
import { degrees, reference } from './shared';

export const ITEM = object({
  id: localName,
  name: text(40),
  /** One line for the bag. */
  does: text(80),
  /** Shown when pointing at it, such as "Pick up the shell". */
  prompt: text(50),
  /** Read on finding it. One entry per paragraph. */
  text: list(text(500), 1, 5),
  model: smallModel,
  /** Where it goes on the explorer. Leave out for something that stays in the bag. */
  worn: optional(object({
    /** From the hips: x is to the explorer's right, y is up, and the pack is on +z. */
    at: tuple<[number, number, number]>([number(-0.8, 0.8), number(-0.8, 1.6), number(-0.8, 0.8)], '[x, y, z]'),
    turn: withDefault(tuple<[number, number, number]>([degrees, degrees, degrees], '[x, y, z] in degrees'), [0, 0, 0]),
    size: withDefault(number(0.2, 2), 1),
    /** Swings as the explorer walks, for things that hang. */
    swings: withDefault(flag, false),
  })),
  effects: withDefault(list(oneOf(['light', 'drift', 'compass']), 0, 3), []),
  /** A short sound on every other step while it is in use. */
  stepSound: optional(reference),
});

export type ItemData = Infer<typeof ITEM>;
