import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { useRadioStore } from '@/systems/audio/radio';
import { soundEngine } from '@/systems/audio/soundEngine';
import { soundSources } from '@/systems/audio/soundSources';
import { useSoundStore } from '@/systems/audio/soundStore';
import { cameraState } from '@/systems/camera/cameraState';
import { useCameraStore } from '@/systems/camera/cameraStore';
import { interactionTargets } from '@/systems/interaction/interactionRegistry';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { useBagStore } from '@/systems/inventory/bagStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import type { PlaceId } from '@/systems/dimensions/catalogue';
import { loadPlace } from '@/systems/dimensions/loadPlace';
import type { Pose } from '@/systems/dimensions/place';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { travelState } from '@/systems/portals/travelState';
import { useTravelStore } from '@/systems/portals/travelStore';
import { usePhotoStore } from '@/systems/photography/photoStore';
import { playerState } from '@/systems/player/playerState';
import { restState } from '@/systems/resting/restState';
import { useSessionStore } from '@/systems/session/sessionStore';
import { useVehicleStore, vehicleState } from '@/systems/vehicles/vehicleStore';
import { beginRest } from '@/systems/resting/rester';

/** Development only: exposes live state as `window.elsewhere` for testing. */
export function DevProbe() {
  const { gl, camera, scene } = useThree();
  useEffect(() => {
    const probe = {
      gl, camera, scene, playerState, cameraState, interactionTargets,
      useCameraStore, useInteractionStore, useSessionStore, usePlaceStore, useTravelStore, useJournalStore, travelState,
      soundEngine, soundSources, useSoundStore, usePhotoStore, useBagStore, useRadioStore, restState,
      beginRest, useVehicleStore, vehicleState,
      /** The factory's controls, loaded on demand so they stay out of the main bundle. */
      factory: () => import('@/world/iron-district/transport/devAccess'),
      /** Puts the explorer somewhere at once, by way of the Nexus so the place is built afresh. */
      visit: async (id: PlaceId, position: [number, number, number], heading = 0) => {
        const enter = async (place: PlaceId, pose: Pose) => {
          const definition = await loadPlace(place);
          // Never underground: rise to the ground if the given height is below it.
          const [x, y, z] = pose.position;
          const ground = definition.height?.(x, z) ?? y;
          usePlaceStore.getState().enter(place, definition, { by: 'passage', pose: { ...pose, position: [x, Math.max(y, ground + 0.6), z] } });
        };
        await enter('nexus', { position: [0, 1, 5], heading: 0 });
        await new Promise((resolve) => setTimeout(resolve, 1000));
        await enter(id, { position, heading });
      },
    };
    Object.assign(window, { elsewhere: probe });
  }, [gl, camera, scene]);
  return null;
}
