import type { ComponentProps } from 'react';
import { inspect } from './inspect';
import { Interactable } from './Interactable';
import type { Inspection } from './interactionStore';

interface InspectableProps extends Omit<ComponentProps<typeof Interactable>, 'onInteract'> {
  inspection: Inspection;
}

/** Something to look at closely: E opens a short description, and the journal keeps it. */
export function Inspectable({ inspection, ...rest }: InspectableProps) {
  return <Interactable {...rest} onInteract={() => inspect(rest.id, inspection)} />;
}
