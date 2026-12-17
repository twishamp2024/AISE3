import { lazy, Suspense, type ComponentType } from 'react';
import { useSessionStore } from '@/systems/session/sessionStore';

const close = () => useSessionStore.getState().setManagingMods(false);

function Unavailable() {
  return (
    <div className="veil">
      <section className="panel" role="alertdialog" aria-label="Mods">
        <p>The Mod Manager did not load. Check your connection, then reload the page.</p>
        <button type="button" className="action" onClick={close}>Close</button>
      </section>
    </div>
  );
}

// Most people never open it, so nobody downloads it until they do.
const ModManager = lazy<ComponentType<{ onClose: () => void }>>(() =>
  import('./ModManager').catch(() => ({ default: Unavailable })),
);

export function ModScreen() {
  const open = useSessionStore((state) => state.managingMods);
  return open && (
    <Suspense fallback={null}>
      <ModManager onClose={close} />
    </Suspense>
  );
}
