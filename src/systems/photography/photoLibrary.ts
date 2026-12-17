import { isPlaceId, type PlaceId } from '@/systems/dimensions/catalogue';
import { gameEvents } from '@/systems/extensions/events';
import { deleteValue, readValues, writeValue } from '@/systems/save/database';
import { usePhotoStore, type Photo } from './photoStore';

/**
 * Each photo is stored by itself rather than inside the autosave, which is
 * rewritten every few seconds.
 */
const PREFIX = 'photo:';
const keyOf = (takenAt: number) => PREFIX + takenAt;

type StoredPhoto = Omit<Photo, 'url'>;

/** Checks a stored photo before trusting it. Returns null if anything is off. */
export function parsePhoto(value: unknown): StoredPhoto | null {
  if (typeof value !== 'object' || value === null) return null;
  const { takenAt, place, picture } = value as Partial<Record<keyof StoredPhoto, unknown>>;
  if (typeof takenAt !== 'number' || !Number.isFinite(takenAt)) return null;
  if (!isPlaceId(place) || !(picture instanceof Blob)) return null;
  return { takenAt, place, picture };
}

const withUrl = (photo: StoredPhoto): Photo => ({ ...photo, url: URL.createObjectURL(photo.picture) });

export async function loadPhotos(): Promise<void> {
  try {
    const stored = (await readValues(PREFIX)).map(parsePhoto).filter((photo) => photo !== null);
    usePhotoStore.getState().restore(stored.map(withUrl));
  } catch {
    // Storage is switched off. Photos then last until the page closes.
  }
}

export async function keepPhoto(place: PlaceId, picture: Blob): Promise<void> {
  const photo: StoredPhoto = { takenAt: Date.now(), place, picture };
  const { add, setStorageFailed } = usePhotoStore.getState();
  add(withUrl(photo));
  gameEvents.emit('photo:taken', { place });
  try {
    await writeValue(keyOf(photo.takenAt), photo);
    setStorageFailed(false);
  } catch {
    setStorageFailed(true);
  }
}

export async function discardPhoto(photo: Photo): Promise<void> {
  usePhotoStore.getState().remove(photo);
  URL.revokeObjectURL(photo.url);
  try {
    await deleteValue(keyOf(photo.takenAt));
  } catch {
    // It was never stored, so there is nothing to delete.
  }
}
