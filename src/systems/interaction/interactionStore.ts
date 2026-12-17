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
}

interface InteractionState {
  focus: Focus | null;
  inspection: Inspection | null;
  setFocus: (focus: Focus | null) => void;
  openInspection: (inspection: Inspection) => void;
  closeInspection: () => void;
}

export const useInteractionStore = create<InteractionState>((set) => ({
  focus: null,
  inspection: null,
  setFocus: (focus) => set({ focus }),
  openInspection: (inspection) => set({ inspection, focus: null }),
  closeInspection: () => set({ inspection: null }),
}));
