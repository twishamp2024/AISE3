import { useEffect, useRef } from 'react';
import { captureMouse } from '@/systems/session/pointerLock';
import { ControlsList } from './ControlsList';
import { SoundControl } from './SoundControl';

export function PauseScreen() {
  const resume = useRef<HTMLButtonElement>(null);
  useEffect(() => resume.current?.focus(), []);

  return (
    <div className="veil">
      <section className="panel" role="dialog" aria-modal="true" aria-labelledby="pause-heading">
        <h2 id="pause-heading">Paused</h2>
        <ControlsList />
        <SoundControl />
        <button ref={resume} type="button" className="action" onClick={captureMouse}>
          Keep exploring
        </button>
      </section>
    </div>
  );
}
