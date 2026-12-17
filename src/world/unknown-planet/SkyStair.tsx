import { CuboidCollider } from '@react-three/rapier';
import { ConeGeometry, OctahedronGeometry, TorusGeometry } from 'three';
import { merge, paint, place, roughen } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Find } from '@/systems/inventory/Find';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { LOOKOUT, SLAB, SLABS, STAIR } from './structuresLayout';

const BLOCKS: Block[] = [
  ...SLABS.map(({ at: [x, z], top, angle }): Block => ({
    at: [x, top - SLAB.thick, z],
    size: [SLAB.wide, SLAB.thick, SLAB.deep],
    yaw: -angle,
    color: ({ normal }) => (normal.y > 0.5 ? PALETTE.builderPearl : PALETTE.builder),
  })),
  {
    at: [LOOKOUT.x, LOOKOUT.top - 0.35, LOOKOUT.z],
    size: [LOOKOUT.radius * 2, 0.35, 0],
    sides: 8,
    color: ({ normal }) => (normal.y > 0.5 ? PALETTE.builderPearl : PALETTE.builder),
  },
];

/** The ringed planet's direction, so that the ring on the lookout frames it. */
const TO_PLANET = Math.atan2(-130, -360);
const RING_DISTANCE = 1.9;
const RING_HEIGHT = 2.4;

/** Crystals under the stair, as if they were what keeps it up. */
const crystalsGeometry = () =>
  merge([
    ...SLABS.map(({ at: [x, z], top }) =>
      place(paint(new OctahedronGeometry(0.16), PALETTE.alienGlow, 0.05), {
        at: [x, top - SLAB.thick - 0.12, z],
        scale: [1, 1.5, 1],
      }),
    ),
    place(paint(new OctahedronGeometry(0.5), PALETTE.alienGlow, 0.05), {
      at: [LOOKOUT.x, LOOKOUT.top - 2.75, LOOKOUT.z],
      scale: [0.7, 1.3, 0.7],
    }),
  ]);

/** A slow stair into the air, with one good view at the top. */
export function SkyStair() {
  const crystals = useDisposable(crystalsGeometry);
  const keel = useDisposable(() =>
    place(paint(roughen(new ConeGeometry(2.3, 2, 7, 2), 0.16, 33), PALETTE.builderDeep), {
      at: [LOOKOUT.x, LOOKOUT.top - 1.35, LOOKOUT.z],
      rotate: [Math.PI, 0, 0],
    }),
  );
  const ring = useDisposable(() =>
    merge([
      paint(new TorusGeometry(1.15, 0.14, 5, 9), PALETTE.builder),
      ...[0, 1, 2].map((index) => {
        const angle = (index / 3) * Math.PI * 2 + Math.PI / 2;
        return place(paint(new OctahedronGeometry(0.2), PALETTE.builderPearl), {
          at: [Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 0],
        });
      }),
    ]),
  );
  const inlay = useDisposable(() => paint(new TorusGeometry(1.02, 0.035, 4, 9), PALETTE.alienGlow, 0));

  return (
    <group position={[STAIR.x, STAIR.height, STAIR.z]}>
      <Blocks blocks={BLOCKS} />
      <mesh geometry={keel} material={facetMaterial} castShadow />
      <mesh geometry={crystals} material={radiantMaterial} />
      <Find
        item="seed"
        id="unknown-planet.seed"
        position={[
          LOOKOUT.x - Math.sin(TO_PLANET) * RING_DISTANCE,
          LOOKOUT.top + 1.35,
          LOOKOUT.z - Math.cos(TO_PLANET) * RING_DISTANCE,
        ]}
        floats
      />
      <Inspectable
        id="unknown-planet.sky-ring"
        prompt="Look through the ring"
        position={[
          LOOKOUT.x + Math.sin(TO_PLANET) * RING_DISTANCE,
          LOOKOUT.top,
          LOOKOUT.z + Math.cos(TO_PLANET) * RING_DISTANCE,
        ]}
        rotation={TO_PLANET}
        focusOffset={[0, RING_HEIGHT, 0]}
        reach={3.6}
        bodyRadius={1.1}
        inspection={{
          title: 'Through the ring',
          text: [
            'From the middle of the platform, the great ringed planet sits exactly inside the circle. Somebody measured this.',
            'It must have taken them years of evenings. You can picture them up here together, arguing happily about one more step to the left.',
          ],
        }}
      >
        <group position-y={RING_HEIGHT}>
          <mesh geometry={ring} material={facetMaterial} castShadow />
          <mesh geometry={inlay} material={radiantMaterial} />
        </group>
        <CuboidCollider
          args={[1.2, 1.2, 0.15]}
          position={[0, 1.2, 0]}
          collisionGroups={ColliderGroup.solid}
        />
      </Inspectable>
    </group>
  );
}
