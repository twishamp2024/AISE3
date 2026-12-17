import type { VoiceRegistration } from '@/systems/audio/sounds';
import { between, type PlayVoice } from '@/systems/audio/voices';

/** Thick ice settling. The sound bends downwards as it crosses a lake. */
const ice: PlayVoice = (strip, at, { random }) => {
  const top = between(random, 900, 1700);
  strip.tone(at, { frequency: top, glide: 150, attack: 0.015, decay: between(random, 0.5, 1) });
  strip.tone(at + 0.05, { frequency: top * 0.66, glide: 110, level: 0.5, attack: 0.03, decay: 0.9 });
};

export const VOICES: readonly VoiceRegistration[] = [
  { id: 'ice', play: ice },
];
