import type { ComponentProps } from 'react';
import type { PlaceId } from '@/systems/dimensions/catalogue';
import { inspect } from './inspect';
import { Interactable } from './Interactable';
import type { Inspection } from './interactionStore';

interface InspectableProps extends Omit<ComponentProps<typeof Interactable>, 'onInteract'> {
  inspection: Inspection;
  /** The journal page it belongs on, for something that travels between places. */
  home?: PlaceId;
}

/** Something to look at closely: E opens a short description, and the journal keeps it. */
export function Inspectable({ inspection, home, ...rest }: InspectableProps) {
  return <Interactable {...rest} onInteract={() => inspect(rest.id, inspection, home)} />;
}
