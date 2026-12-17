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
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { travelState } from '@/systems/portals/travelState';
import { useTravelStore } from '@/systems/portals/travelStore';
import { usePhotoStore } from '@/systems/photography/photoStore';
import { playerState } from '@/systems/player/playerState';
import { restState } from '@/systems/resting/restState';
import { useSessionStore } from '@/systems/session/sessionStore';

/** Development only: exposes live state as `window.elsewhere` for testing. */
export function DevProbe() {
  const { gl, camera, scene } = useThree();
  useEffect(() => {
    const probe = {
      gl, camera, scene, playerState, cameraState, interactionTargets,
      useCameraStore, useInteractionStore, useSessionStore, usePlaceStore, useTravelStore, useJournalStore, travelState,
      soundEngine, soundSources, useSoundStore, usePhotoStore, useBagStore, useRadioStore, restState,
    };
    Object.assign(window, { elsewhere: probe });
  }, [gl, camera, scene]);
  return null;
}
