import { create } from 'zustand';
import { clamp } from '@/lib/math';
import type { Music } from './music';
import { soundEngine } from './soundEngine';

export interface Song {
  title: string;
  url: string;
}

interface RadioState {
  songs: readonly Song[];
  /** Which song is on, or would be. */
  index: number;
  playing: boolean;
  /** From 0 to 1. The game's own volume applies as well. */
  volume: number;
  /** In seconds. The duration is 0 until it is known. */
  elapsed: number;
  duration: number;
  failed: boolean;
}

/** What the radio shows. Change it only through the functions below. */
export const useRadioStore = create<RadioState>(() => ({
  songs: [], index: 0, playing: false, volume: 0.7, elapsed: 0, duration: 0, failed: false,
}));

const { getState: get, setState: set } = useRadioStore;

let music: Music | null = null;
let spot: readonly [number, number, number] = [0, 0, 0];

/** The music needs sound to be allowed, so it is set up when first played. */
function ready(): Music | null {
  if (music) return music;
  soundEngine.wake();
  music = soundEngine.openMusic(spot, {
    onTime: (elapsed, duration) => set({ elapsed, duration }),
    onEnded: () => change(1, true),
    onStopped: () => set({ playing: false }),
    onFailed: () => set({ playing: false, failed: true }),
  });
  const { songs, index, volume } = get();
  music?.setVolume(volume);
  music?.load(songs[index].url);
  return music;
}

function change(step: number, play: boolean): void {
  const { songs, index } = get();
  if (songs.length === 0) return;
  set({ index: (index + step + songs.length) % songs.length, elapsed: 0, duration: 0, failed: false });
  music?.load(songs[get().index].url);
  if (play) playRadio();
}

export function playRadio(): void {
  const { songs, index, failed } = get();
  if (songs.length === 0) return;
  const player = ready();
  if (!player) {
    set({ failed: true });
    return;
  }
  // After a failure the file has to be asked for again.
  if (failed) player.load(songs[index].url);
  set({ playing: true, failed: false });
  player.play();
}

export function pauseRadio(): void {
  set({ playing: false });
  music?.pause();
}

export const toggleRadio = () => (get().playing ? pauseRadio() : playRadio());

/** Moves on or back, and around at either end. A paused radio stays paused. */
export const changeSong = (step: 1 | -1) => change(step, get().playing);

export function seekSong(seconds: number): void {
  const { duration } = get();
  if (!music || duration === 0) return;
  const elapsed = clamp(seconds, 0, duration);
  set({ elapsed });
  music.seek(elapsed);
}

export function setRadioVolume(volume: number): void {
  set({ volume: clamp(volume, 0, 1) });
  music?.setVolume(get().volume);
}

/** Stands a radio in the world. Returns a function that switches it off and takes it away. */
export function installRadio(songs: readonly Song[], position: readonly [number, number, number]): () => void {
  spot = position;
  set(({ index }) => ({ songs, index: index < songs.length ? index : 0 }));
  return () => {
    soundEngine.closeMusic();
    music = null;
    set({ songs: [], playing: false, elapsed: 0, duration: 0, failed: false });
  };
}
