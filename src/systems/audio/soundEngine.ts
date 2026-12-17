import { createRandom } from '@/art/random';
import { lerp } from '@/lib/math';
import type { Surface } from './footing';
import { makeLoop } from './loops';
import { createMixer, OPEN_AIR, type Mixer } from './mixer';
import { Music, type MusicEvents } from './music';
import type { SoundSourceState } from './soundSources';
import { loops, voices } from './sounds';
import { Soundscape, type SoundscapeSpec } from './soundscape';
import { playFootstep, playVoice } from './voices';

/** A registered voice to play once. A number is a note, played on a glass chime. */
export type Cue = string | number;

interface PlayingSource {
  gain: GainNode;
  panner: PannerNode;
  node: AudioBufferSourceNode;
  /** When to let it go, once it has fallen silent. */
  endsAt: number | null;
}

const CUE_LEVEL = 0.16;
const NOTE_LEVEL = 0.12;

/** Indoors, the world outside is quieter and loses its high notes. */
const INDOORS = { level: 0.5, tone: 700 };
/** `shelter` at which a place counts as fully indoors. */
const FULL_SHELTER = 0.5;

/**
 * Turns the state of the game into sound. Browsers only allow sound after a
 * click or key press, so everything before `wake` is silently ignored.
 */
export class SoundEngine {
  private context: AudioContext | null = null;
  private mixer: Mixer | null = null;
  private soundscape: Soundscape | null = null;
  private spec: SoundscapeSpec | null = null;
  private heard = false;
  private readonly loops = new Map<string, AudioBuffer>();
  private readonly sources = new Map<SoundSourceState, PlayingSource>();
  private music: Music | null = null;
  private vortex: { gain: GainNode; tone: BiquadFilterNode } | null = null;
  private readonly targets = new WeakMap<AudioParam, number>();
  private volume = 1;
  private foot = 1;

  /** Call from a click or key press. Safe to call again. */
  wake(): void {
    if (!this.context) {
      if (typeof AudioContext === 'undefined') return;
      this.context = new AudioContext({ latencyHint: 'balanced' });
      this.mixer = createMixer(this.context);
      this.mixer.volume.gain.value = 0;
      this.setVolume(this.volume);
      this.startSoundscape();
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => {});
    this.music?.release();
  }

  get awake(): boolean {
    return this.context?.state === 'running';
  }

  /** Saves power while the page is hidden. */
  sleep(): void {
    this.music?.hold();
    if (this.context?.state === 'running') void this.context.suspend().catch(() => {});
  }

  close(): void {
    this.closeMusic();
    void this.context?.close().catch(() => {});
    this.context = this.mixer = this.soundscape = this.vortex = null;
    this.sources.clear();
    this.loops.clear();
  }

  setVolume(volume: number): void {
    this.volume = volume;
    this.ease(this.mixer?.volume.gain, volume, 0.12);
  }

  setPaused(paused: boolean): void {
    this.ease(this.mixer?.presence.gain, paused ? 0.4 : 1, 0.35);
  }

  setPlace(spec: SoundscapeSpec | null): void {
    if (spec === this.spec) return;
    this.spec = spec;
    this.soundscape?.stop(0.8);
    this.soundscape = null;
    this.startSoundscape();
  }

  /** Somewhere to play recordings, which take turns. Null if there is no sound yet. */
  openMusic(position: readonly [number, number, number], events: MusicEvents): Music | null {
    if (!this.context || !this.mixer) return null;
    this.closeMusic();
    this.music = new Music(this.context, this.mixer.nearby, position, events);
    return this.music;
  }

  closeMusic(): void {
    this.music?.close();
    this.music = null;
  }

  /** Fades the current place in or out, for example during a journey. */
  setHeard(heard: boolean): void {
    if (heard === this.heard) return;
    this.heard = heard;
    this.soundscape?.fadeTo(heard ? 1 : 0, heard ? 3 : 1.2);
  }

  play(cue: Cue, echo = 0.25): void {
    if (!this.mixer || !this.awake) return;
    const voice = typeof cue === 'number' ? 'chime' : cue;
    if (!voices.has(voice)) return;
    playVoice(this.mixer, this.mixer.nearby, voice, {
      at: this.mixer.context.currentTime + 0.01,
      level: typeof cue === 'number' ? NOTE_LEVEL : (voices.get(voice).level ?? CUE_LEVEL),
      note: typeof cue === 'number' ? cue : undefined,
      echo, random: Math.random,
    });
  }

  step(surface: Surface, strength: number, shelter: number): void {
    if (!this.mixer || !this.awake) return;
    this.foot = -this.foot;
    playFootstep(this.mixer, this.mixer.nearby, surface, {
      at: this.mixer.context.currentTime + 0.005,
      level: strength * (0.85 + Math.random() * 0.15),
      pan: this.foot * 0.09,
      echo: lerp(0.04, 0.32, Math.min(1, shelter / FULL_SHELTER)),
      random: Math.random,
    });
  }

  /** Call every frame. */
  update(shelter: number, sources: Iterable<SoundSourceState>, listener: { x: number; y: number; z: number }): void {
    if (!this.mixer || !this.awake) return;
    const inside = Math.min(1, shelter / FULL_SHELTER);
    for (const { tone, level } of this.mixer.walls) {
      this.ease(level.gain, lerp(1, INDOORS.level, inside), 0.3);
      this.ease(tone.frequency, OPEN_AIR * (INDOORS.tone / OPEN_AIR) ** inside, 0.3);
    }
    if (this.heard) this.soundscape?.update(inside > 0.5);
    this.updateSources(sources, listener);
  }

