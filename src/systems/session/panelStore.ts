import type { ComponentType } from 'react';
import { create } from 'zustand';
import { Registry, type Registrable } from '@/systems/extensions/registry';
import { input } from '@/systems/input/inputManager';

/**
 * A panel the player opens with its own key, such as the journal. Panels that
 * belong to something in the world, such as a portal's, are not listed here.
 */
export interface PanelRegistration extends Registrable {
  /** Follows "Open", such as "your journal". */
  name: string;
  /** The physical key, and how it is written. The same key closes the panel. */
  key: { code: string; label: string };
  /** Shown while the panel is open. Give it `role="dialog"`. */
  Panel: ComponentType;
}

export const panels = new Registry<PanelRegistration>('panel');

interface PanelState {
  /** The id of the panel on screen. Only one is ever open. */
  open: string | null;
  setOpen: (open: string | null) => void;
}

export const usePanelStore = create<PanelState>((set) => ({
  open: null,
  setOpen: (open) => set({ open }),
}));

/** Adds a panel and its key. Returns a function that takes both away. */
export function addPanel(owner: string, panel: PanelRegistration): () => void {
  const releaseKey = input.claimKey(panel.key.code);
  let remove: () => void;
  try {
    remove = panels.register(owner, panel);
  } catch (error) {
    releaseKey();
    throw error;
  }
  return () => {
    // An open panel that vanished would leave the explorer unable to move.
    if (usePanelStore.getState().open === panel.id) usePanelStore.getState().setOpen(null);
    remove();
    releaseKey();
  };
}
