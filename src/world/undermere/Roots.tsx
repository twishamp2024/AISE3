import { useFrame } from '@react-three/fiber';
import { CylinderCollider } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import { CatmullRomCurve3, ConeGeometry, Matrix4, TubeGeometry, Vector3, type InstancedMesh } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { damp, lerp } from '@/lib/math';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { playerState } from '@/systems/player/playerState';
import { ROOTS } from './layout';
import { ceiling } from './terrain';

/* Here y = 0 is the ground. The roots come down in a ring that is open towards the lake, at +Z. */

const RING = 4.3;
const FEET = [0.85, 1.65, 2.4, 3.15, 3.9, 4.65, 5.45].map((angle) => ({
  angle, x: Math.sin(angle) * RING, z: Math.cos(angle) * RING, thick: 0.34 + Math.abs(Math.sin(angle * 7)) * 0.2,
}));
const TOP = ceiling(ROOTS.x, ROOTS.z) - ROOTS.height;
const THREADS = 70;

function rootsGeometry() {
  return merge(
    FEET.flatMap(({ angle, x, z, thick }, index) => {
      const bend = (index % 2 ? 1 : -1) * 0.9;
      const along = (out: number, y: number, aside = 0) =>
        new Vector3(Math.sin(angle) * RING * out + Math.cos(angle) * aside, y, Math.cos(angle) * RING * out - Math.sin(angle) * aside);
      const main = new CatmullRomCurve3([along(0.12, TOP + 0.8), along(0.55, TOP * 0.82, bend), along(1.02, TOP * 0.4, bend * 0.4), along(1, -0.5)]);
      const fine = new CatmullRomCurve3([along(0.55, TOP * 0.82, bend), along(0.8, TOP * 0.6, bend + 0.8), along(0.72, TOP * 0.36, bend + 1)]);
      const color = index % 3 ? PALETTE.mereRoot : PALETTE.woodDark;
      return [
        paint(new TubeGeometry(main, 8, thick, 6), color, 0.05),
        paint(new TubeGeometry(fine, 5, thick * 0.3, 4), PALETTE.mereRoot, 0.05),
        // Splayed toes where it meets the ground
        ...[-0.7, 0.2, 1].map((turn) =>
          place(paint(new ConeGeometry(thick * 0.7, 1.3, 5), color, 0.05), {
            at: [x + Math.sin(angle + turn) * 0.4, 0.05, z + Math.cos(angle + turn) * 0.4], rotate: [1.25, angle + turn, 0, ],
          }),
        ),
      ];
    }),
  );
}

/** Threads of light that come down to anyone who keeps still, and draw up when they move. */
function GlowThreads() {
  const mesh = useRef<InstancedMesh>(null);
  const trust = useRef(0.3);
  const thread = useDisposable(() =>
    merge([
      place(paint(new ConeGeometry(0.012, 1, 3), PALETTE.mereMossLight), { at: [0, -0.5, 0] }),
      place(paint(new ConeGeometry(0.045, 0.09, 4), PALETTE.mereGlow, 0.05), { at: [0, -1, 0] }),
    ]),
  );
  const { matrix, threads } = useMemo(() => {
    const random = createRandom(71);
    return {
      matrix: new Matrix4(),
      threads: Array.from({ length: THREADS }, () => {
        const [angle, reach] = [random() * Math.PI * 2, Math.sqrt(random()) * RING * 0.9];
        const [x, z] = [Math.sin(angle) * reach, Math.cos(angle) * reach];
        return { x, z, top: ceiling(ROOTS.x + x, ROOTS.z + z) - ROOTS.height + 0.1, low: 2.3 + random() * 2.4, phase: random() * 6 };
      }),
    };
  }, []);

  useFrame(({ clock }, dt) => {
    if (!mesh.current) return;
    const { position, speed } = playerState;
    const close = Math.hypot(position.x - ROOTS.x, position.z - ROOTS.z) < RING + 2;
    const target = close ? (speed > 0.4 ? 0.12 : 1) : 0.3;
    trust.current = damp(trust.current, target, target < trust.current ? 2.4 : 0.55, dt);
    threads.forEach(({ x, z, top, low, phase }, index) => {
      const sway = Math.sin(clock.elapsedTime * 0.7 + phase);
      const length = lerp(0.7, top - low, trust.current) + sway * 0.06;
      matrix.makeScale(1, length, 1);
      matrix.setPosition(x + sway * 0.03, top, z);
      mesh.current!.setMatrixAt(index, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[thread, radiantMaterial, THREADS]} frustumCulled={false} />;
}

/** The underside of a tree that stands far off in the desert. */
export function Roots() {
  const roots = useDisposable(rootsGeometry);
  return (
    <group position={[ROOTS.x, ROOTS.height, ROOTS.z]}>
      <mesh geometry={roots} material={facetMaterial} castShadow receiveShadow />
      {FEET.map(({ x, z, thick }) => (
        <CylinderCollider key={x} args={[1.6, thick + 0.12]} position={[x, 1.4, z]} collisionGroups={ColliderGroup.solid} />
      ))}
      <GlowThreads />
      <Inspectable
        id="undermere.roots"
        prompt="Look up at the roots"
        focusOffset={[0, 1.7, 0]}
        reach={2.6}
        inspection={{
          title: 'The other half of a tree',
          text: [
            'Somewhere above, a single tree stands alone in the sand, and travellers wonder how it lives. From here it is easy to see.',
            'Threads of light hang between the roots. They draw up when anyone moves, and come down again, slowly, to see who it was.',
          ],
        }}
      >
        {null}
      </Inspectable>
    </group>
  );
}
