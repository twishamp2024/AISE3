import { create } from 'zustand';
import type { PlaceId } from '@/systems/dimensions/catalogue';

export interface Photo {
  /** Milliseconds since 1970. No two photos share one, so it is also their id. */
  takenAt: number;
  place: PlaceId;
  picture: Blob;
  /** Where an `<img>` can find the picture, until the page closes. */
  url: string;
}

interface PhotoState {
  /** True while the explorer looks through the camera. */
  raised: boolean;
  /** Oldest first. */
  photos: readonly Photo[];
  /** The one just taken, shown for a moment beside the viewfinder. */
  latest: Photo | null;
  /** True once the browser has refused to store a photo. */
  storageFailed: boolean;
  setRaised: (raised: boolean) => void;
  add: (photo: Photo) => void;
  /** Puts back stored photos, behind any taken while they were loading. */
  restore: (photos: readonly Photo[]) => void;
  remove: (photo: Photo) => void;
  setStorageFailed: (storageFailed: boolean) => void;
}

export const usePhotoStore = create<PhotoState>((set) => ({
  raised: false,
  photos: [],
  latest: null,
  storageFailed: false,
  setRaised: (raised) => set({ raised, latest: null }),
  add: (photo) => set(({ photos }) => ({ photos: [...photos, photo], latest: photo })),
  restore: (stored) => set(({ photos }) => ({ photos: [...stored, ...photos] })),
  remove: ({ takenAt }) =>
    set(({ photos, latest }) => ({
      photos: photos.filter((photo) => photo.takenAt !== takenAt),
      latest: latest?.takenAt === takenAt ? null : latest,
    })),
  setStorageFailed: (storageFailed) => set({ storageFailed }),
}));
