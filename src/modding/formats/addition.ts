import { dictionary, list, object, withDefault, type Infer } from '../format';
import { localName } from '../manifest';
import { sceneryModel } from './model';
import { reference } from './shared';
import { FIND, OBJECT } from './world';

/** Things to put in a world that is already there. Smaller than a world, as the two share one screen. */
export const ADDITION = object({
  /** One of the game's worlds, or a world of a mod that this one depends on. */
  world: reference,
  models: withDefault(dictionary(localName, sceneryModel, 20), new Map()),
  objects: withDefault(list(OBJECT, 0, 40), []),
  finds: withDefault(list(FIND, 0, 4), []),
});

export type AdditionData = Infer<typeof ADDITION>;
