import { list, number, object, oneOf, optional, whole, withDefault, type Infer } from '../format';
import { localName } from '../manifest';

/** MIDI note numbers: 60 is middle C, and 12 more is an octave higher. */
export const note = whole(24, 100);
export const noise = oneOf(['white', 'pink', 'brown']);
export const filter = oneOf(['lowpass', 'bandpass', 'highpass']);
/** In hertz. */
export const pitch = number(30, 9000);

/** Nothing can start suddenly enough to make anyone jump. */
const attack = withDefault(number(0.01, 3), 0.02);
const after = withDefault(number(0, 4), 0);
const decay = number(0.05, 6);
const share = withDefault(number(0, 1), 1);
/** Where the pitch ends up, as a multiple of where it began. */
const slide = optional(number(0.25, 4));

const TONE = object({
  /** Left out, it plays whichever note the world asks for. */
  note: optional(note),
  /** Multiplies the pitch, for overtones. */
  times: withDefault(number(0.25, 8), 1),
  kind: withDefault(oneOf(['sine', 'triangle']), 'sine'),
  after, attack, decay, level: share, slide,
});

const HISS = object({
  noise: withDefault(noise, 'pink'),
  filter: withDefault(filter, 'bandpass'),
  pitch,
  after, attack, decay, level: share, slide,
});

/** A short sound, made of tones and hisses. */
const VOICE = object({
  id: localName,
  /** How loud it is when played by itself. */
  level: withDefault(number(0.01, 0.3), 0.12),
  tones: withDefault(list(TONE, 0, 12), []),
  hisses: withDefault(list(HISS, 0, 6), []),
});

/** A steady hum for an object, which repeats without a seam. */
const LOOP = object({
  id: localName,
  seconds: whole(3, 12),
  notes: list(note, 1, 6),
});

export const SOUNDS = object({
  voices: withDefault(list(VOICE, 0, 40), []),
  loops: withDefault(list(LOOP, 0, 8), []),
});

export type VoiceData = Infer<typeof VOICE>;
export type LoopData = Infer<typeof LOOP>;
export type SoundsData = Infer<typeof SOUNDS>;
