import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { BoxGeometry, CylinderGeometry, TorusGeometry, type Group } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { damp } from '@/lib/math';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Interactable } from '@/systems/interaction/Interactable';
import { Find } from '@/systems/inventory/Find';
import { useBagStore } from '@/systems/inventory/bagStore';
import { beginRest } from '@/systems/resting/rester';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { wallBlocks } from '@/world/shared/walls';
import { CONTROL_ROOM, FLOOR, STAIRS } from './factoryLayout';
import { ConsoleScreen } from './transport/ConsoleScreen';
import { sitToUseConsole, STOOL as TRAVEL_STOOL } from './transport/driver';
import { useFactoryStore } from './transport/factoryStore';
import { STOOL } from './transport/stoolRest';

const { minX, maxX, minZ, maxZ, floor, height } = CONTROL_ROOM;
const PANEL = { color: PALETTE.gateEdge };

const raise = (blocks: Block[], by: number) =>
  blocks.map((block): Block => ({ ...block, at: [block.at[0], block.at[1] + by, block.at[2]] }));

const steps = Array.from({ length: STAIRS.steps }, (_, index) => {
  const x = STAIRS.bottom + index * STAIRS.tread;
  return blockSpanning([x, x + STAIRS.tread], [FLOOR, FLOOR + (index + 1) * STAIRS.rise], [minZ, minZ + STAIRS.width], {
    color: index % 2 ? PALETTE.steel : PALETTE.steelDark,
  });
});

const railLength = Math.hypot(STAIRS.steps * STAIRS.tread, floor - FLOOR);
const railAngle = Math.atan2(floor - FLOOR, STAIRS.steps * STAIRS.tread);
const RAIL_Z = minZ + STAIRS.width + 0.05;

const ROOM: Block[] = [
  ...steps,
  {
    at: [(STAIRS.bottom + minX) / 2, (FLOOR + floor) / 2 + 0.9, RAIL_Z], size: [railLength, 0.08, 0.08],
    tilt: [0, railAngle], color: PALETTE.petalGold, solid: false,
  },
  ...[0, 2, 4, 6].map((index): Block => ({
    at: [STAIRS.bottom + (index + 0.5) * STAIRS.tread, FLOOR, RAIL_Z],
    size: [0.08, (index + 1) * STAIRS.rise + 0.82, 0.08], color: PALETTE.petalGold, solid: false,
  })),
  // Platform and the posts that carry it
  blockSpanning([minX, maxX], [floor - 0.25, floor], [minZ, maxZ], { color: PALETTE.woodDark }),
  blockSpanning([minX - 0.06, maxX], [floor - 0.4, floor - 0.02], [maxZ - 0.02, maxZ + 0.1], { color: PALETTE.petalGold, solid: false }),
  { at: [minX + 0.15, FLOOR, maxZ - 0.15], size: [0.24, floor - 0.35, 0.24], color: PALETTE.steelDark },
  { at: [(minX + maxX) / 2, FLOOR, maxZ - 0.15], size: [0.24, floor - 0.35, 0.24], color: PALETTE.steelDark },
  // Walls with a door at the head of the stairs, and windows over the hall
  ...raise(
    [
      ...wallBlocks({
        along: 'z', from: minZ, to: maxZ, at: minX + 0.08, thickness: 0.16, height, footing: 0, look: PANEL,
        openings: [
          { from: minZ, to: minZ + STAIRS.width, top: 2.12 },
          { from: -3.7, to: -2.1, sill: 1, top: 2 },
        ],
      }),
      ...wallBlocks({
        along: 'x', from: minX + 0.16, to: maxX, at: maxZ - 0.08, thickness: 0.16, height, footing: 0, look: PANEL,
        openings: [{ from: 7.6, to: 11.2, sill: 1, top: 2 }],
      }),
    ],
    floor,
  ),
  blockSpanning([minX - 0.1, maxX], [floor + height, floor + height + 0.14], [minZ, maxZ + 0.1], {
    color: ({ normal }) => (normal.y < -0.5 ? PALETTE.limewash : PALETTE.steelDark),
  }),
  // Console under the long window
  { at: [9.4, floor, -2.15], size: [3.3, 0.82, 0.7], color: PALETTE.gateShade },
  { at: [9.4, floor + 0.82, -2.15], size: [3.3, 0.1, 0.72], tilt: [0.16, 0], color: PALETTE.gate, solid: false },
  ...[-1.2, -0.85, -0.5, 0.5, 0.85, 1.2].map((x, index): Block => ({
    at: [9.4 + x, floor + 0.9, -2.12], size: [0.12, 0.08, 0.12], sides: 7,
    color: [PALETTE.scarf, PALETTE.canvas, PALETTE.canvasShade][index % 3], solid: false,
  })),
  // Stool
  { at: [STOOL.x, floor, STOOL.z], size: [0.14, 0.45, 0.14], sides: 6, color: PALETTE.steelDark, solid: false },
  { at: [STOOL.x, floor + 0.45, STOOL.z], size: [0.46, 0.09, 0.46], sides: 9, color: PALETTE.canvasShade },
  // Drawing table beside the east window
  { at: [11.05, floor, -4], size: [0.7, 0.78, 1.5], color: PALETTE.wood },
  // Switchboard on the back wall
  blockSpanning([8.1, 10.2], [floor + 0.5, floor + 2.05], [minZ, minZ + 0.2], { color: PALETTE.gateShade }),
  // Lockers below, with one door ajar
  ...Array.from({ length: 7 }, (_, index): Block => ({
    at: [7.7 + index * 0.58, FLOOR, minZ + 0.28], size: [0.55, 1.95, 0.5],
    color: index === 4 ? PALETTE.ink : index % 2 ? PALETTE.scarf : PALETTE.gateEdge,
  })),
  { at: [9.8, FLOOR + 0.06, minZ + 0.76], size: [0.05, 1.84, 0.5], yaw: -0.35, color: PALETTE.gateEdge, solid: false },
  { at: [9.4, FLOOR, -3.2], size: [2.6, 0.42, 0.4], color: PALETTE.wood },
];

