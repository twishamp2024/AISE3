import type { Random } from '@/art/random';
import { addHit, TURN, type Loop } from '@/systems/audio/loops';
import type { LoopRegistration, VoiceRegistration } from '@/systems/audio/sounds';
import { between, type PlayVoice } from '@/systems/audio/voices';
import { noise, pitchOf, seamless } from '@/systems/audio/waveforms';

/** One of three small bells on a rope, never quite the same twice. */
const bells: PlayVoice = (strip, at, { random }) => {
  const frequency = pitchOf([86, 88, 93][Math.floor(random() * 3)]) * between(random, 0.995, 1.005);
  strip.tone(at, { frequency, decay: 0.9, attack: 0.008, level: 0.7 });
  strip.tone(at, { frequency: frequency * 2.4, decay: 0.35, attack: 0.006, level: 0.18 });
};

/** The wheel turns once, with a dry creak, while water runs into the trough. */
function windPump(rate: number, random: Random): Loop {
  const loop = seamless(noise('pink', Math.round(rate * 5.2), random), rate);
  for (let i = 0; i < loop.length; i++) loop[i] *= 0.1 + 0.03 * Math.sin((i / loop.length) * TURN * 3);
  for (let drop = 0; drop < 40; drop++) {
    const pitch = 500 + random() * 900;
    addHit(loop, Math.floor(random() * loop.length), Math.round(rate * 0.07), (i, age) =>
      Math.sin((i / rate) * pitch * (1 + age * 0.35) * TURN) * 0.07,
    );
  }
  [0.1, 0.62].forEach((moment, index) => {
    let phase = 0;
    addHit(loop, Math.round(moment * loop.length), Math.round(rate * 0.7), (_, age) => {
      phase += ((270 + index * 60 + Math.sin(age * 9) * 35) / rate) * TURN;
      return (Math.sin(phase) + Math.sin(phase * 2.02) * 0.5) * 0.1;
    });
  });
  return loop;
}

export const VOICES: readonly VoiceRegistration[] = [
  { id: 'bells', play: bells, level: 0.05 },
];

export const WIND_PUMP: LoopRegistration = { id: 'windPump', make: windPump };
