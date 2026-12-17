import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { useDisposable } from '@/art/useDisposable';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { gameEvents } from '@/systems/extensions/events';
import { inspect } from '@/systems/interaction/inspect';
import { Interactable } from '@/systems/interaction/Interactable';
import { useBagStore } from './bagStore';
import { EQUIPMENT, type ItemId } from './equipment';
import { createGear } from './gearGeometry';

interface FindProps {
  item: ItemId;
  /** Unique, such as "red-frontier.bells". The journal keeps it. */
  id: string;
  position: readonly [number, number, number];
  rotation?: number;
  /** The middle of the thing, relative to `position`. */
  middle?: number;
  /** Bobs in the air instead of resting on something. */
  floats?: boolean;
}

/** Something useful, lying where it was left until the explorer takes it. */
export function Find(props: FindProps) {
  const taken = useBagStore((state) => state.found.includes(props.item));
  return taken ? null : <Waiting {...props} />;
}

function Waiting({ item, id, position, rotation, middle = 0, floats = false }: FindProps) {
  const gear = useDisposable(() => createGear(item));
  const model = useRef<Group>(null);
  const { name, prompt, text } = EQUIPMENT[item];

  useFrame(({ clock }) => {
    if (!floats || !model.current) return;
    model.current.position.y = Math.sin(clock.elapsedTime * 1.1) * 0.07;
    model.current.rotation.y = clock.elapsedTime * 0.25;
  });

  const take = () => {
    useBagStore.getState().collect(item);
    const place = usePlaceStore.getState().current;
    if (place) gameEvents.emit('item:found', { item, place });
    inspect(id, { title: name, text, note: 'It is in your bag, and in use. Press B to put it away.' });
  };

  return (
    <Interactable
      id={id}
      prompt={prompt}
      position={position}
      rotation={rotation}
      focusOffset={[0, middle, 0]}
      bodyRadius={0.35}
      markerOffset={0.4}
      onInteract={take}
    >
      <group ref={model}>
        <mesh geometry={gear.solid} material={facetMaterial} castShadow />
        {gear.glow && <mesh geometry={gear.glow} material={radiantMaterial} />}
      </group>
    </Interactable>
  );
}
