import { useState } from 'react';
import { CylinderGeometry } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Interactable } from '@/systems/interaction/Interactable';
import { Find } from '@/systems/inventory/Find';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { Flames } from '@/world/shared/Flames';
import { Lantern } from '@/world/shared/Lantern';
import { Smoke } from '@/world/shared/Smoke';

const DESK = { x: 1.5, z: -2.08, top: 0.78 };
const RACK = { x: 3.12, z: 0.5, length: 2.1 };

const FURNITURE: Block[] = [
  // Bunk, with a folded blanket
  { at: [-2.85, 0, 1.45], size: [1.05, 0.42, 2.05], color: PALETTE.woodDark },
  { at: [-2.85, 0.42, 1.45], size: [0.98, 0.14, 1.96], color: PALETTE.canvas },
  { at: [-2.85, 0.5, 1.15], size: [1.04, 0.12, 1.3], color: PALETTE.scarf, solid: false },
  { at: [-2.85, 0.56, 2.15], size: [0.75, 0.15, 0.4], color: PALETTE.snowField, solid: false },
  // Table by the window, with two stools and two mugs
  { at: [-0.9, 0.7, 0.95], size: [1.15, 0.08, 0.8], color: PALETTE.wood },
  { at: [-0.9, 0, 0.95], size: [0.16, 0.7, 0.16], color: PALETTE.woodDark },
  { at: [-0.9, 0, 0.95], size: [0.6, 0.06, 0.5], color: PALETTE.woodDark, solid: false },
  { at: [0, 0, 1.05], size: [0.42, 0.44, 0], sides: 8, taper: 0.85, color: PALETTE.woodDark },
  { at: [-1.15, 0, 0.1], size: [0.42, 0.44, 0], sides: 8, taper: 0.85, color: PALETTE.woodDark },
  { at: [-0.6, 0.78, 1.05], size: [0.13, 0.13, 0], sides: 7, color: PALETTE.podTrim, solid: false },
  { at: [-1.1, 0.78, 0.75], size: [0.13, 0.13, 0], sides: 7, color: PALETTE.scarf, solid: false },
  // Rug
  { at: [0.75, 0, -0.35], size: [2, 0.02, 1.4], color: PALETTE.canvasShade, solid: false },
  { at: [0.75, 0.015, -0.35], size: [1.55, 0.02, 0.95], color: PALETTE.canvas, solid: false },
  // Desk and stool
  { at: [DESK.x, DESK.top - 0.08, DESK.z], size: [2.3, 0.08, 0.8], color: PALETTE.wood },
  { at: [DESK.x - 0.95, 0, DESK.z], size: [0.3, DESK.top - 0.08, 0.7], color: PALETTE.woodDark },
  { at: [DESK.x + 0.95, 0, DESK.z], size: [0.3, DESK.top - 0.08, 0.7], color: PALETTE.woodDark },
  { at: [1.2, 0, -1.3], size: [0.42, 0.46, 0], sides: 8, taper: 0.85, color: PALETTE.woodDark },
  // Logs beside the stove
  ...[[0, 0], [0.24, 0], [0.12, 0.2]].map(([z, y]): Block => ({
    at: [-1.95, y + 0.11, -2.35 + z], size: [0.22, 0.6, 0.22], sides: 6, tilt: [0, -Math.PI / 2],
    color: PALETTE.trunk, solid: false,
  })),
  // Coat, hat and snowshoes by the door
  { at: [2.75, 0.95, 2.42], size: [0.62, 0.9, 0.16], taper: 0.7, color: PALETTE.podTrim, solid: false },
  { at: [2.75, 1.9, 2.42], size: [0.5, 0.06, 0.1], color: PALETTE.woodDark, solid: false },
  { at: [0.45, 0.02, 2.4], size: [0.26, 0.85, 0.05], tilt: [0.1, 0], color: PALETTE.rope, solid: false },
  { at: [0.1, 0.02, 2.4], size: [0.26, 0.85, 0.05], tilt: [0.1, 0.06], color: PALETTE.rope, solid: false },
];