const GAUGES = [8.5, 9.15] as const;
const GAUGE_Y = floor + 1.62;
const BOARD_Z = minZ + 0.22;
const SWITCH = { x: 9.78, y: floor + 1.15 };

/** Dials, a plan and everything else too small to bump into. */
function details() {
  const dial = (x: number) => [
    place(paint(new CylinderGeometry(0.2, 0.2, 0.06, 10).rotateX(Math.PI / 2), PALETTE.petalWhite), { at: [x, GAUGE_Y, BOARD_Z] }),
    place(paint(new TorusGeometry(0.21, 0.035, 4, 10), PALETTE.brass), { at: [x, GAUGE_Y, BOARD_Z + 0.02] }),
  ];
  const ring = (x: number, z: number, color: string) =>
    place(paint(new TorusGeometry(0.075, 0.013, 3, 10).rotateX(Math.PI / 2), color), { at: [x, floor + 0.812, z] });
  return merge([
    ...GAUGES.flatMap(dial),
    place(paint(new BoxGeometry(0.3, 0.56, 0.05), PALETTE.steel), { at: [SWITCH.x, SWITCH.y, BOARD_Z] }),
    // The plan: five rings in white, and one only in pencil
    place(paint(new BoxGeometry(0.58, 0.015, 1.15), PALETTE.gateShade), { at: [11.02, floor + 0.792, -4] }),
    ...[-4.36, -4, -3.64].flatMap((z, index) => [
      ring(10.9, z, PALETTE.petalWhite),
      ring(11.14, z, index === 2 ? PALETTE.gate : PALETTE.petalWhite),
    ]),
    place(paint(new BoxGeometry(0.02, 0.02, 0.2), PALETTE.petalGold), { at: [11.2, floor + 0.81, -3.4], rotate: [0, 0.5, 0] }),
  ]);
}

/**
 * The stool, once the compass is off it, and the console in front. The console
 * only works for someone sitting at it, so choosing it sits the explorer down first.
 */
function Seat() {
  const free = useBagStore((state) => state.found.includes('compass'));
  const seated = useFactoryStore((state) => state.phase !== 'idle');
  if (!free || seated) return null;
  return (
    <>
      <Interactable
        id="iron-district.stool"
        prompt="Sit on the stool"
        position={[STOOL.x, floor, STOOL.z]}
        focusOffset={[0, STOOL.seat, 0]}
        reach={1.9}
        bodyRadius={0.3}
        markerOffset={0.35}
        onInteract={() => beginRest(TRAVEL_STOOL)}
      >
        {null}
      </Interactable>
      <Interactable
        id="iron-district.console-seat"
        prompt="Sit down at the console"
        position={[9.4, floor + 0.86, -2.15]}
        focusOffset={[0, 0.1, 0]}
        bodyRadius={0.5}
        markerOffset={0.4}
        onInteract={() => sitToUseConsole(beginRest)}
      >
        {null}
      </Interactable>
    </>
  );
}

