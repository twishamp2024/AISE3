import { createRandom, type Random } from '@/art/random';
import type { Surface } from './footing';
import type { Bus, Mixer } from './mixer';
import { pitchOf, pluckedString, type NoiseColor } from './waveforms';

/*
 * Short sounds, each built from a few simple parts. They all start softly:
 * nothing in this game should make anyone jump.
 */

export interface Strike {
  at: number;
  level: number;
  /** -1 is left and 1 is right. */
  pan?: number;
  echo?: number;
  /** For voices that can be tuned. */
  note?: number;
  random: Random;
}

/** No sound reaches full strength faster than this, in seconds. */
export const SOFTEST_START = 0.004;

/** One sound's own level, position and echo. It tidies itself away afterwards. */
class Strip {
  readonly context: BaseAudioContext;
  private readonly input: GainNode;
  private readonly nodes: AudioNode[];
  private playing = 0;
  private readonly mixer: Mixer;

  constructor(mixer: Mixer, bus: Bus, { level, pan = 0, echo = 0 }: Strike) {
    const { context } = mixer;
    this.mixer = mixer;
    this.context = context;
    this.input = new GainNode(context, { gain: level });
    const panner = new StereoPannerNode(context, { pan });
    const send = new GainNode(context, { gain: echo });
    this.input.connect(panner);
    panner.connect(bus.dry);
    panner.connect(send);
    send.connect(bus.echo);
    this.nodes = [this.input, panner, send];
  }

  private play(source: AudioScheduledSourceNode, at: number, until: number, offset = 0): void {
    this.playing++;
    source.onended = () => {
      if (--this.playing === 0) this.nodes.forEach((node) => node.disconnect());
    };
    if (source instanceof AudioBufferSourceNode) source.start(at, offset);
    else source.start(at);
    source.stop(until);
  }

  /** Rises to `peak`, then dies away over `decay` seconds. */
  private shape(at: number, peak: number, attack: number, decay: number): GainNode {
    const gain = new GainNode(this.context, { gain: 0 });
    const top = at + Math.max(attack, SOFTEST_START);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, top);
    gain.gain.setTargetAtTime(0, top, decay / 6.9);
    gain.connect(this.input);
    return gain;
  }

  tone(at: number, options: {
    frequency: number; level?: number; attack?: number; decay: number; type?: OscillatorType;
    /** Slides to this frequency by the end. */
    glide?: number;
    vibrato?: { rate: number; depth: number };
  }): void {
    const { frequency, level = 1, attack = 0.01, decay, type = 'sine', glide, vibrato } = options;
    const until = at + attack + decay;
    const oscillator = new OscillatorNode(this.context, { type, frequency });
    if (glide) {
      oscillator.frequency.setValueAtTime(frequency, at);
      oscillator.frequency.exponentialRampToValueAtTime(glide, until);
    }
    if (vibrato) {
      const wobble = new OscillatorNode(this.context, { frequency: vibrato.rate });
      const depth = new GainNode(this.context, { gain: vibrato.depth });
      wobble.connect(depth).connect(oscillator.frequency);
      this.play(wobble, at, until);
    }
    oscillator.connect(this.shape(at, level, attack, decay));
    this.play(oscillator, at, until);
  }

  hiss(at: number, options: {
    color?: NoiseColor; filter: BiquadFilterType; frequency: number; q?: number; glide?: number;
    level?: number; attack?: number; decay: number; from: number;
  }): void {
    const { color = 'white', filter, frequency, q = 0.7, glide, level = 1, attack = 0.005, decay, from } = options;
    const until = at + attack + decay;
    const buffer = this.mixer.noise[color];
    const source = new AudioBufferSourceNode(this.context, { buffer, loop: true });
    const shape = new BiquadFilterNode(this.context, { type: filter, frequency, Q: q });
    if (glide) {
      shape.frequency.setValueAtTime(frequency, at);
      shape.frequency.exponentialRampToValueAtTime(glide, until);
    }
    source.connect(shape).connect(this.shape(at, level, attack, decay));
    this.play(source, at, until, from * buffer.duration);
  }

  recording(at: number, buffer: AudioBuffer): void {
    const source = new AudioBufferSourceNode(this.context, { buffer });
    const soft = new BiquadFilterNode(this.context, { type: 'lowpass', frequency: 2600, Q: 0.4 });
    source.connect(soft).connect(this.input);
    this.play(source, at, at + buffer.duration);
  }
}

