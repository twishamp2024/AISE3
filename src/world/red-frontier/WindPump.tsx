import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import { BoxGeometry, CylinderGeometry, type Group, type Mesh } from 'three';
import { merge, paint, place, taperedBox } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { damp, moveTowards } from '@/lib/math';
import { SoundSource } from '@/systems/audio/SoundSource';
import { Interactable } from '@/systems/interaction/Interactable';
import { Blocks, type Block } from '@/world/shared/Blocks';

const HUB = 7.4;
const BLADES = 12;
/** Radians per second once the wheel is up to speed. */
const FULL_SPEED = 1.5;
/** Seconds for the pump to fill the trough. */
const FILL_TIME = 14;

const TROUGH = { x: -2.5, width: 1.1, length: 2.5, height: 0.62 };

/** Legs lean in towards the hub, with braces between them. */
const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]): Block => ({
  at: [x * 0.95, -0.4, z * 0.95],
  size: [0.17, HUB + 0.3, 0.17],
  tilt: [-z * 0.1, x * 0.1],
  color: PALETTE.woodDark,
}));
const braces = [1.6, 3.4, 5.1].flatMap((y): Block[] => {
  const reach = 0.95 - (y + 0.4) * 0.1;
  return [-1, 1].flatMap((side): Block[] => [
    { at: [0, y, side * reach], size: [reach * 2, 0.1, 0.08], color: PALETTE.wood, solid: false },
    { at: [side * reach, y, 0], size: [0.08, 0.1, reach * 2], color: PALETTE.wood, solid: false },
  ]);
});

const { x: TX, width: W, length: L, height: TH } = TROUGH;
const PUMP: Block[] = [
  ...legs,
  ...braces,
  { at: [0, -0.3, 0], size: [0.7, 0.9, 0.7], sides: 8, color: PALETTE.steel },
  { at: [0, 0.6, 0], size: [0.16, HUB - 0.9, 0.16], sides: 6, color: PALETTE.rustedSteel },
  // Pipe to the trough
  { at: [-1.1, 0.85, 0], size: [2.2, 0.12, 0.12], color: PALETTE.rustedSteel, solid: false },
  // Trough
  { at: [TX, -0.2, 0], size: [W, 0.32, L], color: PALETTE.adobeShade },
  { at: [TX - W / 2 + 0.07, 0, 0], size: [0.14, TH, L], color: PALETTE.adobe },
  { at: [TX + W / 2 - 0.07, 0, 0], size: [0.14, TH, L], color: PALETTE.adobe },
  { at: [TX, 0, L / 2 - 0.07], size: [W, TH, 0.14], color: PALETTE.adobe },
  { at: [TX, 0, -L / 2 + 0.07], size: [W, TH, 0.14], color: PALETTE.adobe },
];

function wheelGeometry() {
  return merge([
    ...Array.from({ length: BLADES }, (_, index) => {
      const angle = (index / BLADES) * Math.PI * 2;
      const blade = place(
        paint(taperedBox([0.24, 0.04], [0.56, 0.04], 1.15), index % 3 ? PALETTE.canvas : PALETTE.canvasShade),
        { at: [0, 0, 0], rotate: [0, 0.45, 0] },
      );
      return place(place(blade, { at: [0, 0.4, 0] }), { rotate: [0, 0, angle] });
    }),
    ...Array.from({ length: BLADES }, (_, index) => {
      const angle = ((index + 0.5) / BLADES) * Math.PI * 2;
      return place(paint(new BoxGeometry(0.62, 0.05, 0.05), PALETTE.steelDark), {
        at: [Math.sin(angle) * 1.12, Math.cos(angle) * 1.12, 0.02],
        rotate: [0, 0, -angle],
      });
    }),
    place(paint(new CylinderGeometry(0.16, 0.2, 0.3, 8), PALETTE.rustedSteel), { rotate: [Math.PI / 2, 0, 0] }),
  ]);
}

const tailGeometry = () =>
  merge([
    place(paint(new BoxGeometry(0.1, 0.1, 2.3), PALETTE.woodDark), { at: [0, 0, -1] }),
    place(paint(new BoxGeometry(0.05, 0.85, 0.95), PALETTE.turquoise), { at: [0, 0.1, -2.3] }),
  ]);

/** A wind pump whose brake still works. Letting it turn fills the trough. */
export function WindPump({ position }: { position: readonly [number, number, number] }) {
  const [running, setRunning] = useState(false);
  const wheel = useRef<Group>(null);
  const water = useRef<Mesh>(null);
  const stream = useRef<Mesh>(null);
  const motion = useRef({ speed: 0, level: 0 });

  const blades = useDisposable(wheelGeometry);
  const tail = useDisposable(tailGeometry);
  const lever = useDisposable(() =>
    merge([
      place(paint(new BoxGeometry(0.07, 0.85, 0.07), PALETTE.steelDark), { at: [0, 0.4, 0] }),
      place(paint(new BoxGeometry(0.13, 0.2, 0.13), PALETTE.canvasShade), { at: [0, 0.88, 0] }),
    ]),
  );
  const surface = useDisposable(() => paint(new BoxGeometry(W - 0.28, 0.03, L - 0.28), PALETTE.water));
  const falling = useDisposable(() => paint(new CylinderGeometry(0.045, 0.06, 0.6, 5), PALETTE.glass));

  useFrame((_, delta) => {
    const state = motion.current;
    state.speed = damp(state.speed, running ? FULL_SPEED : 0, 0.8, delta);
    const pumping = state.speed > FULL_SPEED * 0.4;
    if (pumping) state.level = moveTowards(state.level, 1, delta / FILL_TIME);
    if (wheel.current) wheel.current.rotation.z -= state.speed * delta;
    if (water.current) {
      water.current.visible = state.level > 0.02;
      water.current.position.y = 0.13 + state.level * 0.38;
    }
    if (stream.current) stream.current.visible = pumping;
  });

  return (
    <group position={position as [number, number, number]}>
      <Blocks blocks={PUMP} />
      <group position={[0, HUB, 0]} rotation-y={0.35}>
        <mesh geometry={tail} material={facetMaterial} castShadow />
        <group ref={wheel} position-z={0.55}>
          <mesh geometry={blades} material={facetMaterial} castShadow />
        </group>
      </group>
      <mesh ref={water} geometry={surface} material={facetMaterial} position={[TX, 0.13, 0]} visible={false} receiveShadow />
      <mesh ref={stream} geometry={falling} material={facetMaterial} position={[-2.2, 0.58, 0]} visible={false} />
      <SoundSource loop="windPump" active={running} position={[-1.2, 1.6, 0]} level={0.22} reach={20} ease={3} windsUp />
      <Interactable
        id="red-frontier.wind-pump"
        prompt={running ? 'Set the brake' : 'Release the brake'}
        position={[0, 0, 1.35]}
        focusOffset={[0, 0.9, 0]}
        bodyRadius={0.5}
        sound="clunk"
        onInteract={() => setRunning(!running)}
      >
        <mesh geometry={lever} material={facetMaterial} rotation-x={running ? 0.5 : -0.25} castShadow />
      </Interactable>
    </group>
  );
}
