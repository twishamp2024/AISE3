import type { Random } from '@/art/random';
import { noise, normalise, pitchOf, seamless } from './waveforms';

/*
 * Steady sounds that belong to an object, such as a fire or an engine. Each is
 * worked out once, then repeated for as long as it is needed.
 */

export type LoopName = 'fire' | 'portal' | 'heart' | 'engine' | 'windPump' | 'vortex';

type Loop = Float32Array<ArrayBuffer>;

const TURN = Math.PI * 2;

/** Notes that swell and fade. Whole numbers of cycles make the loop seamless. */
function swells(rate: number, seconds: number, notes: readonly number[], level: (index: number) => number): Loop {
  const samples = new Float32Array(Math.round(rate * seconds));
  notes.forEach((note, index) => {
    const step = (Math.round(pitchOf(note) * seconds) / samples.length) * TURN;
    const swell = ((1 + (index % 3)) / samples.length) * TURN;
    for (let i = 0; i < samples.length; i++) {
      samples[i] += Math.sin(i * step) * (0.6 + 0.4 * Math.sin(i * swell + index * 1.9)) * level(index);
    }
  });
  return samples;
}

/** Takes the edge off. `pitch` is where it begins, as a share of the sample rate. */
function soften(samples: Loop, pitch: number): void {
  const share = 1 - Math.exp(-TURN * pitch);
  let first = 0;
  let second = 0;
  // The second lap starts where the first one ended, so the seam stays hidden.
  for (let lap = 0; lap < 2; lap++) {
    for (let i = 0; i < samples.length; i++) {
      first += (samples[i] - first) * share;
      second += (first - second) * share;
      if (lap) samples[i] = second;
    }
  }
}

/** Adds a short sound that dies away, wrapping round the end of the loop. */
function addHit(loop: Loop, start: number, length: number, sample: (index: number, age: number) => number): void {
  for (let i = 0; i < length; i++) {
    const age = i / length;
    const attack = Math.min(1, i / (length * 0.12));
    loop[(start + i) % loop.length] += sample(i, age) * attack * (1 - age) ** 2.5;
  }
}

function fire(rate: number, random: Random): Loop {
  const loop = seamless(noise('brown', rate * 7, random), rate);
  let dulled = 0;
  for (let i = 0; i < loop.length; i++) {
    dulled += (loop[i] - dulled) * 0.08;
    loop[i] = dulled * 0.5;
  }
  for (let crackle = 0; crackle < 64; crackle++) {
    const start = Math.floor(random() * loop.length);
    const size = random() ** 3;
    addHit(loop, start, Math.round(rate * (0.006 + random() * 0.02)), () => (random() * 2 - 1) * (0.08 + size * 0.4));
  }
  return loop;
}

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

function vortex(rate: number, random: Random): Loop {
  const loop = seamless(noise('pink', rate * 7, random), rate);
  const hum = swells(rate, 6, [45, 52, 57, 64, 69], (index) => 0.16 / (1 + index * 0.4));
  for (let i = 0; i < loop.length; i++) {
    loop[i] = loop[i] * (0.55 + 0.35 * Math.sin((i / loop.length) * TURN * 4)) + hum[i];
  }
  return loop;
}

const MAKERS: Record<LoopName, (rate: number, random: Random) => Loop> = {
  fire,
  engine,
  windPump,
  vortex,
  portal: (rate) => swells(rate, 6, [45, 45.12, 52, 57, 64.1], (index) => 0.4 / (1 + index * 0.7)),
  heart: (rate) => swells(rate, 8, [69, 76, 81, 83, 88], (index) => 0.2 / (1 + index * 0.5)),
};

export const LOOP_NAMES = Object.keys(MAKERS) as LoopName[];

export const makeLoop = (name: LoopName, rate: number, random: Random) =>
  normalise(MAKERS[name](rate, random), 0.8);
