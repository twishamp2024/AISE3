import type { VoiceRegistration } from '@/systems/audio/sounds';
import { between, type PlayVoice } from '@/systems/audio/voices';
import { pitchOf } from '@/systems/audio/waveforms';

/** Bubbles rising through something thick. */
const bubbles: PlayVoice = (strip, at, { random }) => {
  let time = at;
  for (let bubble = 3 + Math.floor(random() * 4); bubble > 0; bubble--) {
    const frequency = between(random, 260, 620);
    strip.tone(time, { frequency, glide: frequency * 2.1, attack: 0.02, decay: 0.16, level: between(random, 0.4, 1) });
    time += between(random, 0.07, 0.24);
  }
};

/** Every stone in the circle awake at once. */
const bloom: PlayVoice = (strip, at) => {
  [50, 57, 62, 65, 69, 74, 77].forEach((note, index) =>
    strip.tone(at + 0.5 + index * 0.16, { frequency: pitchOf(note), level: 0.4, attack: 0.25, decay: 4.5 }),
  );
};

export const VOICES: readonly VoiceRegistration[] = [
  { id: 'bubbles', play: bubbles },
  { id: 'bloom', play: bloom, level: 0.1 },
];
