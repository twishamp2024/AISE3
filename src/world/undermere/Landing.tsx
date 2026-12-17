import { AdditiveBlending, Color, ConeGeometry, CylinderGeometry, DoubleSide, MeshBasicMaterial } from 'three';
import { merge, paint, place, roughen } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { jar } from '@/world/shared/jar';
import { SHAFT } from '@/world/well/passage';
import { LANDING, LANDING_CEILING } from './layout';
import { PAVING } from './terrain';

/* Here y = 0 is the top of the paving, and the rope comes down in the middle. */

const PAVED = 3.3;
const RISE = LANDING_CEILING - LANDING.height;

/** Low stones around the paving, open towards each of the paths. */
const KERB: Block[] = [0.5, 1.15, 1.8, 2.55, 3.75, 4.4, 5, 5.6].map((angle, index) => ({
  at: [Math.sin(angle) * (PAVED + 0.35), -0.5, Math.cos(angle) * (PAVED + 0.35)],
  size: [1.25, 0.85 + (index % 3) * 0.14, 0.5],
  yaw: angle,
  wear: 0.08,
  color: index % 2 ? PALETTE.mereRockLight : PALETTE.mereClayShade,
}));

const JARS = { x: 4.6, z: 1.6 };

const BLOCKS: Block[] = [
  { at: [0, -0.5, 0], size: [PAVED * 2, 0.5, 0], sides: 12, color: ({ center }) =>
    Math.hypot(center.x, center.z) > 2.6 ? PALETTE.mereClayShade : PALETTE.merePath },
  ...KERB,
  // A sledge of full jars, waiting for somebody to come down for them
  { at: [JARS.x, -PAVING + 0.14, JARS.z], size: [1.1, 0.1, 3.1], yaw: 0.35, color: PALETTE.wood },
  ...[-0.42, 0.42].map((aside): Block => ({
    at: [JARS.x + aside * Math.cos(0.35), -PAVING - 0.04, JARS.z - aside * Math.sin(0.35)],
    size: [0.12, 0.2, 3.6], yaw: 0.35, color: PALETTE.woodDark, solid: false,
  })),
  ...[-1.1, -0.35, 0.4, 1.1].flatMap((along, index) =>
    jar(
      JARS.x + Math.sin(0.35) * along, JARS.z + Math.cos(0.35) * along, 0.85 + (index % 2) * 0.12,
      [PALETTE.canvasShade, PALETTE.turquoise, PALETTE.adobeShade, PALETTE.rustDeep][index], -PAVING + 0.24,
    ),
  ),
];

/** Desert sand that has trickled down the well, and the ring of rock it fell through. */
const strayGeometry = () =>
  merge([
    ...[[1.9, 1.1, 0.8], [-1.6, 1.7, 0.6], [-2.1, -0.9, 0.95]].map(([x, z, size], index) =>
      place(paint(roughen(new ConeGeometry(size, size * 0.34, 8), 0.06, index + 20), index % 2 ? PALETTE.rust : PALETTE.rustLight), {
        at: [x, size * 0.15, z],
      }),
    ),
    ...Array.from({ length: SHAFT.sides }, (_, index) => {
      const angle = ((index + 0.5) / SHAFT.sides) * Math.PI * 2;
      return place(
        paint(roughen(new CylinderGeometry(0.4, 0.3, 0.6, 5), 0.07, index + 30), index % 3 ? PALETTE.mereClayShade : PALETTE.mereRockLight),
        { at: [Math.sin(angle) * (SHAFT.radius + 0.52), RISE + 0.1, Math.cos(angle) * (SHAFT.radius + 0.52)], rotate: [0, angle, 0] },
      );
    }),
  ]);

/** Daylight that fades as it falls. What is black adds nothing. */
const beamGeometry = (share: number) =>
  paint(
    new CylinderGeometry(SHAFT.radius * share, PAVED * share, RISE, SHAFT.sides, 9, true),
    ({ center }) => new Color(PALETTE.sunlight).multiplyScalar(((center.y + RISE / 2) / RISE) ** 1.6),
    0,
  );

/** Where the rope comes down, in a column of daylight that can be seen from anywhere. */
export function Landing() {
  const stray = useDisposable(strayGeometry);
  const beam = useDisposable(() => beamGeometry(0.85));
  const core = useDisposable(() => beamGeometry(0.5));
  const light = useDisposable(() => new MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.13, fog: false, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
  }));
  return (
    <group position={[LANDING.x, LANDING.height, LANDING.z]}>
      <mesh geometry={stray} material={facetMaterial} receiveShadow />
      <mesh geometry={beam} material={light} position-y={RISE / 2} />
      <mesh geometry={core} material={light} position-y={RISE / 2} />
      <pointLight color={PALETTE.sunlight} intensity={46} distance={19} position={[1.8, 5.2, 1.8]} />
      <Blocks blocks={BLOCKS} />
      <Inspectable
        id="undermere.jars"
        prompt="Look at the full jars"
        position={[JARS.x, 0, JARS.z]}
        focusOffset={[0, 0.7, 0]}
        bodyRadius={1.2}
        markerOffset={0.75}
        inspection={{
          title: 'The waiting jars',
          text: [
            'Four jars stand on a sledge at the foot of the rope, all of them full. They are the same jars as in the square above, down to the thumbprints.',
            'So this is what the note meant. The well was low, and the neighbours were generous.',
          ],
        }}
      >
        {null}
      </Inspectable>
    </group>
  );
}
