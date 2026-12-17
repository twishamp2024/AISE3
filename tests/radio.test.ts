import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Music, MusicEvents } from '@/systems/audio/music';
import {
  changeSong, installRadio, pauseRadio, playRadio, seekSong, setRadioVolume, toggleRadio, useRadioStore,
} from '@/systems/audio/radio';
import { soundEngine } from '@/systems/audio/soundEngine';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { isPanelOpen } from '@/systems/session/control';
import { SONGS, songsFrom, titleOf } from '@/world/frozen-outpost/songs';

describe('the songs', () => {
  it('are the five recordings in the project', () => {
    expect(SONGS.map(({ title }) => title)).toEqual(['Song 1', 'Song 2', 'Song 3', 'Song 4', 'Song 5']);
    expect(new Set(SONGS.map(({ url }) => url)).size).toBe(5);
    for (let number = 1; number <= 5; number++) expect(existsSync(`songs/song${number}.mp3`)).toBe(true);
  });

  it('take their titles from the file names', () => {
    expect(titleOf('/songs/song1.mp3')).toBe('Song 1');
    expect(titleOf('/songs/snow_on_the_line.ogg')).toBe('Snow on the line');
    expect(titleOf('/songs/Dr. Frost 2.mp3')).toBe('Dr. Frost 2');
  });

  it('are in counting order', () => {
    const songs = songsFrom({ '/songs/song10.mp3': 'c', '/songs/song2.mp3': 'b', '/songs/song1.mp3': 'a' });
    expect(songs.map(({ url }) => url)).toEqual(['a', 'b', 'c']);
  });
});

describe('the radio', () => {
  const songs = ['one', 'two', 'three'].map((title) => ({ title, url: `${title}.mp3` }));
  const player = { load: vi.fn(), play: vi.fn(), pause: vi.fn(), seek: vi.fn(), setVolume: vi.fn() };
  let events: MusicEvents;
  let open: ReturnType<typeof vi.spyOn>;
  let remove: () => void;
  const state = () => useRadioStore.getState();

  beforeEach(() => {
    vi.restoreAllMocks();
    Object.values(player).forEach((method) => method.mockReset());
    useRadioStore.setState({ index: 0, volume: 0.7 });
    open = vi.spyOn(soundEngine, 'openMusic').mockImplementation((_, heard) => {
      events = heard;
      return player as unknown as Music;
    });
    remove = installRadio(songs, [1, 2, 3]);
    return () => remove();
  });

  it('asks for nothing until it is played', () => {
    changeSong(1);
    expect(open).not.toHaveBeenCalled();
    playRadio();
    expect(open).toHaveBeenCalledWith([1, 2, 3], expect.anything());
    expect(player.load).toHaveBeenCalledExactlyOnceWith('two.mp3');
    expect(state().playing).toBe(true);
  });

  it('has one player, however often it is used', () => {
    for (let i = 0; i < 6; i++) toggleRadio();
    changeSong(1);
    playRadio();
    expect(open).toHaveBeenCalledOnce();
  });

  it('pauses and carries on without starting the song again', () => {
    playRadio();
    events.onTime(42, 170);
    pauseRadio();
    playRadio();
    expect(player.load).toHaveBeenCalledOnce();
    expect(player.pause).toHaveBeenCalledOnce();
    expect(player.play).toHaveBeenCalledTimes(2);
    expect(state()).toMatchObject({ playing: true, elapsed: 42, duration: 170 });
  });

  it('goes around at either end, and starts each song from the beginning', () => {
    playRadio();
    events.onTime(42, 170);
    changeSong(-1);
    expect(state()).toMatchObject({ index: 2, elapsed: 0, duration: 0, playing: true });
    changeSong(1);
    expect(state().index).toBe(0);
    expect(player.load.mock.calls.flat()).toEqual(['one.mp3', 'three.mp3', 'one.mp3']);
  });

  it('stays paused when the song is changed while paused', () => {
    playRadio();
    pauseRadio();
    player.play.mockClear();
    changeSong(1);
    expect(state()).toMatchObject({ index: 1, playing: false });
    expect(player.play).not.toHaveBeenCalled();
  });

  it('plays the songs one after another', () => {
    playRadio();
    const heard = [state().index];
    for (let i = 0; i < 3; i++) {
      events.onEnded();
      heard.push(state().index);
    }
    expect(heard).toEqual([0, 1, 2, 0]);
    expect(state().playing).toBe(true);
  });

  it('keeps the volume and the position within range', () => {
    seekSong(10);
    expect(player.seek).not.toHaveBeenCalled();
    playRadio();
    expect(player.setVolume).toHaveBeenCalledWith(0.7);
    setRadioVolume(1.4);
    expect(player.setVolume).toHaveBeenLastCalledWith(1);
    events.onTime(0, 170);
    seekSong(999);
    expect(player.seek).toHaveBeenLastCalledWith(170);
  });

  it('says when a song will not play, and can try again', () => {
    playRadio();
    events.onFailed();
    expect(state()).toMatchObject({ playing: false, failed: true });
    playRadio();
    expect(player.load).toHaveBeenCalledTimes(2);
    expect(state()).toMatchObject({ playing: true, failed: false });
  });

  it('copes with a browser that has no sound', () => {
    open.mockReturnValue(null);
    playRadio();
    expect(state()).toMatchObject({ playing: false, failed: true });
  });

  it('falls silent when its place is left', () => {
    const close = vi.spyOn(soundEngine, 'closeMusic');
    playRadio();
    remove();
    expect(close).toHaveBeenCalledOnce();
    expect(state()).toMatchObject({ songs: [], playing: false });
    playRadio();
    expect(state().playing).toBe(false);
  });
});

describe('the controls of an object', () => {
  const Controls = () => null;

  it('free the mouse, and take turns with descriptions', () => {
    const { openControls, openInspection, close } = useInteractionStore.getState();
    openControls(Controls);
    expect(isPanelOpen()).toBe(true);
    openInspection({ title: 'The radio', text: [] });
    expect(useInteractionStore.getState().controls).toBeNull();
    openControls(Controls);
    expect(useInteractionStore.getState().inspection).toBeNull();
    close();
    expect(isPanelOpen()).toBe(false);
  });
});