interface ControlRoomProps {
  running: boolean;
  onSwitch: () => void;
}

/** Overlooks the hall. The main switch still works. */
export function ControlRoom({ running, onSwitch }: ControlRoomProps) {
  const needles = useRef<(Group | null)[]>([]);
  const lever = useRef<Group>(null);
  const level = useRef(0);

  const parts = useDisposable(details);
  const needle = useDisposable(() => place(paint(new BoxGeometry(0.025, 0.16, 0.02), PALETTE.ink), { at: [0, 0.06, 0] }));
  const handle = useDisposable(() =>
    merge([
      place(paint(new BoxGeometry(0.07, 0.07, 0.36), PALETTE.steelDark), { at: [0, 0, 0.18] }),
      place(paint(new BoxGeometry(0.24, 0.11, 0.11), PALETTE.canvasShade), { at: [0, 0, 0.36] }),
    ]),
  );
  const lights = useDisposable(() =>
    merge([
      ...[8.35, 8.6, 8.85, 9.1, 9.35].map((x, index) =>
        place(paint(new BoxGeometry(0.13, 0.08, 0.03), [PALETTE.leafLight, PALETTE.lamp][index % 2]), {
          at: [x, floor + 0.95, BOARD_Z],
        }),
      ),
      place(paint(new CylinderGeometry(0.2, 0.16, 0.06, 8), PALETTE.petalWhite), { at: [9.3, floor + height - 0.06, -3.6] }),
    ]),
  );

  useFrame(({ clock }, delta) => {
    level.current = damp(level.current, running ? 1 : 0, 1.1, delta);
    const tremble = Math.sin(clock.elapsedTime * 5) * 0.03 * level.current;
    needles.current.forEach((mesh, index) => {
      if (mesh) mesh.rotation.z = 1.9 - level.current * (index ? 2.3 : 2.9) + tremble;
    });
    if (lever.current) lever.current.rotation.x = damp(lever.current.rotation.x, running ? 0.75 : -0.75, 9, delta);
  });

  return (
    <>
      <Blocks blocks={ROOM} />
      <mesh geometry={parts} material={facetMaterial} receiveShadow />
      <mesh geometry={lights} material={radiantMaterial} visible={running} />
      <pointLight color={PALETTE.lamp} intensity={running ? 4 : 0} distance={7} position={[9.3, floor + 1.7, -3.6]} />
      {GAUGES.map((x, index) => (
        <group key={x} ref={(group) => void (needles.current[index] = group)} position={[x, GAUGE_Y, BOARD_Z + 0.045]}>
          <mesh geometry={needle} material={facetMaterial} />
        </group>
      ))}
      {/* Somebody left it on the stool */}
      <Find item="compass" id="iron-district.compass" position={[STOOL.x, floor + 0.558, STOOL.z]} rotation={0.5} />
      <Seat />
      <ConsoleScreen />
      <Interactable
        id="iron-district.main-switch"
        prompt={running ? 'Switch off the power' : 'Switch on the power'}
        position={[SWITCH.x, SWITCH.y, BOARD_Z]}
        focusOffset={[0, 0, 0.2]}
        bodyRadius={0.45}
        sound="clunk"
        onInteract={onSwitch}
      >
        <group ref={lever} rotation-x={-0.75}>
          <mesh geometry={handle} material={facetMaterial} castShadow />
        </group>
      </Interactable>
      <Inspectable
        id="iron-district.plan"
        prompt="Read the plan"
        focusOffset={[10.9, floor + 0.85, -4]}
        bodyRadius={0.5}
        markerOffset={0.4}
        home="iron-district"
        inspection={{
          title: 'The plan on the drawing table',
          text: [
            'Five rings are inked in white, each with a tick and the name of a place. This yard is one of them.',
            'The sixth is only in pencil. Where the name should go, someone has written: “Ask whoever turns up.”',
          ],
        }}
      >
        {null}
      </Inspectable>
      <Inspectable
        id="iron-district.lockers"
        prompt="Look in the open locker"
        focusOffset={[10.02, FLOOR + 1.2, minZ + 0.6]}
        bodyRadius={0.5}
        markerOffset={0.5}
        home="iron-district"
        inspection={{
          title: 'The open locker',
          text: [
            'A folded apron, a tin mug and a postcard of a red desert with a wind pump in it.',
            'On the back: “They let anyone walk through, once the gates were done. So we did. Come and find us.”',
          ],
        }}
      >
        {null}
      </Inspectable>
    </>
  );
}
