import { lazy, Suspense, type ComponentType } from 'react';
import { ModScreen } from '@/ui/mods/ModScreen';
import { ArrivalCaption } from '@/ui/ArrivalCaption';
import { Hud } from '@/ui/Hud';
import { InspectionPanel } from '@/ui/InspectionPanel';
import { ModMessage } from '@/ui/ModMessage';
import { PauseScreen } from '@/ui/PauseScreen';
import { RideStatus } from '@/ui/RideStatus';
import { TitleScreen } from '@/ui/TitleScreen';
import { TravelPanel } from '@/ui/TravelPanel';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { panels, usePanelStore } from '@/systems/session/panelStore';
import { useSessionStore } from '@/systems/session/sessionStore';
import { WorldBoundary } from './WorldBoundary';

const GameCanvas = lazy<ComponentType>(() =>
  import('./GameCanvas').catch(() => {
    useSessionStore.getState().setStopped('download');
    return { default: () => null };
  }),
);

export function App() {
  const phase = useSessionStore((state) => state.phase);
  const open = usePanelStore((state) => state.open);
  const Controls = useInteractionStore((state) => state.controls);
  const Panel = open !== null && panels.has(open) && panels.get(open).Panel;

  return (
    <>
      <div className="world">
        <WorldBoundary>
          <Suspense fallback={null}>
            <GameCanvas />
          </Suspense>
        </WorldBoundary>
      </div>
      {phase === 'title' && <TitleScreen />}
      {phase === 'paused' && <PauseScreen />}
      {phase === 'exploring' && <Hud />}
      <ArrivalCaption />
      {phase === 'exploring' && <RideStatus />}
      <ModMessage />
      <InspectionPanel />
      {Controls && <Controls />}
      {Panel && <Panel />}
      <TravelPanel />
      <ModScreen />
    </>
  );
}
