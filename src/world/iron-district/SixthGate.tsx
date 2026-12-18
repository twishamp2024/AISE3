import { CuboidCollider } from '@react-three/rapier';
import { BoxGeometry, CylinderGeometry, TorusGeometry } from 'three';
import { merge, paint, place, taperedBox, type FacetInfo } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Blocks, blockSpanning, type Block } from '@/world/shared/Blocks';
import { FLOOR } from './factoryLayout';

const GATE = { x: 6.5, z: 2, yaw: -1, radius: 1.5, centerHeight: 1.95 };
const COLLARS = 6;
/** The last piece has not been lowered into place: where it goes, and how far above it hangs. */
const GAP = { from: (35 * Math.PI) / 180, length: (60 * Math.PI) / 180, lift: 0.62 };
const GAP_MIDDLE = GAP.from + GAP.length / 2;

/** The crane stands directly over the hanging piece. */
const HOOK = {
  x: GATE.x + Math.cos(GAP_MIDDLE) * GATE.radius * Math.cos(GATE.yaw),
  y: GATE.centerHeight + GATE.radius * Math.sin(GAP_MIDDLE) + GAP.lift + 0.3,
  z: GATE.z - Math.cos(GAP_MIDDLE) * GATE.radius * Math.sin(GATE.yaw),
};
const CRANE = { y: 5.1, north: -1.25, south: 5.35 };

const yellow = { color: PALETTE.petalGold, solid: false };
const BLOCKS: Block[] = [
  // Crane: two rails along the hall, a bridge, and the trolley it carries
  blockSpanning([2.4, 11.6], [CRANE.y - 0.2, CRANE.y], [CRANE.north - 0.1, CRANE.north + 0.1], { color: PALETTE.steelDark, solid: false }),
  blockSpanning([2.4, 11.6], [CRANE.y - 0.2, CRANE.y], [CRANE.south - 0.1, CRANE.south + 0.1], { color: PALETTE.steelDark, solid: false }),
  ...[CRANE.north, CRANE.south].map((z): Block => ({
    at: [2.6, FLOOR, z], size: [0.2, CRANE.y - 0.3, 0.2], color: PALETTE.steelDark,
  })),
  blockSpanning([HOOK.x - 0.2, HOOK.x + 0.2], [CRANE.y, CRANE.y + 0.38], [CRANE.north - 0.2, CRANE.south + 0.2], yellow),
  blockSpanning([HOOK.x - 0.35, HOOK.x + 0.35], [CRANE.y - 0.25, CRANE.y + 0.1], [HOOK.z - 0.3, HOOK.z + 0.3], { color: PALETTE.iron, solid: false }),
  { at: [HOOK.x, HOOK.y, HOOK.z], size: [0.04, CRANE.y - HOOK.y, 0.04], color: PALETTE.ink, solid: false },
  { at: [HOOK.x, HOOK.y - 0.06, HOOK.z], size: [0.2, 0.2, 0.2], color: PALETTE.petalGold, solid: false },
];

const CRADLE: Block[] = [
  { at: [0, 0, 0], size: [3.4, 0.22, 1.7], color: PALETTE.woodDark },
  { at: [-1.25, 0.22, 0], size: [0.6, 1.05, 1], taper: 0.7, color: PALETTE.wood },
  { at: [1.25, 0.22, 0], size: [0.6, 1.05, 1], taper: 0.7, color: PALETTE.wood },
];

const metal = ({ normal }: FacetInfo) =>
  normal.y > 0.5 ? PALETTE.gateEdge : normal.z > 0.2 ? PALETTE.gate : PALETTE.gateShade;

/** The same machine as every portal, but with room for one more destination. */
function gateParts() {
  const { radius } = GATE;
  const piece = (arc: number, from: number, sides: number, at: readonly [number, number, number]) =>
    place(paint(place(new TorusGeometry(radius, 0.27, 4, sides, arc), { rotate: [0, 0, from] }), metal), { at });
  const collars = Array.from({ length: COLLARS }, (_, index) => {
    const angle = GAP_MIDDLE + Math.PI / COLLARS + (index / COLLARS) * Math.PI * 2;
    return place(paint(taperedBox([0.46, 0.62], [0.38, 0.54], 0.28), index ? PALETTE.brass : PALETTE.canvas), {
      at: [Math.cos(angle) * (radius - 0.1), Math.sin(angle) * (radius - 0.1), 0],
      rotate: [0, 0, angle - Math.PI / 2],
    });
  });
  const hanging: [number, number, number] = [0, GAP.lift, 0];
  return merge([
    piece(Math.PI * 2 - GAP.length, GAP.from + GAP.length, 13, [0, 0, 0]),
    piece(GAP.length, GAP.from, 3, hanging),
    ...collars,
    // Sling
    place(paint(new CylinderGeometry(0.03, 0.03, 0.34, 4), PALETTE.ink), {
      at: [Math.cos(GAP_MIDDLE) * radius, Math.sin(GAP_MIDDLE) * radius + GAP.lift + 0.2, 0],
    }),
  ]);
}

/** One more gate than the Nexus has portals. */
export function SixthGate() {
  const gate = useDisposable(gateParts);
  const ladder = useDisposable(() =>
    merge([
      ...[-0.22, 0.22].map((x) => place(paint(new BoxGeometry(0.06, 2.7, 0.06), PALETTE.wood), { at: [x, 1.35, 0] })),
      ...[0.4, 0.8, 1.2, 1.6, 2, 2.4].map((y) => place(paint(new BoxGeometry(0.42, 0.05, 0.05), PALETTE.woodDark), { at: [0, y, 0] })),
    ]),
  );
  return (
    <>
      <Blocks blocks={BLOCKS} />
      <Inspectable
        home="iron-district"
        id="iron-district.sixth-gate"
        prompt="Look at the unfinished gate"
        position={[GATE.x, FLOOR, GATE.z]}
        rotation={GATE.yaw}
        focusOffset={[0, 1.6, 0.2]}
        reach={3.6}
        bodyRadius={1.4}
        markerOffset={0.5}
        inspection={{
          title: 'The unfinished gate',
          text: [
            'It is the same machine you arrived through, with one piece still hanging from the crane. Yours has five brass collars. This one has six, and the sixth is blank.',
            'The bolts for the last piece are laid out in a neat row, as if someone had only gone to wash their hands.',
          ],
        }}
      >
        <Blocks blocks={CRADLE} />
        <mesh geometry={gate} material={facetMaterial} position-y={GATE.centerHeight - FLOOR} castShadow receiveShadow />
        <mesh geometry={ladder} material={facetMaterial} position={[-0.9, 0, -1.25]} rotation-x={0.28} castShadow />
        <CuboidCollider args={[1.75, 1.8, 0.3]} position={[0, 1.8, 0]} collisionGroups={ColliderGroup.solid} />
      </Inspectable>
    </>
  );
}
