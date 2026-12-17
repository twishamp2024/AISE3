import { useCameraStore } from '@/systems/camera/cameraStore';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { useBagStore } from '@/systems/inventory/bagStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import { useTravelStore } from '@/systems/portals/travelStore';
import { usePhotoStore } from '@/systems/photography/photoStore';
import { useSessionStore } from '@/systems/session/sessionStore';
import { Compass } from './Compass';
import { Viewfinder } from './Viewfinder';

/** Kept almost empty on purpose, so the world has the screen to itself. */
export function Hud() {
  const focus = useInteractionStore((state) => state.focus);
  const inspecting = useInteractionStore((state) => state.inspection !== null);
  const writing = useJournalStore((state) => state.isOpen);
  const packing = useBagStore((state) => state.isOpen);
  const firstPerson = useCameraStore((state) => state.perspective === 'first');
  const dragging = useSessionStore((state) => state.lookMode === 'drag');
  const travelling = useTravelStore((state) => state.phase !== 'idle');
  const photographing = usePhotoStore((state) => state.raised);
  if (inspecting || writing || packing || travelling) return null;
  if (photographing) return <Viewfinder dragging={dragging} />;

  return (
    <div className="hud">
      {firstPerson && <span className="reticle" />}
      <Compass />
      <div className="prompt-slot" role="status">
        {focus && (
          <p className="prompt">
            <kbd>E</kbd>
            {focus.prompt}
          </p>
        )}
      </div>
      <p className="reminder">
        {dragging
          ? 'Hold a mouse button to look around. Press F for your camera, J for your journal, B for your bag, Esc to pause.'
          : 'Press V to switch view, F for your camera, J for your journal, B for your bag, Esc to pause.'}
      </p>
    </div>
  );
}
