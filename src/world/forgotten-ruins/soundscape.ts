import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import { height } from './terrain';

/** Leaves, birds and insects above ground, and dripping water below it. */
export const SOUNDSCAPE: SoundscapeSpec = {
  air: [
    { noise: 'pink', filter: 'bandpass', frequency: 1500, q: 0.4, level: 0.17, gusts: { depth: 0.7, seconds: 12 } },
    { noise: 'brown', filter: 'lowpass', frequency: 320, level: 0.06, gusts: { depth: 0.4, seconds: 23 } },
  ],
  pad: {
    chords: [[45, 52, 60, 64], [41, 48, 57, 64], [43, 50, 59, 62], [40, 47, 55, 64]],
    hold: 15, level: 0.04, brightness: 700,
  },
  calls: [
    { voice: 'songbird', every: [3, 10], level: 0.08, echo: 0.35, where: 'outdoors' },
    { voice: 'songbird', every: [7, 19], level: 0.04, echo: 0.7, where: 'outdoors' },
    { voice: 'dove', every: [14, 34], level: 0.06, echo: 0.5, where: 'outdoors' },
    { voice: 'insects', every: [16, 34], level: 0.03, echo: 0.1, where: 'outdoors' },
    { voice: 'drip', every: [1.8, 6], level: 0.09, echo: 0.9, where: 'indoors' },
  ],
  footing: { outdoors: 'grass', indoors: 'stone', raised: { surface: 'stone', terrain: height } },
};
