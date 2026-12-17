import { lazy, Suspense, type ComponentType } from 'react';
import { ArrivalCaption } from '@/ui/ArrivalCaption';
import { BagPanel } from '@/ui/BagPanel';
import { Hud } from '@/ui/Hud';
import { InspectionPanel } from '@/ui/InspectionPanel';
import { JournalPanel } from '@/ui/JournalPanel';
import { PauseScreen } from '@/ui/PauseScreen';
import { TitleScreen } from '@/ui/TitleScreen';
import { TravelPanel } from '@/ui/TravelPanel';
import { useSessionStore } from '@/systems/session/sessionStore';

const GameCanvas = lazy<ComponentType>(() =>
  import('./GameCanvas').catch(() => {
    useSessionStore.getState().setStartFailed(true);
    return { default: () => null };
  }),
);

export function App() {
  const phase = useSessionStore((state) => state.phase);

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
      <InspectionPanel />
      <JournalPanel />
      <BagPanel />
      <TravelPanel />
    </>
  );
}
