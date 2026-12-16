import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { ConeGeometry, IcosahedronGeometry, OctahedronGeometry, type Group } from 'three';
import { merge, paint, place, roughen } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Boundary } from '@/world/shared/Boundary';
import { DistantPeaks, type PeaksSpec } from '@/world/shared/DistantPeaks';
import { Ground } from '@/world/shared/Ground';
import { Grove } from '@/world/shared/Grove';
import { Instances } from '@/world/shared/Instances';
import { Motes } from '@/world/shared/Motes';
import { giantCapGeometry, grassGeometry } from '@/world/shared/plantGeometry';
import { scatterIn, type ScatterArea } from '@/world/shared/scatter';
import { Chamber } from './Chamber';
import { LandingPod } from './LandingPod';
import { LitPaths } from './LitPaths';
import { BLOOMS, ShyBlooms } from './ShyBlooms';
import { SkyStair } from './SkyStair';
import { StoneCircle } from './StoneCircle';
import { CHAMBER, CIRCLE, PASSAGE, shelterAt, STAIR } from './structuresLayout';
import { distanceToPath, height, POD, PORTAL, RADIUS, TERRAIN } from './terrain';

const ATMOSPHERE: AtmosphereSpec = {
  sky: { top: PALETTE.alienTop, middle: PALETTE.alienMiddle, horizon: PALETTE.alienHorizon },
  haze: { color: '#d99ab0', near: 40, far: 240 },
  sun: { color: '#ffdcd0', intensity: 2.5 },
  ambient: { sky: '#dccbff', ground: '#8f7ab0', intensity: 2.3 },
  stars: 110,
  shelter: shelterAt,
  bodies: [
    {
      at: [-130, 165, -360], radius: 46,
      light: PALETTE.alienRockLight, shade: PALETTE.alienSoilDeep, ring: PALETTE.alienCapLight,
    },
    { at: [165, 205, -300], radius: 15, light: PALETTE.alienHorizon, shade: PALETTE.alienSoil, rough: 1 },
  ],
};

const SPIRES: PeaksSpec = {
  shape: 'spire',
  count: 34,
  distance: [80, 160],
  height: [30, 75],
  light: PALETTE.alienRock,
  shade: PALETTE.alienSoilDeep,
  cap: PALETTE.alienRockLight,
};

/** Three curved horns of rock growing from one root. */
const hornGeometry = () =>
  merge(
    [0, 1, 2].map((index) => {
      const tall = 3.4 - index * 0.8;
      const horn = roughen(new ConeGeometry(0.62 - index * 0.1, tall, 6, 4), 0.07, 70 + index);
      const position = horn.getAttribute('position');
      for (let i = 0; i < position.count; i++) {
        const rise = position.getY(i) / tall + 0.5;
        position.setX(i, position.getX(i) + rise * rise * 1.3);
      }
      return place(
        paint(horn, ({ center }) => (center.y > tall * 0.1 ? PALETTE.alienRockLight : PALETTE.alienRock)),
        { at: [0, tall / 2 - 0.1, 0], rotate: [0, (index / 3) * Math.PI * 2, 0] },
      );
    }),
  );

/** Glowing bulbs on thin stalks. */
const bulbGeometry = () =>
  merge(
    [0, 1, 2].flatMap((index) => {
      const tall = 0.75 - index * 0.2;
      const lean = 0.16 + index * 0.1;
      const turn = index * 2.1;
      const stalk = paint(new ConeGeometry(0.035, tall, 4), PALETTE.alienRock);
      const bulb = paint(new OctahedronGeometry(0.11), PALETTE.alienGlow, 0.05);
      return [
        place(place(stalk, { at: [0, tall / 2, 0], rotate: [0, 0, -lean] }), { rotate: [0, turn, 0] }),
        place(place(bulb, { at: [Math.sin(lean) * tall * 0.6, tall, 0] }), { rotate: [0, turn, 0] }),
      ];
    }),
  );

/** Boulders that never quite came down. */
function FloatingRocks() {
  const group = useRef<Group>(null);
  const geometry = useDisposable(() => {
    const random = createRandom(66);
    return merge(
      Array.from({ length: 18 }, (_, index) => {
        const angle = random() * Math.PI * 2;
        const distance = 8 + random() * 30;
        const size = 0.5 + random() * 1.5;
        return place(
          paint(roughen(new IcosahedronGeometry(size, 1), size * 0.2, index), ({ normal }) =>
            normal.y > 0.4 ? PALETTE.alienSoilLight : PALETTE.alienRock,
          ),
          { at: [Math.cos(angle) * distance, 14 + random() * 9, Math.sin(angle) * distance] },
        );
      }),
    );
  });
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.position.y = Math.sin(clock.elapsedTime * 0.4) * 0.45;
    group.current.rotation.y = clock.elapsedTime * 0.01;
  });
  return (
    <group ref={group}>
      <mesh geometry={geometry} material={facetMaterial} castShadow />
    </group>
  );
}

const AREA: ScatterArea = {
  height,
  within: { x: 0, z: 0, radius: RADIUS },
  distanceToPath,
  clear: [
    POD, CIRCLE, CHAMBER, STAIR,
    ...BLOOMS.map(([x, z]) => ({ x, z, radius: 1.2 })),
    { x: PORTAL.position[0], z: PORTAL.position[2] - 2, radius: 7 },
  ],
  floors: [PASSAGE],
};

function growGarden() {
  const caps = scatterIn(AREA, { seed: 61, count: 30, spacing: 4.6, scale: [0.55, 1.5], maxSlope: 0.7 });
  const horns = scatterIn(AREA, {
    seed: 62, count: 17, spacing: 5, scale: [0.7, 1.6], avoid: caps, avoidDistance: 3.2, sink: 0.15,
  });
  return {
    caps,
    horns,
    bulbs: scatterIn(AREA, {
      seed: 63, count: 150, spacing: 1, scale: [0.7, 1.7], avoid: [...caps, ...horns], avoidDistance: 1, pathClearance: 1,
    }),
    grass: scatterIn(AREA, { seed: 64, count: 900, scale: [0.8, 2], pathClearance: 0.8 }),
  };
}

export function UnknownPlanet() {
  const garden = useMemo(growGarden, []);
  const bulb = useDisposable(bulbGeometry);
  return (
    <>
      <Atmosphere spec={ATMOSPHERE} />
      <DistantPeaks spec={SPIRES} />
      <Motes color={PALETTE.alienGlow} count={90} drift={[0.1, 0.35, 0]} shelter={shelterAt} />
      <Ground spec={TERRAIN} />
      <Boundary radius={RADIUS + 4} />
      <LitPaths />
      <LandingPod />
      <StoneCircle />
      <Chamber />
      <SkyStair />
      <ShyBlooms />
      <FloatingRocks />
      <Grove
        geometry={() =>
          giantCapGeometry(
            { light: PALETTE.alienCapLight, dark: PALETTE.alienCap, under: PALETTE.alienSoilLight },
            PALETTE.alienStem,
          )
        }
        items={garden.caps}
        solid="giantCap"
      />
      <Grove geometry={hornGeometry} items={garden.horns} solid="rock" />
      <Grove
        geometry={() => grassGeometry(PALETTE.alienRockLight)}
        items={garden.grass}
        castShadow={false}
      />
      <Instances geometry={bulb} material={radiantMaterial} items={garden.bulbs} />
    </>
  );
}
