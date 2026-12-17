import { swells } from '@/systems/audio/loops';
import type { SoundscapeSpec } from '@/systems/audio/soundscape';
import type { LoopRegistration, VoiceRegistration } from '@/systems/audio/sounds';
import { pitchOf } from '@/systems/audio/waveforms';
import type { HeightAt } from '@/world/shared/terrainMesh';
import type { LoopData, VoiceData } from '../formats/sound';
import type { WorldData } from '../formats/world';

/** Pitches above this are hard on the ears, however they were reached. */
const HIGHEST = 9000;

export function voiceFrom(id: string, { level, tones, hisses }: VoiceData): VoiceRegistration {
  // Parts that sound together share the level out, so many are no louder than one.
  const share = 1 / Math.max(1, [...tones, ...hisses].reduce((sum, part) => sum + part.level, 0));
  return {
    id, level,
    play: (strip, at, { note, random }) => {
      for (const { kind, after, attack, decay, level: own, slide, times, note: fixed } of tones) {
        const frequency = Math.min(HIGHEST, pitchOf(fixed ?? note) * times);
        strip.tone(at + after, {
          frequency, type: kind, attack, decay, level: own * share, glide: slide && Math.min(HIGHEST, frequency * slide),
        });
      }
      for (const { noise, filter, pitch, after, attack, decay, level: own, slide } of hisses) {
        strip.hiss(at + after, {
          color: noise, filter, frequency: pitch, attack, decay, level: own * share, from: random(),
          glide: slide && Math.min(HIGHEST, pitch * slide),
        });
      }
    },
  };
}

export const loopFrom = (id: string, { seconds, notes }: LoopData): LoopRegistration => ({
  id, make: (rate) => swells(rate, seconds, notes, (index) => 0.3 / (1 + index * 0.5)),
});

export const soundscapeFrom = (sound: WorldData['sound'], terrain: HeightAt): SoundscapeSpec => ({
  air: sound.air.map(({ pitch, ...layer }) => ({ ...layer, frequency: pitch })),
  pad: { chords: sound.chords, hold: sound.hold, level: sound.chordLevel, brightness: sound.brightness },
  calls: sound.calls,
  footing: { outdoors: sound.ground, raised: { surface: sound.built, terrain } },
});
