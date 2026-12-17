import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import { height } from './terrain';

/** A very large room with water in it, and somebody humming a long way off. */
export const SOUNDSCAPE: SoundscapeSpec = {
  air: [
    { noise: 'brown', filter: 'lowpass', frequency: 260, level: 0.16, gusts: { depth: 0.35, seconds: 23 } },
    { noise: 'pink', filter: 'bandpass', frequency: 480, q: 1.6, level: 0.07, gusts: { depth: 0.6, seconds: 17 } },
  ],
  pad: {
    chords: [[41, 48, 55, 60, 67], [45, 52, 57, 60, 64], [38, 50, 57, 60, 65], [43, 50, 55, 59, 62]],
    hold: 17, level: 0.07, brightness: 760,
  },
  calls: [
    { voice: 'drip', every: [2, 7], level: 0.08, echo: 0.95 },
    { voice: 'distantHum', every: [16, 38], level: 0.04, echo: 0.95, notes: [55, 57, 60, 62, 64] },
    { voice: 'chime', every: [9, 24], level: 0.022, echo: 0.95, notes: [72, 76, 79, 81, 84] },
  ],
  footing: { outdoors: 'gravel', indoors: 'wood', raised: { surface: 'stone', terrain: height } },
};
