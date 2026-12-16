import { PlaneGeometry } from 'three';
import { paint } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';

/** Carries the sea floor out to the horizon, past the edge of the terrain. */
export function Seabed({ depth }: { depth: number }) {
  const geometry = useDisposable(() =>
    paint(new PlaneGeometry(460, 460).rotateX(-Math.PI / 2), PALETTE.seabed, 0),
  );
  return <mesh geometry={geometry} material={facetMaterial} position-y={depth - 0.02} />;
}
