import { beforeEach, describe, expect, it } from 'vitest';
import { CAMERA } from '@/config/camera';
import { fovThrough, lensBy } from '@/systems/camera/cameraMath';
import { journalPages } from '@/systems/journal/journalPages';
import { fileNameFor, frameOn, PICTURE } from '@/systems/photography/framing';
import { parsePhoto } from '@/systems/photography/photoLibrary';
import { usePhotoStore, type Photo } from '@/systems/photography/photoStore';

const photo = (takenAt: number): Photo => ({
  takenAt, place: 'red-frontier', picture: new Blob(['x']), url: `blob:${takenAt}`,
});

describe('the viewfinder', () => {
  it.each([[1280, 720], [2560, 1080], [620, 900]])('fits a %i by %i screen, centred', (width, height) => {
    const frame = frameOn(width, height);
    expect(frame.width / frame.height).toBeCloseTo(PICTURE.ratio);
    expect(frame.x).toBeGreaterThan(0);
    expect(frame.y).toBeGreaterThan(0);
    expect(frame.x * 2 + frame.width).toBeCloseTo(width);
    expect(frame.y * 2 + frame.height).toBeCloseTo(height);
  });
});

describe('the lens', () => {
  it('zooms in and out within its limits', () => {
    expect(lensBy(1, -300)).toBeGreaterThan(1);
    expect(lensBy(1, 5000)).toBe(1);
    expect(lensBy(2, -50000)).toBe(CAMERA.maxLens);
  });

  it('leaves the ordinary view alone, and magnifies by the amount it says', () => {
    expect(fovThrough(1, 70)).toBeCloseTo(70);
    const tan = (fov: number) => Math.tan((fov * Math.PI) / 360);
    expect(tan(70) / tan(fovThrough(3, 70))).toBeCloseTo(3);
  });
});

describe('the album', () => {
  beforeEach(() => usePhotoStore.setState({ raised: false, photos: [], latest: null, storageFailed: false }));
  const store = () => usePhotoStore.getState();

  it('puts stored photos behind any taken while they loaded', () => {
    store().add(photo(3));
    store().restore([photo(1), photo(2)]);
    expect(store().photos.map(({ takenAt }) => takenAt)).toEqual([1, 2, 3]);
  });

  it('removes one photo and forgets it was the latest', () => {
    store().add(photo(1));
    store().add(photo(2));
    store().remove(photo(2));
    expect(store().photos.map(({ takenAt }) => takenAt)).toEqual([1]);
    expect(store().latest).toBeNull();
  });

  it('gives a photographed place a page, even the Nexus', () => {
    expect(journalPages([], ['nexus'], ['nexus'])).toEqual([{ place: 'nexus', entries: [] }]);
  });

  it('ignores stored photos that are damaged', () => {
    const { takenAt, place, picture } = photo(5);
    expect(parsePhoto({ takenAt, place, picture })).toEqual({ takenAt, place, picture });
    expect(parsePhoto({ takenAt, place: 'atlantis', picture })).toBeNull();
    expect(parsePhoto({ takenAt, place, picture: 'not a picture' })).toBeNull();
    expect(parsePhoto({ takenAt: Number.NaN, place, picture })).toBeNull();
    expect(parsePhoto(null)).toBeNull();
  });

  it('names downloads by place and date', () => {
    expect(fileNameFor('red-frontier', new Date(2026, 2, 9, 14, 5, 2).getTime())).toBe('red-frontier-2026-03-09-140502.jpg');
  });
});
