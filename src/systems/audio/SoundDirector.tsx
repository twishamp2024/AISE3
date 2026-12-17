import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Vector3 } from 'three';
import { PLAYER } from '@/config/player';
import { clamp, lerp } from '@/lib/math';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { input } from '@/systems/input/inputManager';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { isUsing, useBagStore } from '@/systems/inventory/bagStore';
import { useJournalStore } from '@/systems/journal/journalStore';
import { usePhotoStore } from '@/systems/photography/photoStore';
import { playerState } from '@/systems/player/playerState';
import { pullAt } from '@/systems/portals/journey';
import { travelState } from '@/systems/portals/travelState';
import { useTravelStore } from '@/systems/portals/travelStore';
import { useSessionStore } from '@/systems/session/sessionStore';
import { surfaceAt } from './footing';
import { soundEngine } from './soundEngine';
import { soundSources } from './soundSources';
import { gainFor, useSoundStore } from './soundStore';

/** Sound is only allowed after one of these. */
const GESTURES = ['pointerup', 'click', 'keydown'] as const;

const EAR_HEIGHT = 1.6;
/** Landing from less than this speed makes no more noise than a step. */
const SOFT_LANDING = 3;

/** Hears the game's state and plays it. Nothing else depends on this. */
export function SoundDirector() {
  const feet = useMemo(() => ({ falls: 0, airborne: false, fall: 0 }), []);
  const ear = useMemo(() => ({ position: new Vector3(), forward: new Vector3() }), []);

  useEffect(() => {
    const wake = () => soundEngine.wake();
    const onVisibility = () => (document.hidden ? soundEngine.sleep() : soundEngine.wake());
    const begin = () => {
      wake();
      document.addEventListener('visibilitychange', onVisibility);
    };
    GESTURES.forEach((name) => window.addEventListener(name, begin, { capture: true }));

    soundEngine.setVolume(gainFor(useSoundStore.getState()));
    soundEngine.setPlace(usePlaceStore.getState().definition?.soundscape ?? null);
    soundEngine.setPaused(useSessionStore.getState().phase === 'paused');
    const unsubscribe = [
      useSoundStore.subscribe((state) => soundEngine.setVolume(gainFor(state))),
      usePlaceStore.subscribe(({ definition }) => soundEngine.setPlace(definition?.soundscape ?? null)),
      useSessionStore.subscribe(({ phase }) => soundEngine.setPaused(phase === 'paused')),
      useInteractionStore.subscribe(({ inspection }, before) => {
        if ((inspection === null) !== (before.inspection === null)) soundEngine.play('page');
      }),
      useJournalStore.subscribe(({ isOpen }, before) => {
        if (isOpen !== before.isOpen) soundEngine.play('page');
      }),
      useBagStore.subscribe(({ isOpen }, before) => {
        if (isOpen !== before.isOpen) soundEngine.play('page');
      }),
      usePhotoStore.subscribe(({ latest }, before) => {
        if (latest && latest !== before.latest) soundEngine.play('shutter');
      }),
      useTravelStore.subscribe(({ phase, selected }, before) => {
        const opened = phase === 'choosing' && before.phase === 'idle';
        const chose = phase === 'choosing' && before.phase === 'choosing' && selected !== before.selected;
        if (opened) soundEngine.play('hologram');
        else if (chose) soundEngine.play(76);
      }),
    ];

    return () => {
      GESTURES.forEach((name) => window.removeEventListener(name, begin, { capture: true }));
      document.removeEventListener('visibilitychange', onVisibility);
      unsubscribe.forEach((stop) => stop());
      soundEngine.close();
    };
  }, []);

  useFrame(({ camera }) => {
    if (input.consumePress('toggleSound')) useSoundStore.getState().toggleMuted();

    const { phase } = useTravelStore.getState();
    const { elapsed, cover } = travelState;
    soundEngine.setVortex(
      phase === 'departing' ? pullAt(elapsed) : phase === 'crossing' ? 1 : phase === 'arriving' ? cover : 0,
    );
    soundEngine.setHeard(phase !== 'departing' && phase !== 'crossing');

    // The explorer does the listening, facing whichever way the camera looks.
    ear.position.copy(playerState.position).setY(playerState.position.y + EAR_HEIGHT);
    camera.getWorldDirection(ear.forward);
    soundEngine.listen(ear.position, ear.forward);
    soundEngine.update(playerState.shelter, soundSources, ear.position);
    walk();
  });

  function walk(): void {
    const { footfalls, grounded, speed, verticalSpeed, shelter } = playerState;
    const stepped = footfalls !== feet.falls;
    feet.falls = footfalls;
    // Every other step, so running stays gentle on the ears.
    if (stepped && footfalls % 2 === 0 && isUsing('bells')) soundEngine.play('bells');

    if (!grounded) {
      feet.airborne = true;
      feet.fall = Math.max(feet.fall, -verticalSpeed);
      return;
    }
    const impact = feet.airborne ? feet.fall : 0;
    feet.airborne = false;
    feet.fall = 0;
    if (!stepped && impact < SOFT_LANDING) return;

    const { definition } = usePlaceStore.getState();
    if (!definition) return;
    const { soundscape: { footing }, portals, waterLevel } = definition;
    const { x, y, z } = playerState.position;
    const surface = surfaceAt({ footing, portals, waterLevel }, x, y, z, shelter);
    const pace = clamp((speed - PLAYER.walkSpeed) / (PLAYER.runSpeed - PLAYER.walkSpeed), 0, 1);
    soundEngine.step(surface, impact >= SOFT_LANDING ? 0.4 : lerp(0.2, 0.3, pace), shelter);
  }

  return null;
}
