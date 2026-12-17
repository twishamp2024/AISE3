import type { PlaceId } from '@/systems/dimensions/catalogue';

/** The shape of every photo, and how much of the screen the viewfinder takes up. */
export const PICTURE = {
  ratio: 3 / 2,
  fill: 0.8,
  /** Larger screens are scaled down to this, to keep photos small to store. */
  maxWidth: 1440,
  quality: 0.9,
} as const;

export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The viewfinder's place on a screen, so a photo holds exactly what it showed. */
export function frameOn(screenWidth: number, screenHeight: number): Frame {
  const width = Math.min(screenWidth, screenHeight * PICTURE.ratio) * PICTURE.fill;
  const height = width / PICTURE.ratio;
  return { x: (screenWidth - width) / 2, y: (screenHeight - height) / 2, width, height };
}

const two = (value: number) => String(value).padStart(2, '0');

/** A name that sorts by date, such as "red-frontier-2026-03-09-140502.jpg". */
export function fileNameFor(place: PlaceId, takenAt: number): string {
  const at = new Date(takenAt);
  const date = [at.getFullYear(), two(at.getMonth() + 1), two(at.getDate())].join('-');
  const time = [at.getHours(), at.getMinutes(), at.getSeconds()].map(two).join('');
  return `${place}-${date}-${time}.jpg`;
}
