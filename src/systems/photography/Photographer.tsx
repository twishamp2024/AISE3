import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { FrameOrder } from '@/config/frameOrder';
import { cameraState } from '@/systems/camera/cameraState';
import { useCameraStore, type Perspective } from '@/systems/camera/cameraStore';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { input } from '@/systems/input/inputManager';
import { hasControl } from '@/systems/session/control';
import { develop } from './develop';
import { keepPhoto } from './photoLibrary';
import { usePhotoStore } from './photoStore';

/** Handles the explorer's camera: F raises and lowers it, E or a click takes a photo. */
export function Photographer() {
  const state = useMemo(() => ({ before: 'third' as Perspective, developing: false }), []);

  function raise(): void {
    const { perspective, setPerspective } = useCameraStore.getState();
    state.before = perspective;
    setPerspective('first');
    usePhotoStore.getState().setRaised(true);
  }

  function lower(): void {
    useCameraStore.getState().setPerspective(state.before);
    cameraState.lensTarget = 1;
    usePhotoStore.getState().setRaised(false);
  }

  useFrame(({ gl, scene, camera }) => {
    // Input is read even when it is ignored, so it cannot pile up behind a panel.
    const toggle = input.consumePress('photograph');
    const click = input.consumeClick();
    const { raised } = usePhotoStore.getState();

    if (!hasControl()) {
      if (raised) lower();
      return;
    }
    if (!raised) {
      if (toggle) raise();
      return;
    }
    if (toggle || input.consumePress('cancel')) {
      lower();
      return;
    }
    const shutter = input.consumePress('interact') || click;
    const { current } = usePlaceStore.getState();
    if (!shutter || state.developing || !current) return;

    state.developing = true;
    develop(gl, scene, camera)
      .then((picture) => keepPhoto(current, picture))
      .catch((error: unknown) => console.error('The photo could not be taken.', error))
      .finally(() => (state.developing = false));
  }, FrameOrder.photography);

  return null;
}
