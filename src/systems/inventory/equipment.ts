/*
 * The few useful things left behind in the worlds. Nothing here is needed to go
 * anywhere, so there is no order to them and no count of what is still out there.
 */

export const ITEM_IDS = ['lamp', 'bells', 'scarf', 'compass', 'seed'] as const;

export type ItemId = (typeof ITEM_IDS)[number];

export interface ItemInfo {
  name: string;
  /** One line for the bag. */
  does: string;
  /** Shown when pointing at it in the world. */
  prompt: string;
  /** Read on finding it. One entry per paragraph. */
  text: readonly string[];
}

export const EQUIPMENT: Record<ItemId, ItemInfo> = {
  lamp: {
    name: 'Traveller’s lamp',
    does: 'Lights the way around you.',
    prompt: 'Pick up the lamp',
    text: [
      'A small brass lamp, left on a fallen stone where the daylight reaches it. The glass has been wiped clean.',
      'A scrap of cloth is tied to the handle: “For whoever comes next. Leave it burning as long as you like.”',
    ],
  },
  bells: {
    name: 'Trail bells',
    does: 'Ring softly as you walk.',
    prompt: 'Take down the bells',
    text: [
      'Three brass bells on a loop of rope, hung where the wind cannot reach them.',
      'Each has a word scratched inside the rim. One says “road”, one says “company”, and the last one only says “nice”.',
    ],
  },
  scarf: {
    name: 'Long scarf',
    does: 'Keeps you warm. It does nothing else.',
    prompt: 'Try on the scarf',
    text: [
      'Red and white wool, and far too long for anybody. Whoever knitted it was enjoying themselves.',
      'A paper label is pinned to one end: “Spare. Please take.”',
    ],
  },
  compass: {
    name: 'Gate compass',
    does: 'Points to the nearest portal.',
    prompt: 'Pick up the compass',
    text: [
      'A brass compass that takes no interest in north. The needle swings round and settles on the portal you came in by.',
      'Engraved on the back: “So that nobody has to worry about the way home.”',
    ],
  },
  seed: {
    name: 'Drifting seed',
    does: 'Lets you float gently down.',
    prompt: 'Reach for the seed',
    text: [
      'A seed as light as a breath, hanging in the air at the top of the stair. It leans towards you as you come closer.',
      'When you take hold of the stalk, your boots hardly seem to touch the stone.',
    ],
  },
};

export const isItemId = (value: unknown): value is ItemId => (ITEM_IDS as readonly unknown[]).includes(value);
