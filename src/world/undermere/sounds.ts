import type { Random } from '@/art/random';
import { addHit, TURN, type Loop } from '@/systems/audio/loops';
import type { LoopRegistration, VoiceRegistration } from '@/systems/audio/sounds';
import { between, type PlayVoice } from '@/systems/audio/voices';
import { noise, pitchOf, seamless } from '@/systems/audio/waveforms';

/** Someone humming to themselves, three notes at most. */
const hum: PlayVoice = (strip, at, { note, random }) => {
  let time = at;
  [0, random() > 0.5 ? 2 : -3, random() > 0.5 ? 5 : 0].forEach((step, index) => {
    const frequency = pitchOf((note ?? 57) + step);
    const decay = between(random, 0.9, 1.5) + index * 0.3;
    strip.tone(time, { frequency, attack: 0.3, decay, level: 0.8, vibrato: { rate: 4.6, depth: frequency * 0.006 } });
    strip.tone(time, { frequency: frequency * 2, attack: 0.35, decay: decay * 0.7, level: 0.14 });
    time += decay * 0.85;
  });
};

/** A stone bowl of water, struck with a fingertip. */
const bowl: PlayVoice = (strip, at, { note }) => {
  const frequency = pitchOf(note ?? 64);
  strip.tone(at, { frequency, attack: 0.02, decay: 4.2, level: 0.7, vibrato: { rate: 3.1, depth: frequency * 0.003 } });
  strip.tone(at, { frequency: frequency * 2.76, attack: 0.015, decay: 1.6, level: 0.16 });
  strip.tone(at + 0.01, { frequency: frequency * 1.004, attack: 0.05, decay: 3.6, level: 0.4 });
};

/** Falling water, and the soft knock of one bucket after another. */
function liftingWheel(rate: number, random: Random): Loop {
  const loop = seamless(noise('pink', Math.round(rate * 6), random), rate);
  for (let i = 0; i < loop.length; i++) loop[i] *= 0.2 + 0.03 * Math.sin((i / loop.length) * TURN * 2);
  for (let knock = 0; knock < 6; knock++) {
    const pitch = 150 + (knock % 2) * 28;
    addHit(loop, Math.round(((knock + random() * 0.12) / 6) * loop.length), Math.round(rate * 0.2), (i, age) =>
      Math.sin((i / rate) * pitch * TURN) * (1 - age) ** 2 * 0.16,
    );
  }
  return loop;
}

export const LIFTING_WHEEL: LoopRegistration = { id: 'liftingWheel', make: liftingWheel };

/** The bowls around the island, low to high. */
export const BOWL_NOTES = [60, 62, 65, 67, 72] as const;

export const VOICES: readonly VoiceRegistration[] = [
  { id: 'distantHum', play: hum },
  ...BOWL_NOTES.map((note): VoiceRegistration => ({
    id: `waterBowl${note}`, level: 0.12, play: (strip, at, strike) => bowl(strip, at, { ...strike, note }),
  })),
];
