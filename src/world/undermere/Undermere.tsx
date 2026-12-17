import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending, ConeGeometry, CylinderGeometry, Matrix4, MeshBasicMaterial, OctahedronGeometry, type InstancedMesh,
} from 'three';
import { merge, paint, place } from '@/art/geometry';
import { radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { distanceToLine } from '@/lib/geometry2d';
import { gloomIn, shelterIn } from '@/world/well/passage';
import { WellEnd } from '@/world/well/WellEnd';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Boundary } from '@/world/shared/Boundary';
import { Ground } from '@/world/shared/Ground';
import { Grove } from '@/world/shared/Grove';
import { Instances, type Instance } from '@/world/shared/Instances';
import { Motes } from '@/world/shared/Motes';
import { grassGeometry, rockGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { Water } from '@/world/shared/Water';
import { Crossing } from './Crossing';
import { Island } from './Island';
import { Landing } from './Landing';
import { CROSSINGS, CRYSTALS, ISLAND, LANDING, MERE, RADIUS, SITES, WATER } from './layout';
import { LiftingWheel } from './LiftingWheel';
import { Mural } from './Mural';
import { Roots } from './Roots';
import { ceiling, distanceToPath, FLOOR, height, ROOF } from './terrain';
import { Village } from './Village';
import { shelterAt } from './villageLayout';

const ATMOSPHERE: AtmosphereSpec = {
  sky: { top: PALETTE.mereRockDeep, middle: PALETTE.mereRockDeep, horizon: PALETTE.mereRockDeep },
  haze: { color: '#2d3a6c', near: 24, far: 105 },
  sun: { color: '#c4e4ff', intensity: 0.75 },
  ambient: { sky: '#aab9f2', ground: '#6a66a6', intensity: 1.9 },
  shelter: (x, y, z) => shelterAt(x, y, z) || shelterIn('bottom', x, y, z),
  gloom: (x, y, z) => gloomIn('bottom', x, y, z),
};

/** Long stones that grow from the roof, some with a light at the tip. */
const hangingStoneGeometry = () =>
  merge([
    place(paint(new ConeGeometry(0.62, 3, 6), PALETTE.mereRock, 0.05), { at: [0, -1.2, 0], rotate: [Math.PI, 0, 0] }),
    place(paint(new ConeGeometry(0.34, 1.7, 5), PALETTE.mereRoof, 0.05), { at: [0.6, -0.6, 0.2], rotate: [Math.PI, 0, 0] }),
    place(paint(new ConeGeometry(0.26, 1.2, 5), PALETTE.mereRockLight, 0.05), { at: [-0.45, -0.4, -0.4], rotate: [Math.PI, 0, 0] }),
  ]);

/** Amber glass, warm to stand beside. */
const crystalGeometry = () =>
  merge(
    [[0, 0, 1.9, 0], [0.42, 0.2, 1.25, 0.34], [-0.4, 0.24, 1.1, -0.4], [0.08, -0.45, 0.85, 0.2]].map(([x, z, tall, lean], index) =>
      place(
        merge([
          place(paint(new CylinderGeometry(0.19, 0.24, tall, 6), index % 2 ? PALETTE.mereAmberDeep : PALETTE.mereAmber, 0.09), { at: [0, tall / 2 - 0.15, 0] }),
          place(paint(new ConeGeometry(0.19, 0.36, 6), PALETTE.mereMoon, 0.07), { at: [0, tall + 0.03, 0] }),
        ]),
        { at: [x, 0, z], rotate: [z * 0.5, 0, -lean] },
      ),
    ),
  );

/** Reeds with a lamp at the end of every other one. */
const reedGeometry = () =>
  merge(
    [0, 1, 2, 3].map((index) => {
      const [tall, turn] = [1.15 - index * 0.17, index * 1.7];
      return place(paint(new ConeGeometry(0.03, tall, 4), PALETTE.mereMossLight), {
        at: [Math.cos(turn) * 0.16, tall / 2, Math.sin(turn) * 0.16], rotate: [Math.sin(turn) * 0.14, 0, -Math.cos(turn) * 0.14],
      });
    }),
  );

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 0, radius: RADIUS },
  distanceToPath,
  clear: SITES,
  minHeight: 0.3,
};

const clearOfCrossings = ({ position: [x, , z] }: Instance) =>
  CROSSINGS.every((line) => distanceToLine(x, z, line) > 1.6);

