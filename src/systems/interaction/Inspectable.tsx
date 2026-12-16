import type { ComponentProps } from 'react';
import { Interactable } from './Interactable';
import { useInteractionStore, type Inspection } from './interactionStore';

interface InspectableProps extends Omit<ComponentProps<typeof Interactable>, 'onInteract'> {
  inspection: Inspection;
}

/** Something to look at closely: E opens a short description. */
export function Inspectable({ inspection, ...rest }: InspectableProps) {
  const openInspection = useInteractionStore((state) => state.openInspection);
  return <Interactable {...rest} onInteract={() => openInspection(inspection)} />;
}
