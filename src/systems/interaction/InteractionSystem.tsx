import { useFrame } from '@react-three/fiber';
import { useRapier } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import { OctahedronGeometry, type Mesh } from 'three';
import { glowMaterial } from '@/art/materials';
import { useDisposable } from '@/art/useDisposable';
import { CAMERA } from '@/config/camera';
import { QueryGroup } from '@/config/collisionGroups';
import { FrameOrder } from '@/config/frameOrder';
import { viewDirection } from '@/systems/camera/cameraMath';
import { cameraState } from '@/systems/camera/cameraState';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { gameEvents } from '@/systems/extensions/events';
import { input } from '@/systems/input/inputManager';
import { usePhotoStore } from '@/systems/photography/photoStore';
import { playerState } from '@/systems/player/playerState';
import { isSeated, standUp } from '@/systems/resting/rester';
import { restState } from '@/systems/resting/restState';
import { canLook, hasControl, isPanelOpen } from '@/systems/session/control';
import { closePanel, openPanel } from '@/systems/session/panels';
import { panels, usePanelStore } from '@/systems/session/panelStore';
import { releaseMouse } from '@/systems/session/pointerLock';
import { useSessionStore } from '@/systems/session/sessionStore';
import { chooseFocus } from './focus';
import { interactionTargets, type InteractionTarget } from './interactionRegistry';
import { useInteractionStore, type Focus } from './interactionStore';

const RESTING = 'resting';

/** Tracks what the explorer is facing, and handles E, Escape and the keys of panels. */
export function InteractionSystem() {
  const { world, rapier } = useRapier();
  const ray = useMemo(
    () => new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }),
    [rapier],
  );
  const marker = useRef<Mesh>(null);
  const markerGeometry = useDisposable(() => new OctahedronGeometry(0.09).scale(1, 1.6, 1));

  useFrame(({ clock }) => {
    const target = update();
    if (!marker.current) return;
    marker.current.visible = target !== null;
    if (target) {
      const time = clock.elapsedTime;
      marker.current.position.copy(target.point);
      marker.current.position.y += target.markerOffset + Math.sin(time * 2.4) * 0.05;
      marker.current.rotation.y = time * 1.2;
    }
  }, FrameOrder.interaction);

  function update(): InteractionTarget | null {
    const { focus, setFocus } = useInteractionStore.getState();
    const session = useSessionStore.getState();
    const interact = input.consumePress('interact');
    const cancel = input.consumePress('cancel');
    // Every key is read, so that none is left to act later.
    const [asked] = panels.all().filter(({ key }) => input.consumeKey(key.code));

    if (isPanelOpen()) {
      // The hologram needs a deliberate choice, so E only closes plain panels.
      const { inspection, controls } = useInteractionStore.getState();
      const reading = inspection !== null || controls !== null;
      const again = asked !== undefined && asked.id === usePanelStore.getState().open;
      if (cancel || (interact && reading) || again) closePanel();
      return null;
    }
    // With the pointer locked the browser handles Escape by releasing it.
    if (cancel && session.lookMode === 'drag' && canLook()) {
      session.setPhase('paused');
      return null;
    }
    const { run } = restState;
    if (!hasControl() && !(run && canLook())) {
      if (focus) setFocus(null);
      return null;
    }

    if (asked) {
      openPanel(asked.id);
      return null;
    }
    // Somebody sitting down can read, and reach only what the seat offers, or getting up.
    if (run) {
      const held = run.rest.held?.() ?? false;
      const use = isSeated() && !held ? (run.rest.use?.() ?? null) : null;
      const offered: Focus | null =
        held || run.phase !== 'settling'
          ? null
          : use
            ? { id: use.id, prompt: use.prompt, also: { key: 'Space', prompt: run.rest.leave } }
            : { id: RESTING, prompt: run.rest.leave };
      if (offered?.id !== focus?.id || offered?.prompt !== focus?.prompt) setFocus(offered);
      if (interact && use) {
        use.onUse();
        if (isPanelOpen()) releaseMouse();
      } else if (interact) standUp();
      return null;
    }
    // Through the camera, E takes a photo instead.
    if (usePhotoStore.getState().raised) {
      if (focus) setFocus(null);
      return null;
    }

    const target = findTarget(focus?.id ?? null);
    if (target?.id !== focus?.id || target?.prompt !== focus?.prompt) {
      setFocus(target && { id: target.id, prompt: target.prompt });
    }
    if (target && interact) {
      target.onInteract();
      const { current } = usePlaceStore.getState();
      if (current) gameEvents.emit('object:used', { id: target.id, place: current });
      if (isPanelOpen()) releaseMouse();
    }
    return target;
  }

  function findTarget(currentId: string | null): InteractionTarget | null {
    const feet = playerState.position;
    const eye = { x: feet.x, y: feet.y + CAMERA.anchorHeight, z: feet.z };
    const direction = viewDirection(cameraState.yaw, cameraState.pitch);
    return chooseFocus(
      interactionTargets.values(),
      { feet, eye, direction },
      currentId,
      ({ point, bodyRadius }) => {
        const distance = Math.hypot(point.x - eye.x, point.y - eye.y, point.z - eye.z);
        const reach = distance - bodyRadius;
        if (reach <= 0) return true;
        ray.origin = eye;
        ray.dir = {
          x: (point.x - eye.x) / distance,
          y: (point.y - eye.y) / distance,
          z: (point.z - eye.z) / distance,
        };
        return world.castRay(ray, reach, true, undefined, QueryGroup.lineOfSight) === null;
      },
    );
  }

  return (
    <mesh ref={marker} geometry={markerGeometry} material={glowMaterial} visible={false} />
  );
}
