import { captureMouse } from '@/systems/session/pointerLock';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { useSessionStore } from '@/systems/session/sessionStore';
import { ControlsList } from './ControlsList';
import { GuideLink } from './GuideLink';

export function TitleScreen() {
  const ready = usePlaceStore((state) => state.ready);
  const returning = useSessionStore((state) => state.returning);
  const failed = useSessionStore((state) => state.startFailed);
  return (
    <main className={ready ? 'title' : 'title title--loading'}>
      <h1>
        The
        <br />
        Infinite
        <br />
        Elsewhere
      </h1>
      <p>A quiet place to wander. Nothing here is in a hurry.</p>
      {failed ? (
        <p role="alert">The game did not load. Check your connection, then reload the page.</p>
      ) : (
        <div className="main-actions">
          <button type="button" className="action" disabled={!ready} onClick={captureMouse}>
            {!ready ? 'Loading your world' : returning ? 'Continue exploring' : 'Start exploring'}
          </button>
          <GuideLink />
        </div>
      )}
      <ControlsList />
      <p className="needs-keyboard">You need a keyboard and mouse to play.</p>
    </main>
  );
}
