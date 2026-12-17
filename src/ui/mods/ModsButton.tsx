import { useSessionStore } from '@/systems/session/sessionStore';

/** Opens the Mod Manager. It also says if any mod did not start. */
export function ModsButton() {
  const failed = useSessionStore((state) => state.modsFailed);
  return (
    <button type="button" className="quiet" onClick={() => useSessionStore.getState().setManagingMods(true)}>
      Mods{failed > 0 && ` (${failed} did not start)`}
    </button>
  );
}