function layOut() {
  const rocks = scatterIn(AREA, { seed: 91, count: 34, spacing: 3, scale: [0.3, 1.5], maxSlope: 0.9, sink: 0.15 });
  const crystals = scatterIn(
    { ...AREA, clear: SITES.filter((site) => site !== CRYSTALS) },
    { seed: 92, count: 16, spacing: 3.4, scale: [0.5, 1.25], maxSlope: 0.8, sink: 0.1, avoid: rocks, avoidDistance: 2 },
  );
  const reeds = scatterIn(
    { ...AREA, within: MERE, clear: [ISLAND], minHeight: -0.35 },
    { seed: 93, count: 900, scale: [0.8, 1.5], pathClearance: 1.4, landmarkMargin: -0.6 },
  ).filter((reed) => reed.position[1] < 0.35 && clearOfCrossings(reed));

  // Hung from the roof, away from the shaft and the moon
  const random = createRandom(94);
  const overhead = (count: number, keepClear: number, lift: number, scale: readonly [number, number]) => {
    const items: Instance[] = [];
    while (items.length < count) {
      const [angle, reach] = [random() * Math.PI * 2, Math.sqrt(random()) * (RADIUS + 1)];
      const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
      if (Math.hypot(x - LANDING.x, z - LANDING.z) < keepClear || Math.hypot(x - ISLAND.x, z - ISLAND.z) < keepClear - 2) continue;
      items.push({
        position: [x, ceiling(x, z) + lift, z], yaw: random() * 6, scale: scale[0] + random() ** 2 * (scale[1] - scale[0]), tint: 0.92 + random() * 0.14,
      });
    }
    return items;
  };
  return {
    rocks, crystals, reeds,
    // The heart of the crystal garden
    garden: [0, 1, 2, 3, 4].map((index): Instance => {
      const angle = index * 1.26;
      const [x, z] = [CRYSTALS.x + Math.sin(angle) * 2.6, CRYSTALS.z + Math.cos(angle) * 2.6];
      return { position: [x, height(x, z) - 0.1, z], yaw: angle, scale: 1.1 + (index % 3) * 0.35, tint: 1 };
    }),
    ferns: scatterIn(AREA, { seed: 95, count: 620, scale: [0.8, 2], pathClearance: 1.2 }),
    stalactites: overhead(58, 6, 0.4, [0.5, 1.7]),
    stars: overhead(420, 4, -0.22, [0.5, 1.9]),
  };
}

/** Glints where the lamplight meets the water. */
const GLINTS = 64;

function Glints() {
  const mesh = useRef<InstancedMesh>(null);
  const shape = useDisposable(() => new CylinderGeometry(0.42, 0.42, 0.005, 4).scale(1, 1, 0.16));
  const light = useDisposable(() => new MeshBasicMaterial({
    color: PALETTE.mereAmber, transparent: true, opacity: 0.6, depthWrite: false, blending: AdditiveBlending,
  }));
  const { matrix, glints } = useMemo(() => {
    const random = createRandom(96);
    return {
      matrix: new Matrix4(),
      glints: Array.from({ length: GLINTS }, () => {
        const [angle, reach] = [random() * Math.PI * 2, 5 + random() * 8];
        return { x: ISLAND.x + Math.cos(angle) * reach, z: ISLAND.z + Math.sin(angle) * reach, phase: random() * 20, pace: 0.4 + random() * 0.7 };
      }),
    };
  }, []);
  useFrame(({ clock }) => {
    glints.forEach(({ x, z, phase, pace }, index) => {
      const size = Math.max(0, Math.sin(clock.elapsedTime * pace + phase)) ** 2;
      matrix.makeScale(size, 1, size);
      matrix.setPosition(x, WATER + 0.09, z);
      mesh.current?.setMatrixAt(index, matrix);
    });
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[shape, light, GLINTS]} frustumCulled={false} />;
}

/** A lake under the desert, and the people who have always shared it. */
export function Undermere() {
  const cave = useMemo(layOut, []);
  const star = useDisposable(() => paint(new OctahedronGeometry(0.06), PALETTE.mereGlow, 0.1));
  const crystal = useDisposable(crystalGeometry);
  return (
    <>
      <Atmosphere spec={ATMOSPHERE} />
      <Motes color={PALETTE.mereGlow} count={70} drift={[0.08, 0.14, 0.04]} shelter={ATMOSPHERE.shelter} />
      <Ground spec={FLOOR} />
      <Ground spec={ROOF} />
      <Boundary radius={RADIUS + 4} />
      <Water level={WATER} color={PALETTE.mereWater} size={52} swell={0.025} />
      <Glints />
      <WellEnd end="bottom" />
      <Landing />
      <Crossing />
      <Island />
      <Village />
      <LiftingWheel />
      <Roots />
      <Mural />
      <Grove geometry={() => rockGeometry(PALETTE.mereMoss, PALETTE.mereRockLight, PALETTE.mereRockDeep)} items={cave.rocks} solid="rock" />
      <Grove geometry={hangingStoneGeometry} items={cave.stalactites} castShadow={false} />
      <Grove geometry={() => grassGeometry(PALETTE.mereMossLight)} items={cave.ferns} castShadow={false} />
      <Grove geometry={reedGeometry} items={cave.reeds} castShadow={false} />
      <Instances geometry={crystal} material={radiantMaterial} items={[...cave.crystals, ...cave.garden]} />
      <Instances geometry={star} material={radiantMaterial} items={cave.stars} />
      <pointLight color={PALETTE.mereAmber} intensity={30} distance={14} position={[CRYSTALS.x, CRYSTALS.height + 2, CRYSTALS.z]} />
    </>
  );
}
