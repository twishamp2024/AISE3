import { create } from 'zustand';
import { clamp } from '@/lib/math';

const STORAGE_KEY = 'the-infinite-elsewhere.sound';

export interface SoundSettings {
  /** From 0 to 1, as shown on the slider. */
  volume: number;
  muted: boolean;
}

const DEFAULTS: SoundSettings = { volume: 0.8, muted: false };

/** Checks stored settings before trusting them. */
export function parseSettings(stored: string | null): SoundSettings {
  if (!stored) return DEFAULTS;
  try {
    const { volume, muted } = JSON.parse(stored) as Partial<Record<keyof SoundSettings, unknown>>;
    return {
      volume: Number.isFinite(volume) ? clamp(volume as number, 0, 1) : DEFAULTS.volume,
      muted: muted === true,
    };
  } catch {
    return DEFAULTS;
  }
}

/** Storage can be switched off in the browser. Settings then last for the visit. */
function restore(): SoundSettings {
  try {
    return parseSettings(globalThis.localStorage?.getItem(STORAGE_KEY) ?? null);
  } catch {
    return DEFAULTS;
  }
}

interface SoundState extends SoundSettings {
  setVolume: (volume: number) => void;
  toggleMuted: () => void;
}

/** Kept apart from saved games, so it applies before one loads. */
export const useSoundStore = create<SoundState>((set) => ({
  ...restore(),
  // Moving the slider is a clear sign that someone wants to hear something.
  setVolume: (volume) => set({ volume: clamp(volume, 0, 1), muted: false }),
  toggleMuted: () => set(({ muted }) => ({ muted: !muted })),
}));

useSoundStore.subscribe(({ volume, muted }) => {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify({ volume, muted }));
  } catch {
    // Nothing to do: the settings still apply for this visit.
  }
});

/** Ears hear loudness in steps of ratio, so an even slider needs a curve. */
export const gainFor = ({ volume, muted }: SoundSettings) => (muted ? 0 : volume ** 2);
