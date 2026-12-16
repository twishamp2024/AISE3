import { create } from 'zustand';

export type Perspective = 'first' | 'third';

interface CameraStore {
  perspective: Perspective;
  togglePerspective: () => void;
}

export const useCameraStore = create<CameraStore>((set) => ({
  perspective: 'third',
  togglePerspective: () =>
    set(({ perspective }) => ({ perspective: perspective === 'third' ? 'first' : 'third' })),
}));
