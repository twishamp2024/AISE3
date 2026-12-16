import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import { height } from './terrain';

/** Dry wind, and somebody's old guitar, or the memory of one. */
export const SOUNDSCAPE: SoundscapeSpec = {
  air: [
    { noise: 'pink', filter: 'bandpass', frequency: 560, q: 0.7, level: 0.26, gusts: { depth: 0.85, seconds: 14 } },
    { noise: 'white', filter: 'bandpass', frequency: 3200, q: 0.6, level: 0.05, gusts: { depth: 0.95, seconds: 9 } },
  ],
  pad: {
    chords: [[45, 52, 57, 64], [38, 45, 57, 62], [43, 50, 55, 62], [40, 47, 55, 59]],
    hold: 16, level: 0.045, brightness: 620,
  },
  calls: [
    { voice: 'pluck', every: [3, 9], level: 0.15, echo: 0.5, notes: [45, 52, 57, 60, 62, 64, 67, 69] },
    { voice: 'pluck', every: [9, 21], level: 0.11, echo: 0.7, notes: [40, 45, 50] },
    { voice: 'creak', every: [18, 42], level: 0.03, echo: 0.3 },
    { voice: 'insects', every: [20, 45], level: 0.025, echo: 0.1, where: 'outdoors' },
  ],
  footing: { outdoors: 'sand', indoors: 'stone', raised: { surface: 'wood', terrain: height } },
};
