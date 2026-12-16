import { ConeGeometry, CylinderGeometry } from 'three';
import { merge, paint, place, roughen, type FacetInfo } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';

export interface PeaksSpec {
  /**
   * `peak` is a mountain, `mesa` has a flat top, `spire` is a thin point, and
   * `stack` is a factory chimney.
   */
  shape: 'peak' | 'mesa' | 'spire' | 'stack';
  count?: number;
  seed?: number;
  distance: readonly [min: number, max: number];
  height: readonly [min: number, max: number];
  light: string;
  shade: string;
  /** Colour of the top: snow, or sunlit rock. */
  cap: string;
}

function buildPeaks(spec: PeaksSpec) {
  const { shape, count = 26, seed = 91, distance, height, light, shade, cap } = spec;
  const random = createRandom(seed);
  const between = ([min, max]: readonly [number, number]) => min + random() * (max - min);

  return merge(
    Array.from({ length: count }, (_, index) => {
      const angle = ((index + random() * 0.6) / count) * Math.PI * 2;
      const away = between(distance);
      const tall = between(height);
      const solid = {
        peak: () => new ConeGeometry(tall * 0.85, tall, 8, 4),
        mesa: () => new CylinderGeometry(tall * 0.75, tall * 1.1, tall, 9, 3),
        spire: () => new ConeGeometry(tall * 0.2, tall, 6, 4),
        stack: () => new CylinderGeometry(tall * 0.05, tall * 0.09, tall, 8, 6),
      }[shape]();
      const capLine = { peak: 0.24, mesa: 0.42, spire: 0.24, stack: 0.3 }[shape] * tall;
      const color = ({ center, normal }: FacetInfo) =>
        center.y > capLine ? cap : normal.x > 0 ? light : shade;
      return place(paint(roughen(solid, shape === 'stack' ? 0.1 : tall * 0.05, index), color), {
        at: [Math.cos(angle) * away, tall / 2 - 3, Math.sin(angle) * away],
      });
    }),
  );
}

/** Land on the horizon. Out of reach, so it has no colliders. */
export function DistantPeaks({ spec }: { spec: PeaksSpec }) {
  const geometry = useDisposable(() => buildPeaks(spec));
  return <mesh geometry={geometry} material={facetMaterial} />;
}
