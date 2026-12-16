import { CylinderGeometry, OctahedronGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { POD } from './terrain';

const legs = [0, 1, 2].map((index): Block => {
  const angle = (index / 3) * Math.PI * 2 + 0.4;
  return {
    at: [Math.sin(angle) * 2.3, -0.2, Math.cos(angle) * 2.3],
    size: [0.9, 0.22, 0.9],
    sides: 6,
    color: PALETTE.steelDark,
  };
});

const struts = [0, 1, 2].map((index): Block => {
  const angle = (index / 3) * Math.PI * 2 + 0.4;
  return {
    at: [Math.sin(angle) * 2.2, 0, Math.cos(angle) * 2.2],
    size: [0.16, 1.6, 0.16],
    tilt: [-Math.cos(angle) * 0.62, Math.sin(angle) * 0.62],
    color: PALETTE.steel,
    solid: false,
  };
});

const POD_BLOCKS: Block[] = [
  ...legs,
  ...struts,
  // Hull: a bell, a band and a nose
  { at: [0, 0.75, 0], size: [2.1, 0.5, 2.1], sides: 10, color: PALETTE.steelDark, taper: 1.35 },
  { at: [0, 1.25, 0], size: [3.1, 0.8, 3.1], sides: 10, color: PALETTE.podHull },
  { at: [0, 2.05, 0], size: [3.2, 0.28, 3.2], sides: 10, color: PALETTE.podTrim },
  { at: [0, 2.33, 0], size: [3, 1.5, 3], sides: 10, taper: 0.5, color: PALETTE.podHull },
  { at: [0, 3.83, 0], size: [1.4, 0.35, 1.4], sides: 10, taper: 0.6, color: PALETTE.podTrim },
  { at: [0, 4.18, 0], size: [0.1, 1.2, 0.1], sides: 4, color: PALETTE.steel, solid: false },
  // The ramp is still down
  { at: [0, 0.5, 2.35], size: [1.2, 0.1, 2.5], tilt: [0.5, 0], color: PALETTE.steel },
  { at: [0, 1.28, 1.47], size: [1, 1.35, 0.3], color: PALETTE.ink, solid: false },
];

const CRATE: Block[] = [
  { at: [0, -0.1, 0], size: [0.8, 0.6, 0.6], color: PALETTE.podTrim },
  { at: [0, 0.5, 0], size: [0.84, 0.08, 0.64], color: PALETTE.podHull },
  // A notebook, left out on the lid
  { at: [0.12, 0.58, 0.04], size: [0.3, 0.05, 0.22], yaw: 0.3, color: PALETTE.scarf, solid: false },
];

/** It landed well. Nobody is inside. */
export function LandingPod() {
  const lights = useDisposable(() =>
    merge([
      place(paint(new OctahedronGeometry(0.13), PALETTE.alienGlow, 0), { at: [0, 5.45, 0] }),
      ...[-1, 1].map((side) =>
        place(paint(new CylinderGeometry(0.27, 0.27, 0.12, 8), PALETTE.glass, 0.02), {
          at: [side * 0.95, 2.95, 0.78],
          rotate: [Math.PI / 2 - 0.45, 0, -side * 0.88],
        }),
      ),
    ]),
  );
  return (
    <group position={[POD.x, POD.height, POD.z]} rotation-y={-0.35}>
      <Blocks blocks={POD_BLOCKS} />
      <mesh geometry={lights} material={radiantMaterial} />
      <Inspectable
        id="unknown-planet.pod"
        prompt="Look inside the pod"
        position={[0, 1.3, 1.6]}
        focusOffset={[0, 0.7, 0]}
        reach={3.2}
        inspection={{
          title: 'The landing pod',
          text: [
            'Two seats, two folded blankets, and two sets of belts buckled neatly over nothing. The kettle has been washed.',
            'A card is tucked into the window frame: "Gone for a walk. Do not wait up." It does not read like a sad note.',
          ],
        }}
      >
        {null}
      </Inspectable>
      <Inspectable
        id="unknown-planet.notebook"
        prompt="Read the notebook"
        position={[3.1, 0, 2.4]}
        rotation={0.5}
        focusOffset={[0.12, 0.65, 0]}
        inspection={{
          title: 'A field notebook',
          text: [
            '"Day 3. We have stopped calling them ruins. Nothing here is broken, and somebody swept the stair."',
            '"Day 9. The pale flowers shut whenever I hurry over to them. Today I sat still for a while, and they opened again. I think that is the whole lesson."',
          ],
        }}
      >
        <Blocks blocks={CRATE} />
      </Inspectable>
    </group>
  );
}