const STOVE: Block[] = [
  { at: [0, 0, 0], size: [1.2, 0.1, 1.05], color: PALETTE.frostRock },
  ...[[-0.32, -0.25], [0.32, -0.25], [-0.32, 0.25], [0.32, 0.25]].map(([x, z]): Block => ({
    at: [x, 0.1, z], size: [0.1, 0.14, 0.1], color: PALETTE.ink, solid: false,
  })),
  { at: [0, 0.24, 0], size: [0.85, 0.1, 0.7], color: PALETTE.iron },
  { at: [0, 0.34, -0.3], size: [0.85, 0.6, 0.1], color: PALETTE.ink },
  { at: [-0.375, 0.34, 0.05], size: [0.1, 0.6, 0.6], color: PALETTE.iron },
  { at: [0.375, 0.34, 0.05], size: [0.1, 0.6, 0.6], color: PALETTE.iron },
  { at: [0, 0.94, 0], size: [0.95, 0.09, 0.8], color: PALETTE.iron },
  { at: [0, 0.34, 0.31], size: [0.66, 0.1, 0.08], color: PALETTE.iron, solid: false },
  { at: [0, 0.34, 0], size: [0.16, 0.5, 0.16], sides: 6, tilt: [0, -Math.PI / 2], color: PALETTE.trunk, solid: false },
  // Pipe, and a kettle
  { at: [0, 1.03, -0.12], size: [0.2, 2.25, 0], sides: 8, color: PALETTE.ink },
  { at: [0.24, 1.03, 0.16], size: [0.28, 0.2, 0], sides: 8, taper: 0.7, color: PALETTE.scarf, solid: false },
  { at: [0.24, 1.23, 0.16], size: [0.08, 0.06, 0], sides: 6, color: PALETTE.brass, solid: false },
];

/** Cores of ancient ice, lying in a rack in the order they were drilled. */
const ICE_CORES: Block[] = [
  ...[-1, 1].map((side): Block => ({
    at: [0, 0, (side * RACK.length) / 2], size: [0.5, 1.6, 0.1], color: PALETTE.woodDark,
  })),
  ...[0.35, 0.85, 1.35].flatMap((y, shelf): Block[] => [
    { at: [0, y - 0.07, 0], size: [0.5, 0.07, RACK.length], color: PALETTE.wood },
    ...[-0.13, 0.11].flatMap((x, index): Block[] => {
      const split = 0.5 + ((shelf * 2 + index) % 4) * 0.28;
      const core = (from: number, to: number, color: string): Block => ({
        at: [x, y + 0.09, from], size: [0.18, to - from, 0], sides: 7, tilt: [Math.PI / 2, 0], color, solid: false,
      });
      const [start, end] = [-0.9, 0.9];
      return [
        core(start, start + split, PALETTE.ice),
        core(start + split, start + split + 0.07, PALETTE.brass),
        core(start + split + 0.07, end, PALETTE.iceLight),
      ];
    }),
  ]),
];

/** A hand-drawn map of the valley, pinned to the wall. North is up. */
const CHART: Block[] = [
  { at: [0, 0, 0], size: [1.7, 1.2, 0.05], color: PALETTE.woodDark, solid: false },
  { at: [0, 0.06, 0.02], size: [1.58, 1.08, 0.05], color: PALETTE.canvas, solid: false },
  { at: [-0.3, 0.6, 0.045], size: [0.62, 0.03, 0], sides: 9, tilt: [Math.PI / 2, 0], color: PALETTE.ice, solid: false },
  { at: [0.28, 0.66, 0.045], size: [0.11, 0.11, 0.03], color: PALETTE.canvasShade, solid: false },
  { at: [0.6, 0.42, 0.045], size: [0.16, 0.16, 0.03], taper: 0.1, color: PALETTE.frostRock, solid: false },
  ...[[0.28, 0.5], [0.36, 0.38], [0.48, 0.34], [0.56, 0.38]].map(([x, y]): Block => ({
    at: [x, y, 0.045], size: [0.04, 0.04, 0.03], color: PALETTE.ink, solid: false,
  })),
  { at: [0.08, 0.14, 0.045], size: [0.13, 0.03, 0], sides: 8, tilt: [Math.PI / 2, 0], color: PALETTE.scarf, solid: false },
];

const RADIO: Block[] = [
  { at: [0, 0, 0], size: [0.72, 0.4, 0.34], color: PALETTE.steel },
  { at: [-0.14, 0.1, 0.16], size: [0.34, 0.22, 0.04], color: PALETTE.ink, solid: false },
  { at: [0.2, 0.22, 0.16], size: [0.13, 0.05, 0], sides: 8, tilt: [Math.PI / 2, 0], color: PALETTE.brass, solid: false },
  { at: [0.2, 0.08, 0.16], size: [0.08, 0.05, 0], sides: 8, tilt: [Math.PI / 2, 0], color: PALETTE.brass, solid: false },
  { at: [0.3, 0.4, -0.1], size: [0.02, 0.6, 0.02], color: PALETTE.steelDark, solid: false },
];