const STRINGS = new WeakMap<BaseAudioContext, Map<number, AudioBuffer>>();

function stringFor(context: BaseAudioContext, note: number): AudioBuffer {
  const made = STRINGS.get(context) ?? new Map<number, AudioBuffer>();
  STRINGS.set(context, made);
  let buffer = made.get(note);
  if (!buffer) {
    const samples = pluckedString(context.sampleRate, pitchOf(note), 3, createRandom(note));
    buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.copyToChannel(samples, 0);
    made.set(note, buffer);
  }
  return buffer;
}

type Play = (strip: Strip, at: number, strike: { note: number; random: Random }) => void;

const between = (random: Random, low: number, high: number) => low + random() * (high - low);

const VOICES = {
  /** Struck glass. */
  chime: (strip, at, { note }) => {
    const frequency = pitchOf(note);
    strip.tone(at, { frequency, decay: 3.6, attack: 0.012 });
    strip.tone(at, { frequency: frequency * 2.01, level: 0.3, decay: 2.2, attack: 0.012 });
    strip.tone(at, { frequency: frequency * 3.02, level: 0.12, decay: 1.1, attack: 0.008 });
  },
  /** A plucked string. */
  pluck: (strip, at, { note }) => strip.recording(at, stringFor(strip.context, note)),
  /** A small bird: a few quick whistles, never quite the same twice. */
  songbird: (strip, at, { random }) => {
    const home = between(random, 2300, 3300);
    let time = at;
    for (let syllable = 2 + Math.floor(random() * 4); syllable > 0; syllable--) {
      const frequency = home * between(random, 0.86, 1.2);
      const decay = between(random, 0.07, 0.17);
      strip.tone(time, { frequency, glide: frequency * between(random, 0.75, 1.3), attack: 0.02, decay });
      time += decay + between(random, 0.03, 0.12);
    }
  },
  /** A larger, slower bird with a low double call. */
  dove: (strip, at, { random }) => {
    const home = between(random, 430, 520);
    [0, 0.42, 0.8].forEach((delay, index) =>
      strip.tone(at + delay, {
        frequency: home * (index === 1 ? 1.14 : 1), glide: home * 0.96, attack: 0.09, decay: 0.42,
        vibrato: { rate: 17, depth: 9 },
      }),
    );
  },
  /** A chorus of insects that swells and stops. */
  insects: (strip, at, { random }) => {
    const pitch = between(random, 4100, 4700);
    for (let pulse = 0; pulse < 14; pulse++) {
      const swell = Math.sin(((pulse + 1) / 15) * Math.PI);
      strip.tone(at + pulse * 0.115, { frequency: pitch, level: swell, attack: 0.02, decay: 0.09 });
      strip.tone(at + pulse * 0.115, { frequency: pitch * 1.013, level: swell * 0.6, attack: 0.03, decay: 0.08 });
    }
  },
  /** Water falling into water. */
  drip: (strip, at, { random }) => {
    const frequency = between(random, 620, 1150);
    strip.tone(at, { frequency, glide: frequency * 1.9, attack: 0.006, decay: 0.13 });
    strip.tone(at + 0.09, { frequency: frequency * 1.3, glide: frequency * 2.2, level: 0.35, decay: 0.1 });
  },
  /** Thick ice settling. The sound bends downwards as it crosses a lake. */
  ice: (strip, at, { random }) => {
    const top = between(random, 900, 1700);
    strip.tone(at, { frequency: top, glide: 150, attack: 0.015, decay: between(random, 0.5, 1) });
    strip.tone(at + 0.05, { frequency: top * 0.66, glide: 110, level: 0.5, attack: 0.03, decay: 0.9 });
  },
  /** Old wood or a hinge, moved a little by the wind. */
  creak: (strip, at, { random }) => {
    const home = between(random, 190, 280);
    strip.tone(at, {
      frequency: home, glide: home * between(random, 1.1, 1.35), type: 'triangle', attack: 0.16, decay: 0.8,
      vibrato: { rate: between(random, 11, 17), depth: 22 },
    });
    strip.tone(at + 0.1, { frequency: home * 2.9, glide: home * 3.3, level: 0.16, attack: 0.2, decay: 0.6 });
  },
  /** Metal ringing somewhere far across the yard. */
  clank: (strip, at, { random }) => {
    const home = between(random, 150, 240);
    [1, 2.32, 3.87, 5.21].forEach((ratio, index) =>
      strip.tone(at, {
        frequency: home * ratio, level: 0.6 / (1 + index), attack: 0.03, decay: 2.6 / (1 + index * 0.6),
      }),
    );
  },
  /** Something large and gentle, calling a long way off. */
  longCall: (strip, at, { note, random }) => {
    const frequency = pitchOf(note);
    const answer = frequency * (random() < 0.5 ? 1.335 : 0.75);
    strip.tone(at, { frequency, glide: answer, attack: 0.7, decay: 2.6, vibrato: { rate: 4.2, depth: 5 } });
    strip.tone(at, { frequency: frequency * 2, glide: answer * 2, level: 0.2, attack: 0.9, decay: 2 });
  },
  /** Bubbles rising through something thick. */
  bubbles: (strip, at, { random }) => {
    let time = at;
    for (let bubble = 3 + Math.floor(random() * 4); bubble > 0; bubble--) {
      const frequency = between(random, 260, 620);
      strip.tone(time, { frequency, glide: frequency * 2.1, attack: 0.02, decay: 0.16, level: between(random, 0.4, 1) });
      time += between(random, 0.07, 0.24);
    }
  },
  /** A lamp or a fire catching light. */
  spark: (strip, at, { random }) => {
    strip.hiss(at, { filter: 'bandpass', frequency: 1800, glide: 500, q: 0.8, attack: 0.05, decay: 0.5, level: 0.9, from: random() });
    strip.hiss(at + 0.05, { color: 'brown', filter: 'lowpass', frequency: 420, attack: 0.14, decay: 0.7, level: 0.9, from: random() });
  },
  /** A flame put out. */
  hush: (strip, at, { random }) =>
    strip.hiss(at, { color: 'pink', filter: 'bandpass', frequency: 2600, glide: 700, attack: 0.03, decay: 0.6, level: 0.8, from: random() }),
  /** A heavy lever finding its place. */
  clunk: (strip, at, { random }) => {
    strip.hiss(at, { filter: 'bandpass', frequency: 1500, q: 2.5, decay: 0.05, level: 0.7, from: random() });
    strip.tone(at + 0.07, { frequency: 150, glide: 80, attack: 0.008, decay: 0.2, level: 0.8 });
    strip.hiss(at + 0.07, { filter: 'bandpass', frequency: 850, q: 3, decay: 0.09, level: 0.8, from: random() });
  },
  /** A wooden door on an old hinge. */
  door: (strip, at, { random }) => {
    strip.tone(at, {
      frequency: 210, glide: 290, type: 'triangle', attack: 0.1, decay: 0.5, level: 0.22, vibrato: { rate: 14, depth: 25 },
    });
    strip.hiss(at + 0.36, { color: 'brown', filter: 'lowpass', frequency: 600, attack: 0.01, decay: 0.24, level: 1, from: random() });
    strip.tone(at + 0.36, { frequency: 120, glide: 75, attack: 0.01, decay: 0.18, level: 0.5 });
  },
  /** Paper turned over. Plays when a description opens or closes. */
  page: (strip, at, { random }) => {
    strip.hiss(at, { filter: 'bandpass', frequency: 2300, glide: 4200, q: 0.9, attack: 0.05, decay: 0.16, level: 0.5, from: random() });
    strip.hiss(at + 0.1, { filter: 'bandpass', frequency: 3600, glide: 1900, q: 0.9, attack: 0.04, decay: 0.2, level: 0.35, from: random() });
  },
  /** One of three small bells on a rope, never quite the same twice. */
  bells: (strip, at, { random }) => {
    const frequency = pitchOf([86, 88, 93][Math.floor(random() * 3)]) * between(random, 0.995, 1.005);
    strip.tone(at, { frequency, decay: 0.9, attack: 0.008, level: 0.7 });
    strip.tone(at, { frequency: frequency * 2.4, decay: 0.35, attack: 0.006, level: 0.18 });
  },
  /** A small camera: the leaf opens, then closes. */
  shutter: (strip, at, { random }) => {
    strip.hiss(at, { filter: 'bandpass', frequency: 2400, q: 1.6, attack: 0.006, decay: 0.05, level: 0.6, from: random() });
    strip.hiss(at + 0.11, { filter: 'bandpass', frequency: 1500, q: 1.6, attack: 0.008, decay: 0.08, level: 0.8, from: random() });
  },
  /** Light taking shape above a portal. */
  hologram: (strip, at) => {
    [69, 76, 83].forEach((note, index) =>
      strip.tone(at + index * 0.09, { frequency: pitchOf(note), level: 0.5, attack: 0.05, decay: 1.1 }),
    );
  },
  /** Every stone in the circle awake at once. */
  bloom: (strip, at) => {
    [50, 57, 62, 65, 69, 74, 77].forEach((note, index) =>
      strip.tone(at + 0.5 + index * 0.16, { frequency: pitchOf(note), level: 0.4, attack: 0.25, decay: 4.5 }),
    );
  },
} satisfies Record<string, Play>;

