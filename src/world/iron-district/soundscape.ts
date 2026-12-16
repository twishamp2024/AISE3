import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import { height } from './terrain';

/** A quiet yard. The works have stopped, and the birds have moved in. */
export const SOUNDSCAPE: SoundscapeSpec = {
  air: [
    { noise: 'brown', filter: 'lowpass', frequency: 210, level: 0.1, gusts: { depth: 0.35, seconds: 27 } },
    { noise: 'pink', filter: 'bandpass', frequency: 620, q: 0.6, level: 0.18, gusts: { depth: 0.8, seconds: 15 } },
  ],
  pad: {
    chords: [[38, 50, 57, 65], [36, 48, 55, 64], [41, 48, 57, 60], [43, 50, 58, 62]],
    hold: 16, level: 0.045, brightness: 560,
  },
  calls: [
    { voice: 'clank', every: [15, 38], level: 0.05, echo: 1 },
    { voice: 'creak', every: [20, 44], level: 0.03, echo: 0.6 },
    { voice: 'songbird', every: [14, 36], level: 0.06, echo: 0.4, where: 'outdoors' },
    { voice: 'drip', every: [4, 13], level: 0.07, echo: 0.8, where: 'indoors' },
  ],
  footing: { outdoors: 'gravel', indoors: 'stone', raised: { surface: 'stone', terrain: height } },
};
