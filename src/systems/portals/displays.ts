import type { ComponentType } from 'react';
import type { BufferGeometry } from 'three';
import type { Placement } from '@/art/geometry';
import type { PlaceId } from '@/systems/dimensions/catalogue';
import { Registry, type Registrable } from '@/systems/extensions/registry';

export type EmblemPart = [geometry: BufferGeometry, placement?: Placement];

/** What a ring world has sent through its portal into the Nexus. */
export interface NexusDisplay {
  /** Two shades of its ground, which spill onto the platform. */
  ground: readonly [string, string];
  /** The world itself, hanging in the sky behind its portal. */
  sky: { radius: number; light: string; shade: string; ring?: string };
  /**
   * A few things standing either side of its portal. Positions are relative to
   * the portal: x is across, z is towards the middle.
   */
  Keepsakes: ComponentType;
}

/** How a place is shown in other places. */
export interface PlaceDisplay extends Registrable {
  id: PlaceId;
  /** A tiny model, about 60 cm wide and standing on y = 0. It takes the place's colour. */
  emblem: () => EmblemPart[];
  nexus?: NexusDisplay;
}

export const displays = new Registry<PlaceDisplay>('display');