  /** Points the ears the same way as the camera. */
  listen(position: { x: number; y: number; z: number }, forward: { x: number; y: number; z: number }): void {
    if (!this.context || !this.awake) return;
    const { listener } = this.context;
    if (!('positionX' in listener)) {
      // Firefox has only the older form.
      const older = listener as unknown as {
        setPosition: (x: number, y: number, z: number) => void;
        setOrientation: (...values: number[]) => void;
      };
      older.setPosition(position.x, position.y, position.z);
      older.setOrientation(forward.x, forward.y, forward.z, 0, 1, 0);
      return;
    }
    this.ease(listener.positionX, position.x, 0.02);
    this.ease(listener.positionY, position.y, 0.02);
    this.ease(listener.positionZ, position.z, 0.02);
    this.ease(listener.forwardX, forward.x, 0.02);
    this.ease(listener.forwardY, forward.y, 0.02);
    this.ease(listener.forwardZ, forward.z, 0.02);
  }

  /** The rush of a journey, from 0 to 1. */
  setVortex(strength: number): void {
    if (!this.mixer || !this.awake || (strength === 0 && !this.vortex)) return;
    if (!loops.has('vortex')) return;
    if (!this.vortex) {
      const { context, nearby } = this.mixer;
      const gain = new GainNode(context, { gain: 0 });
      const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 200, Q: 0.6 });
      const node = new AudioBufferSourceNode(context, { buffer: this.loopFor('vortex'), loop: true });
      node.connect(tone).connect(gain).connect(nearby.dry);
      node.start();
      this.vortex = { gain, tone };
    }
    this.ease(this.vortex.gain.gain, strength * 0.22, 0.12);
    this.ease(this.vortex.tone.frequency, 200 * 12 ** strength, 0.15);
  }

  private startSoundscape(): void {
    if (!this.mixer || !this.spec) return;
    this.soundscape = new Soundscape(this.mixer, this.spec);
    if (this.heard) this.soundscape.fadeTo(1, 3);
  }

  /** Most values are the same from one frame to the next, so those are skipped. */
  private ease(param: AudioParam | undefined, target: number, time: number): void {
    if (!param || !this.context || this.targets.get(param) === target) return;
    this.targets.set(param, target);
    param.setTargetAtTime(target, this.context.currentTime, time);
  }

  private loopFor(name: string): AudioBuffer {
    const { context } = this.mixer!;
    let buffer = this.loops.get(name);
    if (!buffer) {
      const samples = makeLoop(name, context.sampleRate, createRandom(name.length * 31));
      buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.copyToChannel(samples, 0);
      this.loops.set(name, buffer);
    }
    return buffer;
  }

  private updateSources(wanted: Iterable<SoundSourceState>, ear: { x: number; y: number; z: number }): void {
    const { context } = this.mixer!;
    const now = context.currentTime;
    const present = new Set<SoundSourceState>();
    for (const source of wanted) {
      present.add(source);
      const { x, y, z } = source.position;
      // A little beyond its reach, so walking past the edge does not flicker.
      const near = Math.hypot(x - ear.x, y - ear.y, z - ear.z) < source.reach * 1.1;
      const on = source.active && near && loops.has(source.loop);
      const playing = this.sources.get(source);
      if (on && !playing) this.sources.set(source, this.startSource(source));
      else if (on && playing?.endsAt) this.raise(playing, source);
      else if (!on && playing && !playing.endsAt) this.lower(playing, source);
    }
    for (const [source, playing] of this.sources) {
      if (!present.has(source) && !playing.endsAt) this.lower(playing, source);
      if (playing.endsAt && now > playing.endsAt) {
        playing.node.stop();
        playing.gain.disconnect();
        playing.panner.disconnect();
        this.sources.delete(source);
      }
    }
  }

  private startSource(source: SoundSourceState): PlayingSource {
    const { context, nearby } = this.mixer!;
    const node = new AudioBufferSourceNode(context, {
      buffer: this.loopFor(source.loop), loop: true, playbackRate: source.windsUp ? 0.45 : 1,
    });
    const gain = new GainNode(context, { gain: 0 });
    const panner = new PannerNode(context, {
      panningModel: 'equalpower', distanceModel: 'linear', refDistance: 1.5, maxDistance: source.reach, rolloffFactor: 1,
      positionX: source.position.x, positionY: source.position.y, positionZ: source.position.z,
    });
    node.connect(gain).connect(panner).connect(nearby.dry);
    // Starting part-way through keeps two of the same from sounding in step.
    node.start(0, Math.random() * node.buffer!.duration);
    const playing: PlayingSource = { gain, panner, node, endsAt: null };
    this.raise(playing, source);
    return playing;
  }

  private raise(playing: PlayingSource, { level, ease, windsUp }: SoundSourceState): void {
    playing.endsAt = null;
    this.ease(playing.gain.gain, level, ease / 3);
    if (windsUp) this.ease(playing.node.playbackRate, 1, ease / 2);
  }

  private lower(playing: PlayingSource, { ease, windsUp }: SoundSourceState): void {
    playing.endsAt = this.mixer!.context.currentTime + ease * 2.5;
    this.ease(playing.gain.gain, 0, ease / 3);
    if (windsUp) this.ease(playing.node.playbackRate, 0.45, ease / 2);
  }
}

export const soundEngine = new SoundEngine();

/** Plays a short sound once, for something the explorer just did. */
export const playCue = (cue: Cue) => soundEngine.play(cue);
