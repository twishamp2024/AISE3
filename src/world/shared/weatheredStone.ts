import type { FacetInfo } from '@/art/geometry';

/** Old stone, with moss, snow or sand wherever it would settle. */
export const weatheredStone =
  (light: string, dark: string, cover: string) =>
  ({ normal, center }: FacetInfo) => {
    if (normal.y > 0.8) return Math.sin(center.x * 3.1 + center.z * 4.7) > 0.15 ? cover : light;
    return normal.y < -0.5 ? dark : light;
  };
