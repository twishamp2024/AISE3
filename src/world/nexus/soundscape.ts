import type { SoundscapeSpec } from '@/systems/audio/soundscape';

/** Suspended and unhurried, like the platform itself. */
export const SOUNDSCAPE: SoundscapeSpec = {
  air: [
    { noise: 'brown', filter: 'lowpass', frequency: 260, level: 0.08, gusts: { depth: 0.5, seconds: 19 } },
    { noise: 'pink', filter: 'bandpass', frequency: 900, q: 0.8, level: 0.12, gusts: { depth: 0.8, seconds: 13 } },
  ],
  pad: {
    chords: [[50, 57, 62, 66, 69], [47, 54, 62, 66, 73], [43, 50, 59, 66, 69], [45, 52, 59, 64, 69]],
    hold: 13, level: 0.07, brightness: 950,
  },
  calls: [
    { voice: 'chime', every: [4, 11], level: 0.035, echo: 0.8, notes: [74, 78, 81, 85, 86, 90] },
    { voice: 'longCall', every: [26, 55], level: 0.04, echo: 0.9, notes: [62, 69] },
  ],
  footing: { outdoors: 'stone' },
};
