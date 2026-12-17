import { useEffect } from 'react';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { usePhotoStore } from '@/systems/photography/photoStore';
import { useTravelStore } from '@/systems/portals/travelStore';
import { useMessageStore } from '@/systems/session/messageStore';
import { usePanelStore } from '@/systems/session/panelStore';
import { useSessionStore } from '@/systems/session/sessionStore';
import './modMessage.css';

const SHOWN_MS = 7000;

/** Something a mod has to say, and which mod it is. It waits until nothing else is open. */
export function ModMessage() {
  const message = useMessageStore((state) => state.message);
  const clear = useMessageStore((state) => state.clear);
  const exploring = useSessionStore((state) => state.phase === 'exploring');
  const inspecting = useInteractionStore((state) => state.inspection !== null || state.controls !== null);
  const reading = usePanelStore((state) => state.open !== null);
  const travelling = useTravelStore((state) => state.phase !== 'idle');
  const photographing = usePhotoStore((state) => state.raised);

  const clearView = exploring && !inspecting && !reading && !travelling && !photographing;
  const shown = clearView ? message : null;
  const id = shown?.id;
  useEffect(() => {
    if (id === undefined) return;
    const timer = window.setTimeout(() => clear(id), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [id, clear]);

  return (
    <div className="mod-message-slot" role="status">
      {shown && (
        <p key={id} className="mod-message">
          {shown.text}
          <span>{shown.from}</span>
        </p>
      )}
    </div>
  );
}
