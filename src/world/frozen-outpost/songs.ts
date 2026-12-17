import type { Song } from '@/systems/audio/radio';

/** Every recording in `songs/`, as an address. Nothing is downloaded until it is played. */
const FILES = import.meta.glob<string>('/songs/*.{mp3,m4a,ogg,wav}', { query: '?url', import: 'default', eager: true });

/** Makes a title from a file name: "song1.mp3" becomes "Song 1". */
export function titleOf(path: string): string {
  const name = path.slice(path.lastIndexOf('/') + 1).replace(/\.[^.]+$/, '');
  const spaced = name.replace(/_+/g, ' ').replace(/(\p{L})(\d+)$/u, '$1 $2').replace(/\s+/g, ' ').trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** In the order a person would count them, so that 10 comes after 9. */
export const songsFrom = (files: Record<string, string>): Song[] =>
  Object.entries(files)
    .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
    .map(([path, url]) => ({ title: titleOf(path), url }));

export const SONGS = songsFrom(FILES);
