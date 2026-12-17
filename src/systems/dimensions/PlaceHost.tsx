import { useEffect, useState } from 'react';
import { Player } from '@/systems/player/Player';
import { Portal } from '@/systems/portals/Portal';
import { additionsTo } from './additions';
import type { PlaceId } from './catalogue';
import { resolveArrival, type PlaceDefinition } from './place';
import { usePlaceStore } from './placeStore';

function CurrentPlace({ id, definition }: { id: PlaceId; definition: PlaceDefinition }) {
  const [spawn] = useState(() => resolveArrival(definition, usePlaceStore.getState().arrival));
  const { World, portals, waterLevel } = definition;

  // Runs after every child has mounted, so the place is complete by now.
  useEffect(() => usePlaceStore.getState().setReady(true), []);

  return (
    <>
      <World />
      {additionsTo(id).map(({ id: addition, Things }) => <Things key={addition} definition={definition} />)}
      {portals.map((placement, index) => (
        <Portal key={index} id={`${id}.portal-${index}`} place={id} placement={placement} />
      ))}
      <Player spawn={spawn} waterLevel={waterLevel} />
    </>
  );
}

/**
 * Shows one place at a time. Changing the key unmounts the old place, which
 * frees its geometry, materials and colliders.
 */
export function PlaceHost() {
  const id = usePlaceStore((state) => state.current);
  const definition = usePlaceStore((state) => state.definition);
  if (!id || !definition) return null;
  return <CurrentPlace key={id} id={id} definition={definition} />;
}
