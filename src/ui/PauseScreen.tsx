import { useEffect, useRef } from 'react';
import { captureMouse } from '@/systems/session/pointerLock';
import { ControlsList } from './ControlsList';
import { ModsButton } from './mods/ModsButton';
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
        <div className="screen-actions">
          <button ref={resume} type="button" className="action" onClick={captureMouse}>
            Keep exploring
          </button>
          <ModsButton />
        </div>
      </section>
    </div>
  );
}
