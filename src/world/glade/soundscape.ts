import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import { terrainHeight } from './terrain';

/** A mild day by the sea. Slow gusts of low noise stand in for the waves. */
export const SOUNDSCAPE: SoundscapeSpec = {
  air: [
    { noise: 'pink', filter: 'lowpass', frequency: 620, level: 0.13, gusts: { depth: 0.85, seconds: 8 } },
    { noise: 'pink', filter: 'bandpass', frequency: 1700, q: 0.4, level: 0.14, gusts: { depth: 0.7, seconds: 13 } },
  ],
  pad: {
    chords: [[48, 55, 64, 67], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 62]],
    hold: 14, level: 0.04, brightness: 800,
  },
  calls: [
    { voice: 'songbird', every: [4, 13], level: 0.07, echo: 0.3 },
    { voice: 'dove', every: [20, 45], level: 0.05, echo: 0.4 },
  ],
  footing: { outdoors: 'grass', raised: { surface: 'wood', terrain: terrainHeight } },
};
