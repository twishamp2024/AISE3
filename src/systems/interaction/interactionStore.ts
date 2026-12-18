import type { ComponentType } from 'react';
import { create } from 'zustand';

export interface Inspection {
  title: string;
  /** One entry per paragraph. */
  text: readonly string[];
  /** A practical last line, which the journal leaves out. */
  note?: string;
}

export interface Focus {
  id: string;
  /** Says what pressing E will do, for example "Open the supply crate". */
  prompt: string;
  /** A second key on offer at the same time, such as Space to get up from a seat. */
  also?: { key: string; prompt: string };
}

interface InteractionState {
  focus: Focus | null;
  inspection: Inspection | null;
  /** The controls of the object in use, such as a radio. Give them `role="dialog"`. */
  controls: ComponentType | null;
  setFocus: (focus: Focus | null) => void;
  openInspection: (inspection: Inspection) => void;
  openControls: (controls: ComponentType) => void;
  /** Puts away whatever an object has on screen. */
  close: () => void;
}

export const useInteractionStore = create<InteractionState>((set) => ({
  focus: null,
  inspection: null,
  controls: null,
  setFocus: (focus) => set({ focus }),
  openInspection: (inspection) => set({ inspection, controls: null, focus: null }),
  openControls: (controls) => set({ controls, inspection: null, focus: null }),
  close: () => set({ inspection: null, controls: null }),
}));
