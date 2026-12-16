import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import { height } from './terrain';

/** Glassy, curious and friendly. Something out there is calling, and is not worried. */
export const SOUNDSCAPE: SoundscapeSpec = {
  air: [
    { noise: 'pink', filter: 'bandpass', frequency: 720, q: 2.2, level: 0.3, gusts: { depth: 0.8, seconds: 16 } },
    { noise: 'brown', filter: 'lowpass', frequency: 240, level: 0.07, gusts: { depth: 0.5, seconds: 21 } },
  ],
  pad: {
    chords: [[50, 57, 64, 66, 73], [48, 55, 62, 66, 71], [47, 54, 61, 66, 69], [43, 55, 62, 66, 69]],
    hold: 14, level: 0.06, brightness: 1050,
  },
  calls: [
    { voice: 'longCall', every: [13, 32], level: 0.045, echo: 0.9, notes: [57, 62, 64, 66], where: 'outdoors' },
    { voice: 'bubbles', every: [7, 18], level: 0.07, echo: 0.5, where: 'outdoors' },
    { voice: 'chime', every: [5, 14], level: 0.03, echo: 0.8, notes: [81, 85, 86, 90, 93] },
  ],
  footing: { outdoors: 'moss', indoors: 'stone', raised: { surface: 'stone', terrain: height } },
};
