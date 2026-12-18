import { useEffect, useState } from 'react';
import { Player } from '@/systems/player/Player';
import { Portal } from '@/systems/portals/Portal';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { blame } from '@/systems/extensions/mods';
import { modOf } from '@/systems/extensions/ids';
import { additionsTo } from './additions';
import { placeInfo, type PlaceId } from './catalogue';
import { Contained } from './Contained';
import { resolveArrival, type PlaceDefinition } from './place';
import { usePlaceStore } from './placeStore';
import { rescueFrom } from './rescue';

function CurrentPlace({ id, definition }: { id: PlaceId; definition: PlaceDefinition }) {
  const [spawn] = useState(() => resolveArrival(definition, usePlaceStore.getState().arrival));
  const { World, portals, waterLevel, respawnBelow } = definition;

  // Runs after every child has mounted, so the place is complete by now.
  useEffect(() => {
    usePlaceStore.getState().setReady(true);
    // What an object had on screen goes when the object does.
    return () => useInteractionStore.getState().close();
  }, []);

  return (
    <>
      <World />
      {additionsTo(id).map(({ id: addition, Things }) => (
        <Contained key={addition} onBreak={() => blame(modOf(addition), `What it adds to ${placeInfo(id).name} broke, and was left out.`)}>
          <Things definition={definition} />
        </Contained>
      ))}
      {portals.map((placement, index) => (
        <Portal key={index} id={`${id}.portal-${index}`} place={id} placement={placement} />
      ))}
      <Player spawn={spawn} waterLevel={waterLevel} respawnBelow={respawnBelow} />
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
  const place = <CurrentPlace key={id} id={id} definition={definition} />;
  // The game's own places have nowhere to fall back to. `WorldBoundary` deals with those.
  return modOf(id) === null ? place : <Contained key={id} onBreak={() => void rescueFrom(id)}>{place}</Contained>;
}
