import type { Bus } from './mixer';

export interface MusicEvents {
  onTime: (elapsed: number, duration: number) => void;
  onEnded: () => void;
  /** Something other than the game stopped it, such as a media key. */
  onStopped: () => void;
  onFailed: () => void;
}

/** Full volume for a recording. They are mastered far louder than the sounds made in code. */
const MUSIC_LEVEL = 0.5;
const REACH = { full: 2.5, silent: 16 };

/**
 * Streams recordings, one at a time, from a spot in the world. There is a single
 * media element, so two can never overlap, and no file is held in memory whole.
 */
export class Music {
  private readonly element = new Audio();
  private readonly source: MediaElementAudioSourceNode;
  private readonly gain: GainNode;
  private readonly panner: PannerNode;
  private readonly events: MusicEvents;
  private held = false;
  private closed = false;

  constructor(context: AudioContext, bus: Bus, [x, y, z]: readonly [number, number, number], events: MusicEvents) {
    const { element } = this;
    this.events = events;
    element.preload = 'metadata';
    this.source = new MediaElementAudioSourceNode(context, { mediaElement: element });
    this.gain = new GainNode(context, { gain: 0 });
    this.panner = new PannerNode(context, {
      panningModel: 'equalpower', distanceModel: 'linear', rolloffFactor: 1,
      refDistance: REACH.full, maxDistance: REACH.silent, positionX: x, positionY: y, positionZ: z,
    });
    this.source.connect(this.gain).connect(this.panner).connect(bus.dry);

    const report = () => {
      if (!this.closed) events.onTime(element.currentTime, Number.isFinite(element.duration) ? element.duration : 0);
    };
    for (const name of ['timeupdate', 'durationchange', 'seeked']) element.addEventListener(name, report);
    element.addEventListener('ended', () => !this.closed && events.onEnded());
    element.addEventListener('error', () => !this.closed && events.onFailed());
    // Also sent on the way to the next song, when it is already playing again.
    element.addEventListener('pause', () => {
      if (!this.closed && !this.held && element.paused && !element.ended) events.onStopped();
    });
  }

  load(url: string): void {
    this.held = false;
    this.element.src = url;
  }

  play(): void {
    this.held = false;
    this.element.play().catch((error: unknown) => {
      // Moving on before a song has started is not a failure.
      const interrupted = error instanceof DOMException && error.name === 'AbortError';
      if (!interrupted && !this.closed) this.events.onFailed();
    });
  }

  pause(): void {
    this.held = false;
    this.element.pause();
  }

  seek(seconds: number): void {
    this.element.currentTime = seconds;
  }

  /** From 0 to 1, on top of the game's own volume. */
  setVolume(volume: number): void {
    this.gain.gain.setTargetAtTime(volume ** 2 * MUSIC_LEVEL, this.gain.context.currentTime, 0.04);
  }

  /** Stops while the page is hidden, and carries on from there with `release`. */
  hold(): void {
    if (this.element.paused) return;
    this.held = true;
    this.element.pause();
  }

  release(): void {
    if (this.held) this.play();
  }

  close(): void {
    this.closed = true;
    this.element.pause();
    this.element.removeAttribute('src');
    this.element.load();
    [this.source, this.gain, this.panner].forEach((node) => node.disconnect());
  }
}
