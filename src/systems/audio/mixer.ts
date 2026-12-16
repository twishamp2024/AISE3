import { createRandom } from '@/art/random';
import { echoTail, noise, seamless, type NoiseColor } from './waveforms';

/** Somewhere to send a sound, with or without an echo. */
export interface Bus {
  dry: AudioNode;
  echo: AudioNode;
}

/**
 * The path from every sound to the speakers. It takes any audio context, so
 * the same mix can be played live or measured offline.
 */
export interface Mixer {
  context: BaseAudioContext;
  noise: Record<NoiseColor, AudioBuffer>;
  /** Wind, music and distant life. Muffled when the explorer is indoors. */
  ambience: Bus;
  /** Footsteps and nearby objects, heard clearly everywhere. */
  nearby: Bus;
  /** The walls between the explorer and `ambience`, for its sound and its echo. */
  walls: readonly { tone: BiquadFilterNode; level: GainNode }[];
  /** Dips while the game is paused. */
  presence: GainNode;
  volume: GainNode;
}

export const OPEN_AIR = 18_000;

const NOISE_SECONDS = 9;
const ECHO_SECONDS = 3.2;

function stereo(context: BaseAudioContext, make: (seed: number) => Float32Array<ArrayBuffer>, seed: number) {
  const channels = [make(seed), make(seed + 1)];
  const buffer = context.createBuffer(2, channels[0].length, context.sampleRate);
  channels.forEach((samples, channel) => buffer.copyToChannel(samples, channel));
  return buffer;
}

export function createMixer(context: BaseAudioContext): Mixer {
  const rate = context.sampleRate;
  const gain = (value: number, ...outputs: AudioNode[]) => {
    const node = new GainNode(context, { gain: value });
    outputs.forEach((output) => node.connect(output));
    return node;
  };
  const hiss = (color: NoiseColor, seed: number) =>
    stereo(context, (s) => seamless(noise(color, rate * NOISE_SECONDS, createRandom(s)), rate), seed);

  const volume = gain(1, context.destination);
  // Catches anything louder than intended, so no sound can ever startle.
  const limiter = new DynamicsCompressorNode(context, {
    threshold: -14, knee: 8, ratio: 14, attack: 0.004, release: 0.3,
  });
  limiter.connect(volume);
  const presence = gain(1, limiter);

  const echo = new ConvolverNode(context, {
    buffer: stereo(context, (seed) => echoTail(rate, ECHO_SECONDS, createRandom(seed)), 90),
  });
  echo.connect(gain(0.9, presence));

  const wall = (output: AudioNode) => {
    const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: OPEN_AIR, Q: 0.3 });
    const level = gain(1, output);
    tone.connect(level);
    return { tone, level };
  };
  const walls = [wall(presence), wall(echo)];

  return {
    context,
    noise: { white: hiss('white', 70), pink: hiss('pink', 72), brown: hiss('brown', 74) },
    ambience: { dry: walls[0].tone, echo: walls[1].tone },
    nearby: { dry: presence, echo },
    walls, presence, volume,
  };
}
