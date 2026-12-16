import { CAMERA } from '@/config/camera';
import { PORTAL } from './portalLayout';

const SPACING = 1.22;
const ROW_GAP = 1.4;
/** Below this shape of window, four cards in a row would be too small. */
const TALL_WINDOW = 0.95;
/** Two rows have to fit between the top of the window and the travel panel. */
const TWO_ROW_SIZE = 0.62;
const TWO_ROW_LIFT = 0.1;

export interface HologramLayout {
  /** Scale of each card. */
  size: number;
  width: number;
  cards: { x: number; y: number }[];
}

/** Arranges cards so all of them fit the window, whatever its shape. */
export function arrangeCards(count: number, aspect: number): HologramLayout {
  const distance = PORTAL.shotDistance - PORTAL.hologramDistance;
  const visible = 2 * Math.tan((CAMERA.thirdPerson.fov * Math.PI) / 360) * distance * aspect;

  const columns = aspect < TALL_WINDOW && count > 2 ? 2 : count;
  const rows = Math.ceil(count / columns);
  const spacing = Math.min(SPACING, visible / (columns + 0.15));
  const size = Math.min(rows > 1 ? TWO_ROW_SIZE : 1, spacing / SPACING + 0.08);

  return {
    size,
    width: spacing * columns,
    cards: Array.from({ length: count }, (_, index) => ({
      x: ((index % columns) - (columns - 1) / 2) * spacing,
      y: (rows - 1 - Math.floor(index / columns)) * ROW_GAP * size + (rows > 1 ? TWO_ROW_LIFT : 0),
    })),
  };
}
