import { useMemo } from 'react';
import type { Addition } from '@/systems/dimensions/additions';
import { resolveArrival, type PlaceDefinition, type Pose, type PortalPlacement } from '@/systems/dimensions/place';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import type { AdditionData } from '../formats/addition';
import { Finds, hullsOf, Objects, planObjects, type PlannedObject } from './things';

/** Nothing solid this close to a portal, or explorers could step out inside it or be shut in. */
const PORTAL_ROOM = 3;
const EXPLORER_ROOM = 0.8;

/**
 * Whether an object may be bumped into. The world was not built around it, so
 * it could stand in front of a portal, or where somebody saved their game
 * before they had the mod. It is then still there, but explorers can walk
 * through it.
 */
export function canBlock(
  { position: [x, , z], radius }: Pick<PlannedObject, 'position' | 'radius'>,
  portals: readonly Pick<PortalPlacement, 'position'>[], arrival: Pick<Pose, 'position'>,
): boolean {
  const clear = (from: readonly [number, number, number], room: number) => Math.hypot(x - from[0], z - from[2]) >= radius + room;
  return portals.every(({ position }) => clear(position, PORTAL_ROOM)) && clear(arrival.position, EXPLORER_ROOM);
}

function AddedThings({ id, data, definition }: { id: string; data: AdditionData; definition: PlaceDefinition }) {
  const { height, portals } = definition;
  const plan = useMemo(() => {
    if (!height) return null;
    const arrival = resolveArrival(definition, usePlaceStore.getState().arrival);
    const hulls = (objects: readonly PlannedObject[]) => objects
      .filter((object) => canBlock(object, portals, arrival))
      .flatMap(({ parts, placement }) => hullsOf(parts, placement));
    return { objects: planObjects(id, data, height), hulls, height };
  }, [id, data, definition, height, portals]);
  if (!plan) return null;
  return (
    <>
      <Objects objects={plan.objects} hulls={plan.hulls} />
      <Finds prefix={id} finds={data.finds} height={plan.height} />
    </>
  );
}

/** `id` is the mod's id and the world's, such as "wandering-painter:red-frontier". */
export const additionFrom = (id: string, data: AdditionData): Addition => ({
  id, place: data.world, Things: ({ definition }) => <AddedThings id={id} data={data} definition={definition} />,
});
