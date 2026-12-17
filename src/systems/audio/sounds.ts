import { Registry, type Registrable } from '@/systems/extensions/registry';
import type { MakeLoop } from './loops';
import type { PlayVoice } from './voices';

/** A short sound. It must start softly: nothing here should make anyone jump. */
export interface VoiceRegistration extends Registrable {
  play: PlayVoice;
  /** How loud it is when played by itself, from 0 to 1. Soundscapes choose their own. */
  level?: number;
}

/** A steady sound that repeats without a seam, for an object such as a fire. */
export interface LoopRegistration extends Registrable {
  make: MakeLoop;
}

export const voices = new Registry<VoiceRegistration>('voice');
export const loops = new Registry<LoopRegistration>('loop');
