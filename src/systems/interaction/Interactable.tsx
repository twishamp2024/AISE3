import { useEffect, useRef, type ReactNode } from 'react';
import { Vector3, type Group } from 'three';
import { playCue, type Cue } from '@/systems/audio/soundEngine';
import { interactionTargets, type InteractionTarget } from './interactionRegistry';

interface InteractableProps {
  /** Stable and unique, such as "glade.telescope". Saved progress will use it. */
  id: string;
  prompt: string;
  onInteract: () => void;
  /** Played when the object is used. */
  sound?: Cue;
  position?: readonly [number, number, number];
  rotation?: number;
  /** Where to look, relative to this object. */
  focusOffset?: readonly [number, number, number];
  reach?: number;
  bodyRadius?: number;
  markerOffset?: number;
  children: ReactNode;
}

/** Wrap any object in this to let the explorer use it with E. */
export function Interactable({
  id,
  prompt,
  onInteract,
  sound,
  position = [0, 0, 0],
  rotation = 0,
  focusOffset = [0, 1, 0],
  reach = 2.6,
  bodyRadius = 0.7,
  markerOffset = 0.55,
  children,
}: InteractableProps) {
  const group = useRef<Group>(null);
  const target = useRef<InteractionTarget | null>(null);
  const [offsetX, offsetY, offsetZ] = focusOffset;

  useEffect(() => {
    if (!group.current) return;
    group.current.updateWorldMatrix(true, false);
    const point = group.current.localToWorld(new Vector3(offsetX, offsetY, offsetZ));
    target.current = {
      id,
      point,
      reach,
      bodyRadius,
      markerOffset,
      prompt: '',
      onInteract: () => {},
    };
    interactionTargets.set(id, target.current);
    return () => {
      interactionTargets.delete(id);
      target.current = null;
    };
  }, [id, offsetX, offsetY, offsetZ, reach, bodyRadius, markerOffset]);

  // Prompts and handlers change with the object's state, so refresh them
  // without registering the target again.
  useEffect(() => {
    if (!target.current) return;
    target.current.prompt = prompt;
    target.current.onInteract = () => {
      if (sound !== undefined) playCue(sound);
      onInteract();
    };
  });

  return (
    <group ref={group} position={position as [number, number, number]} rotation-y={rotation}>
      {children}
    </group>
  );
}
