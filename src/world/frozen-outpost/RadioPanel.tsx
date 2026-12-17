import { useEffect, useRef, type CSSProperties } from 'react';
import { changeSong, pauseRadio, seekSong, setRadioVolume, toggleRadio, useRadioStore } from '@/systems/audio/radio';
import { useSoundStore } from '@/systems/audio/soundStore';
import { inspect } from '@/systems/interaction/inspect';
import type { Inspection } from '@/systems/interaction/interactionStore';
import { closePanel } from '@/systems/session/panels';
import './cabin.css';

const WEATHER: Inspection = {
  title: 'The radio',
  text: [
    'Soft static. Then, a long way off, somebody reading out the weather: light rain over the ruins, clear skies on the frontier, two moons tonight.',
    'They finish the way they must finish every night. “And at the outpost, snow. Sleep well, whoever is there.”',
  ],
};

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const filled = (share: number) => ({ '--filled': `${share * 100}%` }) as CSSProperties;

/** Cut from straight edges, like everything else here. */
const SHAPES = {
  play: 'M6 3 21 12 6 21Z',
  pause: 'M5 4H10V20H5ZM14 4H19V20H14Z',
  next: 'M4 4 15 12 4 20ZM16 4H20V20H16Z',
  previous: 'M20 4 9 12 20 20ZM4 4H8V20H4Z',
} as const;

const Shape = ({ name }: { name: keyof typeof SHAPES }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={SHAPES[name]} />
  </svg>
);

/** The front of the radio: a dial, three knobs and the volume. */
export function RadioPanel() {
  const { songs, index, playing, volume, elapsed, duration, failed } = useRadioStore();
  const muted = useSoundStore((state) => state.muted || state.volume === 0);
  const play = useRef<HTMLButtonElement>(null);
  useEffect(() => play.current?.focus(), []);

  const listenToWeather = () => {
    // It has one speaker.
    pauseRadio();
    inspect('frozen-outpost.radio', WEATHER);
  };

  const silent = songs.length === 0;
  const status = failed ? 'This song did not load. Press play to try again.' : muted ? 'The game’s sound is off. Press M to turn it on.' : null;
  return (
    <section className="cabin-panel radio" role="dialog" aria-labelledby="radio-heading">
      <h2 id="radio-heading">The radio</h2>
      <div className="radio-dial">
        <p className="radio-title" aria-live="polite">{silent ? 'Nothing but static' : songs[index].title}</p>
        {!silent && <p>{index + 1} of {songs.length}</p>}
        {status && <p className="radio-status" role="status">{status}</p>}
      </div>
      <div className="sound">
        <label htmlFor="radio-position">{clock(elapsed)}</label>
        <input
          id="radio-position"
          type="range"
          aria-label="Position in the song"
          aria-valuetext={`${clock(elapsed)} of ${clock(duration)}`}
          min={0}
          max={Math.max(1, Math.floor(duration))}
          step={1}
          value={Math.floor(elapsed)}
          disabled={duration === 0}
          style={filled(duration > 0 ? elapsed / duration : 0)}
          onChange={(event) => seekSong(Number(event.target.value))}
        />
        <span>{duration > 0 ? clock(duration) : '–:––'}</span>
      </div>
      <div className="radio-knobs">
        <button type="button" aria-label="Previous song" disabled={silent} onClick={() => changeSong(-1)}>
          <Shape name="previous" />
        </button>
        <button ref={play} type="button" className="radio-play" aria-label={playing ? 'Pause' : 'Play'} disabled={silent} onClick={toggleRadio}>
          <Shape name={playing ? 'pause' : 'play'} />
        </button>
        <button type="button" aria-label="Next song" disabled={silent} onClick={() => changeSong(1)}>
          <Shape name="next" />
        </button>
      </div>
      <div className="sound">
        <label htmlFor="radio-volume">Volume</label>
        <input
          id="radio-volume"
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(volume * 100)}
          style={filled(volume)}
          onChange={(event) => setRadioVolume(Number(event.target.value) / 100)}
        />
        <span>{Math.round(volume * 100)}</span>
      </div>
      <div className="radio-actions">
        <button type="button" className="quiet" onClick={listenToWeather}>
          Listen to the weather
        </button>
        <button type="button" className="quiet" onClick={closePanel}>
          Step away <kbd>E</kbd>
        </button>
      </div>
    </section>
  );
}
