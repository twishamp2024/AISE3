import { lazy, Suspense, type ComponentType } from 'react';
import { ArrivalCaption } from '@/ui/ArrivalCaption';
import { Hud } from '@/ui/Hud';
import { InspectionPanel } from '@/ui/InspectionPanel';
import { ModMessage } from '@/ui/ModMessage';
import { PauseScreen } from '@/ui/PauseScreen';
import { TitleScreen } from '@/ui/TitleScreen';
import { TravelPanel } from '@/ui/TravelPanel';
import { panels, usePanelStore } from '@/systems/session/panelStore';
import { useSessionStore } from '@/systems/session/sessionStore';

const GameCanvas = lazy<ComponentType>(() =>
  import('./GameCanvas').catch(() => {
    useSessionStore.getState().setStartFailed(true);
    return { default: () => null };
  }),
);

export function App() {
  const phase = useSessionStore((state) => state.phase);
  const open = usePanelStore((state) => state.open);
  const Panel = open !== null && panels.has(open) && panels.get(open).Panel;

  return (
    <>
      <div className="world">
        <Suspense fallback={null}>
          <GameCanvas />
        </Suspense>
      </div>
      {phase === 'title' && <TitleScreen />}
      {phase === 'paused' && <PauseScreen />}
      {phase === 'exploring' && <Hud />}
      <ArrivalCaption />
      <ModMessage />
      <InspectionPanel />
      {Panel && <Panel />}
      <TravelPanel />
    </>
  );
}
