import { useMemo } from 'react';
import { CylinderGeometry } from 'three';
import { paint, place, roughen } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { Instances, type Instance } from '@/world/shared/Instances';
import { PATHS } from './structuresLayout';
import { height } from './terrain';

const SPACING = 1.45;
/** Stones stray this far to either side, so the trail wanders a little. */
const STRAY = 0.32;

const layStones = (): Instance[] =>
  PATHS.flatMap((path) =>
    path.slice(1).flatMap(([toX, toZ], index) => {
      const [fromX, fromZ] = path[index];
      const length = Math.hypot(toX - fromX, toZ - fromZ);
      const steps = Math.round(length / SPACING);
      const [alongX, alongZ] = [(toX - fromX) / length, (toZ - fromZ) / length];
      return Array.from({ length: steps }, (_, step): Instance => {
        const along = (step / steps) * length;
        const aside = (step % 2 ? STRAY : -STRAY) * (1 + hashPoint(fromX, step, fromZ) * 0.5);
        const x = fromX + alongX * along - alongZ * aside;
        const z = fromZ + alongZ * along + alongX * aside;
        return { position: [x, height(x, z), z], yaw: step * 1.3, scale: 0.9 + (step % 3) * 0.12, tint: 1 };
      });
    }),
  );

/** Flat stones with a light in each, leading from one structure to the next. */
export function LitPaths() {
  const stones = useMemo(layStones, []);
  const stone = useDisposable(() =>
    place(paint(roughen(new CylinderGeometry(0.4, 0.5, 0.3, 6), 0.05, 12), PALETTE.builder), { at: [0, -0.09, 0] }),
  );
  const light = useDisposable(() =>
    place(paint(new CylinderGeometry(0.13, 0.16, 0.06, 6), PALETTE.alienGlow, 0.03), { at: [0, 0.07, 0] }),
  );
  return (
    <>
      <Instances geometry={stone} material={facetMaterial} items={stones} receiveShadow />
      <Instances geometry={light} material={radiantMaterial} items={stones} />
    </>
  );
}
