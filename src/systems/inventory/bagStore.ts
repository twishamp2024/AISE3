import { create } from 'zustand';
import type { ItemId } from './equipment';

/** What is saved of the bag. */
export interface BagContents {
  /** In the order they were found. */
  found: readonly ItemId[];
  inUse: readonly ItemId[];
}

interface BagState extends BagContents {
  isOpen: boolean;
  /** A picture of each thing, drawn from its model the first time it is needed. */
  portraits: Partial<Record<ItemId, string>>;
  /** Puts something in the bag and starts using it. */
  collect: (item: ItemId) => void;
  toggle: (item: ItemId) => void;
  restore: (contents: BagContents) => void;
  setOpen: (isOpen: boolean) => void;
  setPortrait: (item: ItemId, url: string) => void;
}

export const useBagStore = create<BagState>((set) => ({
  found: [],
  inUse: [],
  isOpen: false,
  portraits: {},
  collect: (item) =>
    set(({ found, inUse }) =>
      found.includes(item) ? {} : { found: [...found, item], inUse: [...inUse, item] },
    ),
  toggle: (item) =>
    set(({ found, inUse }) => {
      if (!found.includes(item)) return {};
      return { inUse: inUse.includes(item) ? inUse.filter((id) => id !== item) : [...inUse, item] };
    }),
  restore: ({ found, inUse }) => set({ found, inUse }),
  setOpen: (isOpen) => set({ isOpen }),
  setPortrait: (item, url) => set(({ portraits }) => ({ portraits: { ...portraits, [item]: url } })),
}));

/** For the frame loop, which must not subscribe to React state. */
export const isUsing = (item: ItemId) => useBagStore.getState().inUse.includes(item);
