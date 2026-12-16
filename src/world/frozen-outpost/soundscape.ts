import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import { height, LAKE } from './terrain';

/** Cold wind outside, a creaking cabin inside, and the lake talking to itself. */
export const SOUNDSCAPE: SoundscapeSpec = {
  air: [
    { noise: 'brown', filter: 'bandpass', frequency: 380, q: 0.5, level: 0.16, gusts: { depth: 0.7, seconds: 17 } },
    { noise: 'pink', filter: 'bandpass', frequency: 1050, q: 5, level: 0.3, gusts: { depth: 0.95, seconds: 11 } },
  ],
  pad: {
    chords: [[50, 57, 64, 69], [46, 53, 62, 69], [43, 50, 62, 65], [48, 55, 64, 67]],
    hold: 17, level: 0.045, brightness: 800,
  },
  calls: [
    { voice: 'ice', every: [13, 34], level: 0.07, echo: 0.9, where: 'outdoors' },
    { voice: 'chime', every: [10, 26], level: 0.025, echo: 0.9, notes: [81, 86, 88, 93] },
    { voice: 'creak', every: [12, 30], level: 0.04, echo: 0.1, where: 'indoors' },
  ],
  footing: {
    outdoors: 'snow',
    indoors: 'wood',
    raised: { surface: 'wood', terrain: height },
    patch: (x, y, z) => {
      const onIce = y < LAKE.height + 0.12 && Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.radius + 1;
      return onIce ? 'ice' : null;
    },
  },
};
