import { useRapier, type RapierContext } from '@react-three/rapier';
import { useEffect, useRef, type RefObject } from 'react';
import { PLAYER } from '@/config/player';

export type KinematicCharacterController = ReturnType<
  RapierContext['world']['createCharacterController']
>;

/**
 * How level the surface underfoot is after the last movement: 1 is flat, 0 is
 * a wall. Where several surfaces meet, the most level one counts.
 */
export function groundLevelness(controller: KinematicCharacterController): number {
  let levelness = 0;
  for (let index = 0; index < controller.numComputedCollisions(); index++) {
    const collision = controller.computedCollision(index);
    if (collision) levelness = Math.max(levelness, Math.abs(collision.normal1.y));
  }
  return levelness;
}

/** Creates Rapier's character controller and frees its WASM memory on unmount. */
export function useCharacterController(): RefObject<KinematicCharacterController | null> {
  const { world } = useRapier();
  const ref = useRef<KinematicCharacterController | null>(null);

  useEffect(() => {
    const controller = world.createCharacterController(PLAYER.skin);
    controller.setSlideEnabled(true);
    controller.setMaxSlopeClimbAngle(PLAYER.maxClimbAngle);
    controller.setMinSlopeSlideAngle(PLAYER.minSlideAngle);
    controller.enableAutostep(PLAYER.stepHeight, PLAYER.stepMinWidth, false);
    controller.enableSnapToGround(PLAYER.snapToGround);
    ref.current = controller;
    return () => {
      ref.current = null;
      world.removeCharacterController(controller);
    };
  }, [world]);

  return ref;
}
