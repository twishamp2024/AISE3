import { HOME, placeInfo } from '@/systems/dimensions/catalogue';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { beginJourney } from '@/systems/portals/travel';
import { useTravelStore } from '@/systems/portals/travelStore';
import { closePanel } from '@/systems/session/panels';

/** Sits below the hologram: says what is selected, and confirms it. */
export function TravelPanel() {
  const phase = useTravelStore((state) => state.phase);
  const portal = useTravelStore((state) => state.portal);
  const selected = useTravelStore((state) => state.selected);
  const failed = useTravelStore((state) => state.failed);
  const visited = usePlaceStore((state) => state.visited);
  if (phase !== 'choosing' || !portal) return null;

  const inNexus = portal.place === HOME;
  const destination = selected && placeInfo(selected);
  return (
    <section className="travel" role="dialog" aria-label="Choose a destination">
      <div className="travel-detail" aria-live="polite">
        {destination ? (
          <>
            <h2>{destination.name}</h2>
            <p>{destination.description}</p>
            {failed ? (
              <p className="travel-note">
                This world did not load. Check your connection, then travel again.
              </p>
            ) : (
              !visited.includes(selected) && <p className="travel-note">You have not been here yet.</p>
            )}
          </>
        ) : (
          <p>Choose one of the worlds above.</p>
        )}
      </div>
      <div className="travel-actions">
        <button type="button" className="action" disabled={!destination} onClick={beginJourney}>
          {destination ? 'Travel here' : 'Choose a world'}
        </button>
        {!inNexus && (
          <button
            type="button"
            className="quiet"
            aria-pressed={selected === HOME}
            onClick={() => useTravelStore.getState().select(HOME)}
          >
            Return to the Nexus
          </button>
        )}
        <button type="button" className="quiet" onClick={closePanel}>
          Stay here
        </button>
      </div>
    </section>
  );
}
