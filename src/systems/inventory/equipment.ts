import type { ComponentType } from 'react';
import type { BufferGeometry } from 'three';
import { Registry, type Registrable } from '@/systems/extensions/registry';

/*
 * The few useful things left behind in the worlds. Nothing here is needed to go
 * anywhere, so there is no order to them and no count of what is still out there.
 */

/** Any item. One from a world that is missing may not be registered. */
export type ItemId = string;

/**
 * What an item can do while it is in use.
 * - `light`: lights the way around the explorer.
 * - `drift`: slows a fall.
 * - `compass`: shows a dial that points to the nearest portal.
 */
export type ItemEffect = 'light' | 'drift' | 'compass';

export interface GearGeometry {
  solid: BufferGeometry;
  /** Parts that shine whatever the light. */
  glow?: BufferGeometry;
}

/** How the explorer is moving, smoothed. Read it in the frame loop. */
export interface WornMotion {
  speed: number;
  /** Speed downwards. */
  fall: number;
}

export interface ItemRegistration extends Registrable {
  name: string;
  /** One line for the bag. */
  does: string;
  /** Shown when pointing at it in the world. */
  prompt: string;
  /** Read on finding it. One entry per paragraph. */
  text: readonly string[];
  /**
   * The same shape lies in the world, is worn and is drawn in the bag. Hanging
   * things hang from their origin.
   */
  model: () => GearGeometry;
  /**
   * How it looks in use. Positions are relative to the explorer's hips: the
   * face looks down -Z and the pack is on +Z.
   */
  Worn?: ComponentType<{ motion: WornMotion }>;
  effects?: readonly ItemEffect[];
  /** A voice to play on every other step. */
  stepSound?: string;
}

export const items = new Registry<ItemRegistration>('item');

export const itemHas = (id: ItemId, effect: ItemEffect) =>
  items.has(id) && (items.get(id).effects?.includes(effect) ?? false);

/** For `useDisposable`, which frees everything a thing is made of. */
export function createGear(item: ItemId): GearGeometry & { dispose(): void } {
  const gear = items.get(item).model();
  return {
    ...gear,
    dispose: () => {
      gear.solid.dispose();
      gear.glow?.dispose();
    },
  };
}
