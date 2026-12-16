import type { CSSProperties } from 'react';
import { useSoundStore } from '@/systems/audio/soundStore';

/** Sets how loud the game is. The setting is remembered between visits. */
export function SoundControl() {
  const { volume, muted, setVolume, toggleMuted } = useSoundStore();
  const shown = muted ? 0 : Math.round(volume * 100);
  return (
    <div className="sound">
      <label htmlFor="volume">Sound</label>
      <input
        id="volume"
        type="range"
        min={0}
        max={100}
        step={5}
        value={shown}
        style={{ '--filled': `${shown}%` } as CSSProperties}
        onChange={(event) => setVolume(Number(event.target.value) / 100)}
      />
      <button type="button" className="quiet" onClick={toggleMuted}>
        {muted ? 'Turn on' : 'Turn off'}
      </button>
    </div>
  );
}
