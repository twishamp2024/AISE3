import { create } from 'zustand';

export type Perspective = 'first' | 'third';

interface CameraStore {
  perspective: Perspective;
  setPerspective: (perspective: Perspective) => void;
  togglePerspective: () => void;
}

export const useCameraStore = create<CameraStore>((set) => ({
  perspective: 'third',
  setPerspective: (perspective) => set({ perspective }),
  togglePerspective: () =>
    set(({ perspective }) => ({ perspective: perspective === 'third' ? 'first' : 'third' })),
}));
