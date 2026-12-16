import type { Random } from '@/art/random';

/*
 * Raw sound, worked out sample by sample. Nothing here needs a browser, so all
 * of it can be tested.
 */

export type NoiseColor = 'white' | 'pink' | 'brown';

/** Random hiss. Pink sounds like leaves, and brown like distant thunder or wind. */
export function noise(color: NoiseColor, length: number, random: Random): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(length);
  let slow = 0;
  let middle = 0;
  let quick = 0;
  for (let i = 0; i < length; i++) {
    const white = random() * 2 - 1;
    if (color === 'white') {
      samples[i] = white * 0.5;
    } else if (color === 'brown') {
      slow = (slow + white * 0.03) / 1.03;
      samples[i] = slow * 3.2;
    } else {
      slow = slow * 0.997 + white * 0.03;
      middle = middle * 0.97 + white * 0.08;
      quick = quick * 0.7 + white * 0.17;
      samples[i] = (slow + middle + quick) * 0.5;
    }
  }
  return samples;
}

/** Blends the end of a recording into its beginning, so it repeats unheard. */
export function seamless(samples: Float32Array, overlap: number): Float32Array<ArrayBuffer> {
  const length = samples.length - overlap;
  const loop = new Float32Array(samples.subarray(0, length));
  for (let i = 0; i < overlap; i++) {
    const t = (i / overlap) * (Math.PI / 2);
    loop[i] = samples[i] * Math.sin(t) + samples[length + i] * Math.cos(t);
  }
  return loop;
}

/** The echo of a large, soft room: hiss that dulls and dies away. */
export function echoTail(rate: number, seconds: number, random: Random): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(Math.round(rate * seconds));
  let dulled = 0;
  for (let i = 0; i < samples.length; i++) {
    const age = i / samples.length;
    // High notes fade first, as they do in any real room.
    dulled += (random() * 2 - 1 - dulled) * (0.5 - age * 0.4);
    const opening = Math.min(1, i / (rate * 0.02));
    samples[i] = dulled * opening * Math.exp(-age * 6.5);
  }
  return samples;
}

/** A plucked string: a short hiss going round and round, and softening each time. */
export function pluckedString(rate: number, frequency: number, seconds: number, random: Random): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(Math.round(rate * seconds));
  const period = Math.max(2, Math.round(rate / frequency - 0.5));
  let soft = 0;
  for (let i = 0; i < samples.length; i++) {
    if (i < period) {
      soft += (random() * 2 - 1 - soft) * 0.35;
      samples[i] = soft;
    } else {
      const before = i > period ? samples[i - period - 1] : 0;
      samples[i] = (samples[i - period] + before) * 0.4985;
    }
  }
  const fade = Math.round(rate * 0.2);
  for (let i = 0; i < fade; i++) samples[samples.length - 1 - i] *= i / fade;
  return samples;
}

/** Sets the loudest moment of a recording to `peak`. */
export function normalise(samples: Float32Array<ArrayBuffer>, peak: number): Float32Array<ArrayBuffer> {
  let loudest = 0;
  for (const sample of samples) loudest = Math.max(loudest, Math.abs(sample));
  if (loudest === 0) return samples;
  return samples.map((sample) => (sample / loudest) * peak);
}

/** Note 69 is the A above middle C, and each step is a semitone. */
export const pitchOf = (note: number) => 440 * 2 ** ((note - 69) / 12);
