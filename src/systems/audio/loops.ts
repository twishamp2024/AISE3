import type { Random } from '@/art/random';
import { loops } from './sounds';
import { noise, normalise, pitchOf, seamless } from './waveforms';

/*
 * Steady sounds that belong to an object, such as a fire or an engine. Each is
 * worked out once, then repeated for as long as it is needed.
 */

export type Loop = Float32Array<ArrayBuffer>;
/** Returns samples at `rate` per second. The end must join the start. */
export type MakeLoop = (rate: number, random: Random) => Loop;

export const TURN = Math.PI * 2;

/** Notes that swell and fade. Whole numbers of cycles make the loop seamless. */
export function swells(rate: number, seconds: number, notes: readonly number[], level: (index: number) => number): Loop {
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
export function soften(samples: Loop, pitch: number): void {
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
export function addHit(loop: Loop, start: number, length: number, sample: (index: number, age: number) => number): void {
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

function vortex(rate: number, random: Random): Loop {
  const loop = seamless(noise('pink', rate * 7, random), rate);
  const hum = swells(rate, 6, [45, 52, 57, 64, 69], (index) => 0.16 / (1 + index * 0.4));
  for (let i = 0; i < loop.length; i++) {
    loop[i] = loop[i] * (0.55 + 0.35 * Math.sin((i / loop.length) * TURN * 4)) + hum[i];
  }
  return loop;
}

/** Loops used in more than one place. The rest live with their own world. */
export const COMMON_LOOPS: Record<string, MakeLoop> = {
  fire,
  vortex,
  portal: (rate) => swells(rate, 6, [45, 45.12, 52, 57, 64.1], (index) => 0.4 / (1 + index * 0.7)),
};

/** Makes a registered loop. All of them come out equally loud. */
export const makeLoop = (name: string, rate: number, random: Random) =>
  normalise(loops.get(name).make(rate, random), 0.8);
