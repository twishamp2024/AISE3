import { captureMouse } from '@/systems/session/pointerLock';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { useSessionStore } from '@/systems/session/sessionStore';
import { ControlsList } from './ControlsList';
import { ModsButton } from './mods/ModsButton';

const STOPPED = {
  download: 'The game did not load. Check your connection, then reload the page.',
  crash: 'Something broke, and the game had to stop. Your progress is saved, except perhaps the last few seconds. Reload the page to carry on. If you have mods, the game leaves them out that once.',
} as const;

export function TitleScreen() {
  const ready = usePlaceStore((state) => state.ready);
  const returning = useSessionStore((state) => state.returning);
  const stopped = useSessionStore((state) => state.stopped);
  const modsPaused = useSessionStore((state) => state.modsPaused);
  return (
    <main className={ready && !stopped ? 'title' : 'title title--loading'}>
      <h1>
        The
        <br />
        Infinite
        <br />
        Elsewhere
      </h1>
      <p>A quiet place to wander. Nothing here is in a hurry.</p>
      {stopped && <p role="alert">{STOPPED[stopped]}</p>}
      {modsPaused && !stopped && (
        <p role="status">
          The game stopped suddenly last time, so your mods were left out. To use them again, select Mods, then Restart
          the game.
        </p>
      )}
      <div className="screen-actions">
        {stopped ? (
          <button type="button" className="action" onClick={() => window.location.reload()}>
            Reload the page
          </button>
        ) : (
          <button type="button" className="action" disabled={!ready} onClick={captureMouse}>
            {!ready ? 'Loading your world' : returning ? 'Continue exploring' : 'Start exploring'}
          </button>
        )}
        <ModsButton />
      </div>
      <ControlsList />
      <p className="needs-keyboard">You need a keyboard and mouse to play.</p>
    </main>
  );
}