function Stove({ lit, onToggle }: { lit: boolean; onToggle: () => void }) {
  return (
    <Interactable
      id="frozen-outpost.stove"
      prompt={lit ? 'Put out the stove' : 'Light the stove'}
      position={[-2.6, 0, -1.83]}
      focusOffset={[0, 0.75, 0.2]}
      bodyRadius={0.8}
      markerOffset={0.75}
      sound={lit ? 'hush' : 'spark'}
      onInteract={onToggle}
    >
      <Blocks blocks={STOVE} />
      <group position={[0, 0.32, 0.05]} scale={0.6}>
        <Flames lit={lit} intensity={4} reach={8} />
      </group>
    </Interactable>
  );
}

/** One warm room: a bunk, a desk, a stove and a library of old ice. */
export function CabinInterior({ chimneyTop }: { chimneyTop: readonly [number, number, number] }) {
  const [fire, setFire] = useState(false);
  const pencils = useDisposable(() =>
    merge([
      place(paint(new CylinderGeometry(0.06, 0.05, 0.12, 7), PALETTE.scarf), { at: [0.62, DESK.top + 0.06, -2.25] }),
      ...[0, 1, 2].map((index) =>
        place(paint(new CylinderGeometry(0.01, 0.01, 0.2, 4), PALETTE.podTrim), {
          at: [0.6 + index * 0.02, DESK.top + 0.17, -2.25], rotate: [index * 0.15 - 0.15, 0, 0.1 - index * 0.12],
        }),
      ),
    ]),
  );

  return (
    <>
      <Blocks blocks={FURNITURE} />
      <mesh geometry={pencils} material={facetMaterial} castShadow />
      <Stove lit={fire} onToggle={() => setFire(!fire)} />
      <Smoke position={chimneyTop} rising={fire} />
      {/* Over the edge of the bunk */}
      <Find item="scarf" id="frozen-outpost.scarf" position={[-2.54, 0.68, 1.1]} rotation={Math.PI / 2} />
      <Lantern id="frozen-outpost.lantern" position={[-0.9, 2, 0.4]} intensity={5} startsLit />
      <Inspectable
        id="frozen-outpost.radio"
        prompt="Listen to the radio"
        position={[2.05, DESK.top, -2.15]}
        rotation={-0.2}
        focusOffset={[0, 0.25, 0.1]}
        bodyRadius={0.6}
        markerOffset={0.45}
        inspection={{
          title: 'The radio',
          text: [
            'Soft static. Then, a long way off, somebody reading out the weather: light rain over the ruins, clear skies on the frontier, two moons tonight.',
            'They finish the way they must finish every night. “And at the outpost, snow. Sleep well, whoever is there.”',
          ],
        }}
      >
        <Blocks blocks={RADIO} />
      </Inspectable>
      <Inspectable
        id="frozen-outpost.ice-cores"
        prompt="Study the ice cores"
        position={[RACK.x, 0, RACK.z]}
        focusOffset={[-0.1, 1.05, 0]}
        bodyRadius={0.7}
        markerOffset={0.75}
        inspection={{
          title: 'The ice cores',
          text: [
            'Six long cylinders of ice, each year a thin pale line. The oldest fell as snow before there was a lake.',
            'Every core has one golden band at a different depth. The label says: “Not ash. Not pollen. It glows a little if you hum.”',
          ],
        }}
      >
        <Blocks blocks={ICE_CORES} />
      </Inspectable>
      <Inspectable
        id="frozen-outpost.chart"
        prompt="Look at the chart"
        position={[-0.65, 1, -2.49]}
        focusOffset={[0, 0.6, 0.1]}
        bodyRadius={0.6}
        markerOffset={0.75}
        inspection={{
          title: 'The valley chart',
          text: [
            'The lake, the cabin and the portal, drawn in careful pencil. A dotted line leaves the main path and climbs the eastern mountain.',
            'At the top of it, someone has drawn a little bench and written: “Go at any hour. Bring something warm.”',
          ],
        }}
      >
        <Blocks blocks={CHART} />
      </Inspectable>
    </>
  );
}