export type VoiceName = keyof typeof VOICES;

export const VOICE_NAMES = Object.keys(VOICES) as VoiceName[];

export function playVoice(mixer: Mixer, bus: Bus, voice: VoiceName, strike: Strike): void {
  const play: Play = VOICES[voice];
  play(new Strip(mixer, bus, strike), strike.at, { note: strike.note ?? 69, random: strike.random });
}

interface Tread {
  filter: BiquadFilterType;
  frequency: number;
  q?: number;
  decay: number;
  level: number;
  /** The body of the step, from a hollow or solid floor. */
  thud: { frequency: number; level: number };
  /** Loose surfaces shift more than once under a boot. */
  grains?: number;
}

const TREADS: Record<Surface, Tread> = {
  grass: { filter: 'bandpass', frequency: 1500, q: 0.5, decay: 0.14, level: 0.5, thud: { frequency: 85, level: 0.16 }, grains: 2 },
  moss: { filter: 'bandpass', frequency: 750, q: 0.6, decay: 0.15, level: 0.6, thud: { frequency: 78, level: 0.22 } },
  sand: { filter: 'bandpass', frequency: 2400, q: 0.5, decay: 0.2, level: 0.34, thud: { frequency: 75, level: 0.14 }, grains: 2 },
  snow: { filter: 'bandpass', frequency: 1900, q: 1.1, decay: 0.1, level: 0.62, thud: { frequency: 80, level: 0.12 }, grains: 4 },
  gravel: { filter: 'bandpass', frequency: 2900, q: 1, decay: 0.07, level: 0.44, thud: { frequency: 95, level: 0.2 }, grains: 4 },
  ice: { filter: 'bandpass', frequency: 3400, q: 2, decay: 0.06, level: 0.34, thud: { frequency: 190, level: 0.24 } },
  stone: { filter: 'bandpass', frequency: 1700, q: 1.2, decay: 0.07, level: 0.46, thud: { frequency: 130, level: 0.26 } },
  wood: { filter: 'bandpass', frequency: 700, q: 1.4, decay: 0.08, level: 0.5, thud: { frequency: 165, level: 0.5 } },
  water: { filter: 'bandpass', frequency: 900, q: 0.6, decay: 0.34, level: 0.8, thud: { frequency: 110, level: 0.1 }, grains: 3 },
};

export function playFootstep(mixer: Mixer, bus: Bus, surface: Surface, strike: Strike): void {
  const { filter, frequency, q, decay, level, thud, grains = 1 } = TREADS[surface];
  const { at, random } = strike;
  const strip = new Strip(mixer, bus, strike);
  for (let grain = 0; grain < grains; grain++) {
    strip.hiss(at + grain * between(random, 0.018, 0.04), {
      filter, q, decay: decay * between(random, 0.8, 1.25), from: random(),
      frequency: frequency * between(random, 0.85, 1.18),
      level: (level * between(random, 0.7, 1)) / (1 + grain * 0.45),
    });
  }
  strip.tone(at, {
    frequency: thud.frequency * between(random, 0.92, 1.08), glide: thud.frequency * 0.6,
    level: thud.level, attack: 0.006, decay: 0.12,
  });
}
