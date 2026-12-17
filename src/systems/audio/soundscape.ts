import type { Random } from '@/art/random';
import { clamp } from '@/lib/math';
import type { Footing } from './footing';
import type { Bus, Mixer } from './mixer';
import { playVoice } from './voices';
import { pitchOf, type NoiseColor } from './waveforms';

/** Moving air: a layer of hiss whose strength and tone drift slowly. */
export interface AirLayer {
  noise: NoiseColor;
  filter: BiquadFilterType;
  frequency: number;
  q?: number;
  level: number;
  /** How far it dies down between gusts, from 0 to 1, and how long gusts take. */
  gusts: { depth: number; seconds: number };
}

/** Very slow chords, each melting into the next. */
export interface Pad {
  chords: readonly (readonly number[])[];
  /** Seconds between chords. */
  hold: number;
  level: number;
  /** Lower is softer and darker, in hertz. */
  brightness: number;
}

/** A short sound heard now and then. */
export interface Call {
  /** The id of a registered voice. */
  voice: string;
  /** Shortest and longest wait, in seconds. */
  every: readonly [number, number];
  level: number;
  echo?: number;
  /** One is picked at random each time. */
  notes?: readonly number[];
  /** Heard in only one of these. Heard in both if left out. */
  where?: 'outdoors' | 'indoors';
}

/** How a place sounds. Every `src/world/<place>/soundscape.ts` exports one. */
export interface SoundscapeSpec {
  air: readonly AirLayer[];
  pad: Pad;
  calls: readonly Call[];
  footing: Footing;
}

/** Sounds are handed to the browser this long before they are due. */
const LOOK_AHEAD = 0.4;

/** Plays one place's atmosphere until it is stopped. */
export class Soundscape {
  private readonly mixer: Mixer;
  private readonly spec: SoundscapeSpec;
  private readonly random: Random;
  private readonly bus: { dry: GainNode; echo: GainNode };
  private readonly steady: AudioScheduledSourceNode[] = [];
  private readonly due: number[];
  private nextChord: number;
  private chord = 0;

  constructor(mixer: Mixer, spec: SoundscapeSpec, random: Random = Math.random) {
    const { context, ambience } = mixer;
    this.mixer = mixer;
    this.spec = spec;
    this.random = random;
    this.bus = { dry: new GainNode(context, { gain: 0 }), echo: new GainNode(context, { gain: 0 }) };
    this.bus.dry.connect(ambience.dry);
    this.bus.echo.connect(ambience.echo);

    const now = context.currentTime;
    this.nextChord = now + 0.1;
    // The first few calls come sooner, so a place never seems empty on arrival.
    this.due = spec.calls.map(({ every: [, longest] }) => now + 1 + random() * longest * 0.6);
    spec.air.forEach((layer) => this.blow(layer));
  }

  fadeTo(level: number, seconds: number): void {
    const now = this.mixer.context.currentTime;
    for (const { gain } of [this.bus.dry, this.bus.echo]) {
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(level, now, seconds / 3);
    }
  }

  /** Schedules whatever is due soon. Call often. */
  update(indoors: boolean, now = this.mixer.context.currentTime): void {
    const horizon = now + LOOK_AHEAD;
    if (this.nextChord < horizon) {
      this.playChord(Math.max(this.nextChord, now));
      this.nextChord = Math.max(this.nextChord, now) + this.spec.pad.hold;
    }
    this.spec.calls.forEach((call, index) => {
      if (this.due[index] >= horizon) return;
      // After a long pause, carry on from now rather than playing it all at once.
      const at = Math.max(this.due[index], now);
      const [shortest, longest] = call.every;
      this.due[index] = at + shortest + this.random() * (longest - shortest);
      if (call.where && (call.where === 'indoors') !== indoors) return;
      this.playCall(call, at);
    });
  }

  stop(seconds: number): void {
    this.fadeTo(0, seconds);
    const end = this.mixer.context.currentTime + seconds * 2;
    const [first] = this.steady;
    if (first) first.onended = () => [this.bus.dry, this.bus.echo].forEach((node) => node.disconnect());
    this.steady.forEach((source) => source.stop(end));
  }

  private playCall({ voice, level, echo = 0.3, notes, where }: Call, at: number): void {
    const { random } = this;
    // Sounds made indoors are close by, so the walls do not muffle them.
    const bus: Bus = where === 'indoors' ? this.mixer.nearby : this.bus;
    playVoice(this.mixer, bus, voice, {
      at, echo, random,
      level: level * (0.55 + random() * 0.45),
      pan: (random() * 2 - 1) * 0.8,
      note: notes?.[Math.floor(random() * notes.length)],
    });
  }

  private playChord(at: number): void {
    const { context } = this.mixer;
    const { chords, hold, level, brightness } = this.spec.pad;
    const notes = chords[this.chord++ % chords.length];
    const end = at + hold * 1.7;
    const soft = new BiquadFilterNode(context, { type: 'lowpass', frequency: brightness, Q: 0.4 });
    const swell = new GainNode(context, { gain: 0 });
    swell.gain.setValueAtTime(0, at);
    swell.gain.linearRampToValueAtTime(level / notes.length, at + hold * 0.7);
    swell.gain.setValueAtTime(level / notes.length, at + hold);
    swell.gain.linearRampToValueAtTime(0, end);
    soft.connect(swell);
    swell.connect(this.bus.dry);
    swell.connect(this.bus.echo);

    notes.forEach((note, index) =>
      [-1, 1].forEach((side) => {
        const pan = new StereoPannerNode(context, { pan: side * (0.2 + index * 0.15) });
        const oscillator = new OscillatorNode(context, {
          type: 'triangle', frequency: pitchOf(note), detune: side * (3 + index),
        });
        oscillator.connect(pan).connect(soft);
        oscillator.start(at);
        oscillator.stop(end);
        if (index === 0 && side === 1) oscillator.onended = () => swell.disconnect();
      }),
    );
  }

  private blow({ noise, filter, frequency, q = 0.5, level, gusts }: AirLayer): void {
    const { context } = this.mixer;
    const source = new AudioBufferSourceNode(context, { buffer: this.mixer.noise[noise], loop: true });
    const tone = new BiquadFilterNode(context, { type: filter, frequency, Q: q });
    const strength = new GainNode(context, { gain: level * (1 - gusts.depth / 2) });
    source.connect(tone).connect(strength).connect(this.bus.dry);
    source.start(0, this.random() * this.mixer.noise[noise].duration);
    this.steady.push(source);

    // Two drifts that never line up keep the wind from sounding repeated.
    const depth = clamp(gusts.depth, 0, 1);
    [1, 1.73].forEach((ratio, index) => {
      const drift = new OscillatorNode(context, { frequency: ratio / gusts.seconds });
      const share = index ? 0.2 : 0.3;
      drift.connect(new GainNode(context, { gain: level * depth * share })).connect(strength.gain);
      drift.connect(new GainNode(context, { gain: frequency * depth * share })).connect(tone.frequency);
      drift.start();
      this.steady.push(drift);
    });
  }
}
