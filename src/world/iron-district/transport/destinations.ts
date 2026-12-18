import type { PlaceId } from '@/systems/dimensions/catalogue';

/*
 * Every code the factory console understands, and nothing else. The console,
 * the places the factory reaches and the tests all read this one table.
 *
 * A code is four bits: `MCB | destination`. The first bit chooses the list,
 * and the other three choose a place in it.
 */

export const BITS = 4;
export const CODES = 1 << BITS;

/** What the first bit chooses. */
export type Era = 'ancient' | 'new';

export interface Destination {
  /** From 0 to 15. */
  code: number;
  place: PlaceId;
  name: string;
  /** Where on Earth, or where it was. */
  where: string;
  /** The return home has no era. */
  era: Era | null;
  /** Shown on the console under the name. */
  note: string;
}

/** Iron District is reached by the one code left in the New World list. */
export const HOME_CODE = 0b1111;
export const HOME_PLACE: PlaceId = 'iron-district';

export const ERA_NAMES: Record<Era, string> = {
  ancient: 'Seven Wonders of the Ancient World',
  new: 'New Seven Wonders of the World',
};

const ancient = (code: number, place: PlaceId, name: string, where: string, note: string): Destination =>
  ({ code, place, name, where, era: 'ancient', note });
const modern = (code: number, place: PlaceId, name: string, where: string, note: string): Destination =>
  ({ code, place, name, where, era: 'new', note });

export const DESTINATIONS: readonly Destination[] = [
  ancient(0b0000, 'great-pyramid', 'Great Pyramid of Giza', 'Giza, Egypt', 'The only ancient Wonder still standing.'),
  ancient(0b0001, 'hanging-gardens', 'Hanging Gardens of Babylon', 'Babylon, Mesopotamia', 'A reconstruction. Nobody knows what they looked like, or whether they stood here.'),
  ancient(0b0010, 'statue-of-zeus', 'Statue of Zeus at Olympia', 'Olympia, Greece', 'A reconstruction. Lost in late antiquity.'),
  ancient(0b0011, 'temple-of-artemis', 'Temple of Artemis at Ephesus', 'Ephesus, Anatolia', 'A reconstruction. One column stands today.'),
  ancient(0b0100, 'mausoleum', 'Mausoleum at Halicarnassus', 'Halicarnassus, Anatolia', 'A reconstruction. Brought down by earthquakes.'),
  ancient(0b0101, 'colossus-of-rhodes', 'Colossus of Rhodes', 'Rhodes, Greece', 'A reconstruction. It stood for about fifty-four years.'),
  ancient(0b0110, 'lighthouse-of-alexandria', 'Lighthouse of Alexandria', 'Pharos, Alexandria, Egypt', 'A reconstruction. Its stones lie in the harbour.'),
  modern(0b1000, 'great-wall', 'Great Wall of China', 'Northern China', 'Standing, and still being studied.'),
  modern(0b1001, 'petra', 'Petra', 'Wadi Musa, Jordan', 'Standing. Carved from the cliffs.'),
  modern(0b1010, 'christ-the-redeemer', 'Christ the Redeemer', 'Corcovado, Rio de Janeiro, Brazil', 'Standing, above the city.'),
  modern(0b1011, 'machu-picchu', 'Machu Picchu', 'Cusco Region, Peru', 'Standing, on its mountain ridge.'),
  modern(0b1100, 'chichen-itza', 'Chichén Itzá', 'Yucatán, Mexico', 'Standing. El Castillo keeps the calendar.'),
  modern(0b1101, 'colosseum', 'Colosseum', 'Rome, Italy', 'Standing, though partly ruined.'),
  modern(0b1110, 'taj-mahal', 'Taj Mahal', 'Agra, India', 'Standing, beside the Yamuna.'),
  { code: HOME_CODE, place: HOME_PLACE, name: 'Iron District', where: 'The yard the factory belongs to', era: null, note: 'Home.' },
];

/** The places the factory can reach that are not its own yard. */
export const WONDERS = DESTINATIONS.filter(({ era }) => era !== null);

/** As the console shows it: "0 101". */
export const formatCode = (code: number) => {
  const bits = code.toString(2).padStart(BITS, '0');
  return `${bits[0]} ${bits.slice(1)}`;
};

/** The first bit, which chooses the list. */
export const mcbOf = (code: number) => (code >> (BITS - 1)) & 1;
export const eraOf = (code: number): Era => (mcbOf(code) ? 'new' : 'ancient');

/** Turns one bit over. Bit 0 is the MCB, on the left. */
export const flipBit = (code: number, bit: number) => code ^ (1 << (BITS - 1 - bit));

export const destinationOf = (code: number) => DESTINATIONS.find((destination) => destination.code === code) ?? null;
export const destinationAt = (place: PlaceId) => DESTINATIONS.find((destination) => destination.place === place) ?? null;

export type Verdict =
  | { ok: true; destination: Destination }
  | { ok: false; reason: string };

/** Checks a code before the factory moves. `here` is where the factory stands now. */
export function checkCode(code: number, here: PlaceId | null): Verdict {
  if (!Number.isInteger(code) || code < 0 || code >= CODES) {
    return { ok: false, reason: `There is no such code. The console takes ${BITS} bits.` };
  }
  const destination = destinationOf(code);
  if (!destination) {
    return {
      ok: false,
      reason: `Nothing answers to ${formatCode(code)}. The ${ERA_NAMES[eraOf(code)]} have only seven codes, and this is not one of them.`,
    };
  }
  if (destination.place === here) return { ok: false, reason: `The factory is already at ${destination.name}.` };
  return { ok: true, destination };
}
