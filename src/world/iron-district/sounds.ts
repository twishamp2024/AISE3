import type { Random } from '@/art/random';
import { addHit, soften, TURN, type Loop } from '@/systems/audio/loops';
import type { LoopRegistration, VoiceRegistration } from '@/systems/audio/sounds';
import { between, type PlayVoice } from '@/systems/audio/voices';
import { noise, seamless } from '@/systems/audio/waveforms';

/** Metal ringing somewhere far across the yard. */
const clank: PlayVoice = (strip, at, { random }) => {
  const home = between(random, 150, 240);
  [1, 2.32, 3.87, 5.21].forEach((ratio, index) =>
    strip.tone(at, {
      frequency: home * ratio, level: 0.6 / (1 + index), attack: 0.03, decay: 2.6 / (1 + index * 0.6),
    }),
  );
};

/** One slow turn of the flywheel: a soft push of steam each way. Its length matches the wheel. */
function engine(rate: number, random: Random): Loop {
  const length = Math.round(rate * 4.83);
  // A low hum underneath, so the hall never falls silent between strokes.
  const loop = seamless(noise('brown', length + rate, random), rate);
  soften(loop, 420 / rate);
  for (let i = 0; i < length; i++) {
    const swell = 0.8 + 0.2 * Math.sin((i / length) * TURN * 2);
    loop[i] = (loop[i] * 0.5 + Math.sin((i / length) * 266 * TURN) * 0.07) * swell;
  }
  [0, 0.5].forEach((moment, stroke) => {
    const puff = noise('pink', Math.round(rate * 1.7), random);
    soften(puff, (stroke ? 900 : 1300) / rate);
    const start = Math.round(moment * length);
    addHit(loop, start, puff.length, (i) => puff[i] * 0.9);
    addHit(loop, start, Math.round(rate * 0.5), (i) => Math.sin((i / rate) * 62 * TURN) * 0.16);
  });
  for (let tooth = 0; tooth < 24; tooth++) {
    addHit(loop, Math.round((tooth / 24) * length), Math.round(rate * 0.07), (i) =>
      Math.sin((i / rate) * (tooth % 3 ? 410 : 520) * TURN) * 0.02,
    );
  }
  return loop;
}

export const VOICES: readonly VoiceRegistration[] = [
  { id: 'clank', play: clank },
];

export const ENGINE: LoopRegistration = { id: 'engine', make: engine };
