import { placeInfo } from '@/systems/dimensions/catalogue';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { useSessionStore } from '@/systems/session/sessionStore';
import { useTravelStore } from '@/systems/portals/travelStore';
import { useVehicleStore } from '@/systems/vehicles/vehicleStore';

/** Names the place for a few seconds after the explorer steps into it. */
export function ArrivalCaption() {
  const place = usePlaceStore((state) => state.current);
  const exploring = useSessionStore((state) => state.phase === 'exploring');
  const settled = useTravelStore(({ phase }) => phase === 'idle' || phase === 'arriving');
  const selected = useTravelStore((state) => state.selected);
  // Named once the doors open, not while the place changes behind them.
  const riding = useVehicleStore((state) => state.ride !== null);
  if (!place || !exploring || !settled || riding) return null;
  if (selected && selected !== place) return null;
  return (
    <p key={place} className="arrival">
      {placeInfo(place).name}
    </p>
  );
}
